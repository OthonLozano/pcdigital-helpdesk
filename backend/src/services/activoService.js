// raulhh
// Proceso 3: gestion del inventario de activos, mantenimiento preventivo programado vs iniciado y baja logica protegida.
const mongoose = require('mongoose');
const { AppError } = require('../middlewares/errorHandler');

const DIA_MS = 24 * 60 * 60 * 1000;
const ESTADOS_ACTIVOS = ['Abierto', 'Asignado', 'En Proceso'];

const formatearFecha = (fecha) => (fecha ? new Date(fecha).toISOString().slice(0, 10) : 'sin fecha');

// Calcula la próxima fecha preventiva de un equipo: último mantenimiento (o fecha de alta si nunca
// ha tenido uno) más su periodicidad en días. Un equipo está vencido si esa fecha ya pasó y no está de baja.
function calcularMantenimiento(activo, ordenesPorEquipo, ahora) {
  const base = typeof activo.toObject === 'function' ? activo.toObject() : { ...activo };
  const referencia = activo.fechaUltimoMant || activo.createdAt || null;

  let proximoMant = null;
  let diasParaMant = null;
  let mantVencido = false;

  if (referencia && activo.periodicidadMant) {
    proximoMant = new Date(new Date(referencia).getTime() + activo.periodicidadMant * DIA_MS);
    diasParaMant = Math.ceil((proximoMant.getTime() - ahora.getTime()) / DIA_MS);
    mantVencido = activo.estadoOperativo !== 'Baja' && proximoMant < ahora;
  }

  const orden = ordenesPorEquipo.get(String(activo._id)) || null;

  return {
    ...base,
    proximoMant,
    diasParaMant,
    mantVencido,
    ordenPreventivaActiva: orden
      ? { _id: orden._id, folio: orden.folio, estado: orden.estado, fechaLimite: orden.fechaLimite }
      : null
  };
}

class ActivoService {
  constructor({ activoRepo, ticketRepo, categoriaRepo, usuarioRepo, bitacoraRepo }) {
    this.activoRepo = activoRepo;
    this.ticketRepo = ticketRepo;
    this.categoriaRepo = categoriaRepo;
    this.usuarioRepo = usuarioRepo;
    this.bitacoraRepo = bitacoraRepo;
  }

  async mapaOrdenesActivas() {
    const ordenes = await this.ticketRepo.listarPreventivosActivos();
    const mapa = new Map();
    for (const orden of ordenes) {
      const idEquipo = String(orden.idActivoTI?._id || orden.idActivoTI);
      mapa.set(idEquipo, orden);
    }
    return mapa;
  }

  async listarActivos(query, usuario) {
    const filtro = {};
    if (usuario.rol === 'Solicitante') {
      filtro.idUsuarioResguardo = usuario.id;
    }
    if (query.estadoOperativo && ['Operativo', 'En Mantenimiento', 'Baja'].includes(query.estadoOperativo)) {
      filtro.estadoOperativo = query.estadoOperativo;
    }
    if (query.sucursal && query.sucursal.trim() !== '') {
      // Se escapan los caracteres especiales para que el texto del usuario no se interprete como expresión regular.
      const sucursal = query.sucursal.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filtro.sucursal = new RegExp(sucursal, 'i');
    }

    let activos = await this.activoRepo.listar(filtro);

    if (query.texto && query.texto.trim() !== '') {
      const termino = query.texto.trim().toLowerCase();
      activos = activos.filter(
        (a) =>
          a.codigoInventario.toLowerCase().includes(termino) ||
          a.nombreEquipo.toLowerCase().includes(termino) ||
          a.numeroSerie.toLowerCase().includes(termino) ||
          a.marca.toLowerCase().includes(termino)
      );
    }

    const ahora = new Date();
    const ordenesPorEquipo = await this.mapaOrdenesActivas();
    let resultado = activos.map((a) => calcularMantenimiento(a, ordenesPorEquipo, ahora));

    if (query.mantenimiento === 'vencido') {
      resultado = resultado.filter((a) => a.mantVencido);
    }

    return resultado;
  }

  async obtenerDetalle(idActivo, usuario) {
    if (!mongoose.isValidObjectId(idActivo)) {
      throw new AppError(400, 'Identificador de equipo inválido.');
    }

    const activo = await this.activoRepo.buscarPorId(idActivo);
    if (!activo) throw new AppError(404, 'Activo de TI no encontrado.');

    if (usuario.rol === 'Solicitante' && activo.idUsuarioResguardo._id.toString() !== usuario.id) {
      throw new AppError(403, 'Solo puedes consultar equipos bajo tu resguardo.');
    }

    const historialTickets = await this.ticketRepo.listar({ idActivoTI: activo._id });
    const ordenesPorEquipo = await this.mapaOrdenesActivas();
    return { activo: calcularMantenimiento(activo, ordenesPorEquipo, new Date()), historialTickets };
  }

  async crearActivo(datos, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede registrar nuevos equipos.');
    }

    const { codigoInventario, nombreEquipo, tipo, marca, numeroSerie, sucursal, periodicidadMant, idUsuarioResguardo } = datos;
    if (!codigoInventario || !nombreEquipo || !tipo || !marca || !numeroSerie || !idUsuarioResguardo) {
      throw new AppError(400, 'Código, nombre, tipo, marca, número de serie y usuario en resguardo son obligatorios.');
    }

    const dueno = await this.usuarioRepo.buscarPorId(idUsuarioResguardo);
    if (!dueno || !dueno.activo) {
      throw new AppError(404, 'El usuario en resguardo no existe o está inactivo.');
    }

    return this.activoRepo.crear({
      codigoInventario: codigoInventario.trim().toUpperCase(),
      nombreEquipo: nombreEquipo.trim(),
      tipo: tipo.trim(),
      marca: marca.trim(),
      numeroSerie: numeroSerie.trim(),
      sucursal: sucursal ? sucursal.trim() : 'Veracruz',
      periodicidadMant: Number(periodicidadMant) || 180,
      estadoOperativo: 'Operativo',
      idUsuarioResguardo
    });
  }

  async actualizarActivo(idActivo, datos, usuario) {
    if (!['Admin', 'Tecnico'].includes(usuario.rol)) {
      throw new AppError(403, 'No tienes permisos para modificar datos del inventario.');
    }
    const activo = await this.activoRepo.buscarPorId(idActivo);
    if (!activo) throw new AppError(404, 'Activo no encontrado.');

    const permitidos = ['nombreEquipo', 'tipo', 'marca', 'sucursal', 'periodicidadMant'];
    if (usuario.rol === 'Admin') {
      permitidos.push('idUsuarioResguardo', 'fechaUltimoMant');
    }

    const cambios = {};
    for (const campo of permitidos) {
      if (datos[campo] !== undefined) cambios[campo] = datos[campo];
    }

    return this.activoRepo.actualizarPorId(idActivo, cambios);
  }

  // raulhh
  // Ajuste de observaciones.txt: programar una orden futura mantiene el equipo Operativo hasta que el tecnico inicie el mantenimiento.
  async programarPreventivo(idActivo, { titulo, descripcion, idTecnico = null, fechaLimite, iniciarInmediato = false, autorizarSobrecarga = false }, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede programar mantenimientos preventivos.');
    }
    if (!fechaLimite || !descripcion) {
      throw new AppError(400, 'Debes indicar las tareas del mantenimiento y la fecha límite.');
    }

    const activo = await this.activoRepo.buscarPorId(idActivo);
    if (!activo) throw new AppError(404, 'Equipo no encontrado.');
    if (activo.estadoOperativo === 'Baja') {
      throw new AppError(422, 'No se puede programar mantenimiento en un equipo dado de baja.');
    }

    const preventivoActivo = await this.ticketRepo.buscarPreventivoActivo(activo._id);
    if (preventivoActivo) {
      throw new AppError(
        409,
        `El equipo ya cuenta con una orden preventiva activa (${preventivoActivo.folio} en estado ${preventivoActivo.estado}).`
      );
    }

    let tecnicoIdFinal = null;
    if (idTecnico) {
      const tecnico = await this.usuarioRepo.buscarPorId(idTecnico);
      if (!tecnico || !tecnico.activo || tecnico.rol !== 'Tecnico') {
        throw new AppError(404, 'El técnico seleccionado no existe o no está activo.');
      }
      tecnicoIdFinal = tecnico._id;
    }

    const fechaObj = new Date(fechaLimite);
    if (Number.isNaN(fechaObj.getTime())) {
      throw new AppError(400, 'La fecha límite no tiene un formato válido.');
    }

    let categoriaPrev = await this.categoriaRepo.buscarPorNombre('Mantenimiento Preventivo');
    if (!categoriaPrev) {
      const cats = await this.categoriaRepo.listar(true);
      categoriaPrev = cats[0];
    }

    const estaVencida = fechaObj < new Date();
    const prioridad = estaVencida ? 'Alta' : 'Media';

    if (tecnicoIdFinal && prioridad === 'Alta' && !autorizarSobrecarga) {
      const carga = await this.ticketRepo.contarCargaAltaCriticaTecnico(tecnicoIdFinal);
      if (carga >= 3) {
        throw new AppError(
          409,
          'El técnico ya tiene 3 tickets Alta/Crítica activos; autoriza sobrecarga o selecciona otro técnico.'
        );
      }
    }

    let estadoInicial = 'Abierto';
    if (iniciarInmediato && tecnicoIdFinal) {
      estadoInicial = 'En Proceso';
    } else if (tecnicoIdFinal) {
      estadoInicial = 'Asignado';
    }

    const total = await this.ticketRepo.contarTotal();
    const folio = `PRV-${new Date().getFullYear()}-${String(total + 1).padStart(3, '0')}${Math.floor(10 + Math.random() * 89)}`;

    const orden = await this.ticketRepo.crear({
      folio,
      titulo: (titulo && titulo.trim()) || `Mantenimiento preventivo ${activo.codigoInventario}`,
      descripcion: descripcion.trim(),
      tipoTicket: 'Preventivo',
      estado: estadoInicial,
      prioridad,
      fechaLimite: fechaObj,
      idSolicitante: usuario.id,
      idTecnico: tecnicoIdFinal,
      idActivoTI: activo._id,
      idCategoria: categoriaPrev._id
    });

    if (estadoInicial === 'En Proceso') {
      await this.activoRepo.actualizarPorId(activo._id, { estadoOperativo: 'En Mantenimiento' });
    }

    const activoActualizado = await this.activoRepo.buscarPorId(activo._id);
    return { orden, activo: activoActualizado };
  }

  // Eliminación física (DELETE): solo para equipos registrados por error que nunca tuvieron tickets
  // ni mantenimientos. Si existe historial, se impide y se indica usar la baja lógica para conservarlo.
  async eliminarActivo(idActivo, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede eliminar equipos.');
    }
    if (!mongoose.isValidObjectId(idActivo)) {
      throw new AppError(400, 'Identificador de equipo inválido.');
    }

    const activo = await this.activoRepo.buscarPorId(idActivo);
    if (!activo) throw new AppError(404, 'Activo no encontrado.');

    const totalHistorial = await this.ticketRepo.contarPorEquipo(activo._id);
    if (totalHistorial > 0) {
      throw new AppError(
        409,
        `No se puede eliminar el equipo ${activo.codigoInventario} porque tiene ${totalHistorial} ticket(s) u orden(es) en su historial. Usa la baja lógica para conservarlo.`
      );
    }

    await this.activoRepo.eliminarPorId(activo._id);
    return { id: activo._id.toString(), codigoInventario: activo.codigoInventario };
  }

  // Busca una orden preventiva y comprueba las condiciones comunes para cancelarla o posponerla.
  async obtenerOrdenPreventiva(idOrden, usuario, accion) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, `Solo el Administrador puede ${accion} órdenes preventivas.`);
    }
    if (!mongoose.isValidObjectId(idOrden)) {
      throw new AppError(400, 'Identificador de orden inválido.');
    }

    const orden = await this.ticketRepo.buscarPorId(idOrden);
    if (!orden) throw new AppError(404, 'Orden preventiva no encontrada.');
    if (orden.tipoTicket !== 'Preventivo') {
      throw new AppError(422, `Solo se pueden ${accion} órdenes preventivas; los tickets correctivos se resuelven o se cierran.`);
    }
    if (!ESTADOS_ACTIVOS.includes(orden.estado)) {
      throw new AppError(409, `La orden ${orden.folio} ya está en estado ${orden.estado}.`);
    }
    return orden;
  }

  // Cancela una orden preventiva activa. Queda registrada en la bitácora y, si el equipo estaba
  // En Mantenimiento por esa orden, vuelve a Operativo sin actualizar la fecha del último mantenimiento.
  async cancelarPreventivo(idOrden, { motivo }, usuario) {
    if (!motivo || typeof motivo !== 'string' || motivo.trim() === '') {
      throw new AppError(400, 'Debes indicar el motivo de la cancelación.');
    }
    const orden = await this.obtenerOrdenPreventiva(idOrden, usuario, 'cancelar');

    const actualizada = await this.ticketRepo.actualizarPorId(orden._id, { estado: 'Cancelado' });
    await this.bitacoraRepo.crear({
      idTicket: orden._id,
      idAutor: usuario.id,
      tipoEntrada: 'Comentario',
      diagnostico: `Orden cancelada por el Administrador. Motivo: ${motivo.trim()}`,
      accionRealizada: ''
    });

    const idEquipo = orden.idActivoTI._id;
    if (orden.idActivoTI.estadoOperativo === 'En Mantenimiento') {
      await this.activoRepo.actualizarPorId(idEquipo, { estadoOperativo: 'Operativo' });
    }

    return { orden: actualizada, activo: await this.activoRepo.buscarPorId(idEquipo) };
  }

  // Pospone una orden que aún no inicia (Abierto o Asignado) a una fecha límite posterior a la actual.
  async posponerPreventivo(idOrden, { nuevaFechaLimite, motivo }, usuario) {
    if (!nuevaFechaLimite || !motivo || typeof motivo !== 'string' || motivo.trim() === '') {
      throw new AppError(400, 'Debes indicar la nueva fecha límite y el motivo.');
    }
    const nuevaFecha = new Date(nuevaFechaLimite);
    if (Number.isNaN(nuevaFecha.getTime())) {
      throw new AppError(400, 'La nueva fecha límite no tiene un formato válido.');
    }

    const orden = await this.obtenerOrdenPreventiva(idOrden, usuario, 'posponer');
    if (orden.estado === 'En Proceso') {
      throw new AppError(422, 'La orden ya se inició; no se puede posponer. Si ya no procede, cancélala.');
    }
    if (nuevaFecha <= new Date()) {
      throw new AppError(422, 'La nueva fecha límite debe ser futura.');
    }
    if (orden.fechaLimite && nuevaFecha <= new Date(orden.fechaLimite)) {
      throw new AppError(422, 'La nueva fecha límite debe ser posterior a la fecha actual de la orden.');
    }

    const actualizada = await this.ticketRepo.actualizarPorId(orden._id, { fechaLimite: nuevaFecha });
    await this.bitacoraRepo.crear({
      idTicket: orden._id,
      idAutor: usuario.id,
      tipoEntrada: 'Comentario',
      diagnostico: `Orden pospuesta del ${formatearFecha(orden.fechaLimite)} al ${formatearFecha(nuevaFecha)}. Motivo: ${motivo.trim()}`,
      accionRealizada: ''
    });

    return { orden: actualizada };
  }

  async darDeBaja(idActivo, { motivoBaja }, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede dar de baja equipos.');
    }
    if (!motivoBaja || typeof motivoBaja !== 'string' || motivoBaja.trim() === '') {
      throw new AppError(400, 'Debes especificar el motivo de retiro para la baja lógica.');
    }

    const activo = await this.activoRepo.buscarPorId(idActivo);
    if (!activo) throw new AppError(404, 'Activo no encontrado.');
    if (activo.estadoOperativo === 'Baja') {
      throw new AppError(409, 'Este equipo ya se encuentra en estado de Baja.');
    }

    const ticketsActivos = await this.ticketRepo.contarActivosPorEquipo(activo._id);
    if (ticketsActivos > 0) {
      throw new AppError(
        409,
        `No se puede dar de baja el equipo porque tiene ${ticketsActivos} ticket(s) u orden(es) activas (Abierto, Asignado o En Proceso).`
      );
    }

    return this.activoRepo.actualizarPorId(activo._id, {
      estadoOperativo: 'Baja',
      motivoBaja: motivoBaja.trim()
    });
  }
}

module.exports = ActivoService;
