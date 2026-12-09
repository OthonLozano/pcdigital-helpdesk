// Carlos
// Servicio central de tickets y bitacora; aplica las reglas de negocio, bloqueo al resolver y reapertura por Admin.
const mongoose = require('mongoose');
const { AppError } = require('../middlewares/errorHandler');

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Critica'];
const ESTADOS_VALIDOS = ['Abierto', 'Asignado', 'En Proceso', 'Resuelto', 'Cerrado'];
// Cancelado solo se asigna con PATCH /preventivos/:id/cancelar; aquí se admite únicamente como filtro de consulta.
const ESTADOS_FILTRO = [...ESTADOS_VALIDOS, 'Cancelado'];

class TicketService {
  constructor({ ticketRepo, activoRepo, categoriaRepo, usuarioRepo, bitacoraRepo }) {
    this.ticketRepo = ticketRepo;
    this.activoRepo = activoRepo;
    this.categoriaRepo = categoriaRepo;
    this.usuarioRepo = usuarioRepo;
    this.bitacoraRepo = bitacoraRepo;
  }

  async generarFolio(prefijo = 'TCK') {
    const anio = new Date().getFullYear();
    const total = await this.ticketRepo.contarTotal();
    const consecutivo = String(total + 1).padStart(3, '0');
    const sufijo = Math.floor(10 + Math.random() * 89);
    return `${prefijo}-${anio}-${consecutivo}${sufijo}`;
  }

  async listarTickets(query, usuario) {
    await this.ticketRepo.escalarPreventivosVencidos(new Date());

    const filtro = {};
    if (usuario.rol === 'Solicitante') {
      filtro.idSolicitante = usuario.id;
    } else if (usuario.rol === 'Tecnico') {
      filtro.idTecnico = usuario.id;
    }

    if (query.estado && ESTADOS_FILTRO.includes(query.estado)) {
      filtro.estado = query.estado;
    }
    if (query.prioridad && PRIORIDADES.includes(query.prioridad)) {
      filtro.prioridad = query.prioridad;
    }
    if (query.tipoTicket && ['Correctivo', 'Preventivo'].includes(query.tipoTicket)) {
      filtro.tipoTicket = query.tipoTicket;
    }
    if (query.categoria && mongoose.isValidObjectId(query.categoria)) {
      filtro.idCategoria = query.categoria;
    }
    if (query.tecnico && usuario.rol === 'Admin') {
      if (query.tecnico === 'sin_asignar') {
        filtro.idTecnico = null;
      } else if (mongoose.isValidObjectId(query.tecnico)) {
        filtro.idTecnico = query.tecnico;
      }
    }

    let tickets = await this.ticketRepo.listar(filtro);

    if (query.texto && typeof query.texto === 'string' && query.texto.trim() !== '') {
      const termino = query.texto.trim().toLowerCase();
      tickets = tickets.filter((t) => {
        const codigo = t.idActivoTI?.codigoInventario || '';
        const serie = t.idActivoTI?.numeroSerie || '';
        const equipo = t.idActivoTI?.nombreEquipo || '';
        return (
          t.folio.toLowerCase().includes(termino) ||
          t.titulo.toLowerCase().includes(termino) ||
          t.descripcion.toLowerCase().includes(termino) ||
          codigo.toLowerCase().includes(termino) ||
          serie.toLowerCase().includes(termino) ||
          equipo.toLowerCase().includes(termino)
        );
      });
    }

    return tickets;
  }

  async obtenerDetalle(idTicket, usuario) {
    if (!mongoose.isValidObjectId(idTicket)) {
      throw new AppError(400, 'El identificador del ticket no es válido.');
    }

    await this.ticketRepo.escalarPreventivosVencidos(new Date());
    const ticket = await this.ticketRepo.buscarPorId(idTicket);
    if (!ticket) {
      throw new AppError(404, 'Ticket no encontrado.');
    }

    this.validarAccesoLectura(ticket, usuario);
    const bitacora = await this.bitacoraRepo.listarPorTicket(ticket._id);
    return { ticket, bitacora };
  }

  validarAccesoLectura(ticket, usuario) {
    if (usuario.rol === 'Admin') return;
    if (usuario.rol === 'Solicitante' && ticket.idSolicitante._id.toString() !== usuario.id) {
      throw new AppError(403, 'Solo puedes consultar tus propios tickets.');
    }
    if (usuario.rol === 'Tecnico') {
      const idTec = ticket.idTecnico ? ticket.idTecnico._id.toString() : null;
      if (idTec !== usuario.id) {
        throw new AppError(403, 'Solo puedes consultar tickets asignados a tu cuenta.');
      }
    }
  }

  // naelson
  // Proceso 1: crea un ticket nuevo sin tecnico asigando al inicio y revisa que no haya duplicado activo.
  async crearTicket({ titulo, descripcion, idActivoTI, idCategoria }, usuario) {
    if (!['Solicitante', 'Admin'].includes(usuario.rol)) {
      throw new AppError(403, 'Tu rol no puede levantar nuevos tickets correctivos.');
    }
    if (!titulo || !descripcion || !idActivoTI || !idCategoria) {
      throw new AppError(400, 'Título, descripción, equipo y categoría son obligatorios.');
    }
    if (!mongoose.isValidObjectId(idActivoTI) || !mongoose.isValidObjectId(idCategoria)) {
      throw new AppError(400, 'El equipo o la categoría indicados no son válidos.');
    }

    const activo = await this.activoRepo.buscarPorId(idActivoTI);
    if (!activo) {
      throw new AppError(404, 'El equipo seleccionado no existe.');
    }
    if (activo.estadoOperativo === 'Baja') {
      throw new AppError(422, 'No se puede levantar un ticket para un equipo dado de baja.');
    }
    if (usuario.rol === 'Solicitante' && activo.idUsuarioResguardo._id.toString() !== usuario.id) {
      throw new AppError(403, 'Solo puedes levantar reportes para equipos bajo tu resguardo.');
    }

    const categoria = await this.categoriaRepo.buscarPorId(idCategoria);
    if (!categoria || !categoria.activo) {
      throw new AppError(404, 'La categoría seleccionada no existe o está inactiva.');
    }

    const duplicado = await this.ticketRepo.buscarDuplicadoActivo(idActivoTI, idCategoria);
    if (duplicado) {
      throw new AppError(
        409,
        `Ya existe un ticket activo (${duplicado.folio} en estado ${duplicado.estado}) para este equipo en la misma categoría.`
      );
    }

    const folio = await this.generarFolio('TCK');
    return this.ticketRepo.crear({
      folio,
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      tipoTicket: 'Correctivo',
      estado: 'Abierto',
      prioridad: categoria.prioridadBase,
      idSolicitante: usuario.id,
      idTecnico: null,
      idActivoTI,
      idCategoria
    });
  }

  async editarTicket(idTicket, { titulo, descripcion }, usuario) {
    const ticket = await this.ticketRepo.buscarPorId(idTicket);
    if (!ticket) throw new AppError(404, 'Ticket no encontrado.');

    if (ticket.estado === 'Cerrado') {
      throw new AppError(409, 'El ticket está cerrado. El Administrador debe reabrirlo antes de editarlo.');
    }
    if (ticket.estado === 'Cancelado') {
      throw new AppError(409, 'La orden preventiva fue cancelada y ya no admite cambios.');
    }

    if (usuario.rol === 'Solicitante') {
      if (ticket.idSolicitante._id.toString() !== usuario.id) {
        throw new AppError(403, 'No puedes modificar tickets de otro solicitante.');
      }
      if (ticket.estado !== 'Abierto') {
        throw new AppError(422, 'Solo puedes editar la descripción mientras el ticket siga Abierto.');
      }
    } else if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'No tienes permisos para editar el contenido del ticket.');
    }

    const cambios = {};
    if (titulo && titulo.trim()) cambios.titulo = titulo.trim();
    if (descripcion && descripcion.trim()) cambios.descripcion = descripcion.trim();

    if (Object.keys(cambios).length === 0) {
      throw new AppError(400, 'Debes indicar al menos un campo válido para actualizar.');
    }

    return this.ticketRepo.actualizarPorId(idTicket, cambios);
  }

  // Carlos
  // Regla de carga unificada: cuenta tickets Alta o Critica en Asignado o En Proceso, salvo autorizacion del Admin.
  async asignarTecnico(idTicket, { idTecnico, prioridad, autorizarSobrecarga = false }, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador de TI puede asignar técnicos.');
    }
    if (!mongoose.isValidObjectId(idTicket) || !mongoose.isValidObjectId(idTecnico)) {
      throw new AppError(400, 'Identificadores de ticket o técnico inválidos.');
    }

    const ticket = await this.ticketRepo.buscarPorId(idTicket);
    if (!ticket) throw new AppError(404, 'Ticket no encontrado.');
    if (['Resuelto', 'Cerrado'].includes(ticket.estado)) {
      throw new AppError(422, 'No se puede reasignar un ticket ya resuelto o cerrado. Reábrelo primero.');
    }
    if (ticket.estado === 'Cancelado') {
      throw new AppError(409, 'La orden preventiva fue cancelada y ya no admite asignaciones.');
    }

    const tecnico = await this.usuarioRepo.buscarPorId(idTecnico);
    if (!tecnico || !tecnico.activo || tecnico.rol !== 'Tecnico') {
      throw new AppError(404, 'El técnico seleccionado no existe o no está activo.');
    }

    const prioridadFinal = prioridad && PRIORIDADES.includes(prioridad) ? prioridad : ticket.prioridad;

    if (['Alta', 'Critica'].includes(prioridadFinal) && !autorizarSobrecarga) {
      const cargaActual = await this.ticketRepo.contarCargaAltaCriticaTecnico(idTecnico, ticket._id);
      if (cargaActual >= 3) {
        throw new AppError(
          409,
          `El técnico ya tiene ${cargaActual} tickets de prioridad Alta o Crítica en estado Asignado o En Proceso. Se requiere autorización explícita de sobrecarga.`
        );
      }
    }

    const nuevoEstado = ticket.estado === 'Abierto' ? 'Asignado' : ticket.estado;
    return this.ticketRepo.actualizarPorId(idTicket, {
      idTecnico,
      prioridad: prioridadFinal,
      estado: nuevoEstado
    });
  }

  // Carlos
  // Proceso 2: bloquea modificaciones de Tecnico una vez Resuelto o Cerrado y permite al Admin cerrar o reabrir.
  async cambiarEstado(idTicket, { estado }, usuario) {
    if (!ESTADOS_VALIDOS.includes(estado)) {
      throw new AppError(400, `Estado no permitido. Usa: ${ESTADOS_VALIDOS.join(', ')}.`);
    }
    if (usuario.rol === 'Solicitante') {
      throw new AppError(403, 'Un solicitante no puede cambiar el estado ni cerrar tickets.');
    }

    const ticket = await this.ticketRepo.buscarPorId(idTicket);
    if (!ticket) throw new AppError(404, 'Ticket no encontrado.');
    if (ticket.estado === 'Cancelado') {
      throw new AppError(409, 'La orden preventiva fue cancelada y ya no admite cambios de estado.');
    }

    if (usuario.rol === 'Tecnico') {
      const idTec = ticket.idTecnico ? ticket.idTecnico._id.toString() : null;
      if (idTec !== usuario.id) {
        throw new AppError(403, 'Solo el técnico asignado puede actualizar el estado de este ticket.');
      }
      if (['Resuelto', 'Cerrado'].includes(ticket.estado)) {
        throw new AppError(
          409,
          'Este ticket ya está resuelto o cerrado. Solo el Administrador puede reabrirlo si faltó algo.'
        );
      }
      if (!['En Proceso', 'Resuelto'].includes(estado)) {
        throw new AppError(403, 'El técnico solo puede cambiar el ticket a En Proceso o Resuelto.');
      }
    }

    // Flujo de estados (observación 2 de la revisión): el Administrador no puede saltarse la asignación.
    // Asignado y En Proceso exigen técnico, Resuelto lo marca solo el técnico asignado
    // y Cerrado solo se aplica a tickets ya resueltos.
    if (usuario.rol === 'Admin') {
      const tieneTecnico = Boolean(ticket.idTecnico);

      if (estado === 'Resuelto') {
        throw new AppError(
          403,
          'Solo el técnico asignado puede marcar el ticket como Resuelto. El Administrador puede cerrarlo después.'
        );
      }
      if (['Asignado', 'En Proceso'].includes(estado) && !tieneTecnico) {
        throw new AppError(
          422,
          `El ticket no tiene técnico asignado. Asigna un técnico antes de cambiarlo a ${estado}.`
        );
      }
      if (estado === 'Abierto' && tieneTecnico) {
        throw new AppError(
          422,
          'El ticket ya tiene técnico asignado; para reabrirlo usa el estado Asignado o En Proceso.'
        );
      }
      if (estado === 'Cerrado' && ticket.estado !== 'Resuelto') {
        throw new AppError(
          422,
          'Solo se puede cerrar un ticket que el técnico ya marcó como Resuelto.'
        );
      }
    }

    if (['Resuelto', 'Cerrado'].includes(estado)) {
      const numDiagnosticos = await this.bitacoraRepo.contarDiagnosticos(ticket._id);
      if (numDiagnosticos < 1) {
        throw new AppError(
          422,
          'No se puede marcar como Resuelto o Cerrado sin registrar al menos un diagnóstico en la bitácora.'
        );
      }
    }

    const cambios = { estado };
    if (estado === 'Resuelto' && !ticket.fechaResolucion) {
      cambios.fechaResolucion = new Date();
    }
    if (['Abierto', 'Asignado', 'En Proceso'].includes(estado)) {
      cambios.fechaResolucion = null;
    }

    const actualizado = await this.ticketRepo.actualizarPorId(idTicket, cambios);

    // raulhh
    // En preventivos, el equipo pasa a En Mantenimiento al iniciar o reabrir el trabajo y vuelve a Operativo al resolverse.
    if (ticket.tipoTicket === 'Preventivo') {
      if (estado === 'En Proceso') {
        await this.activoRepo.actualizarPorId(ticket.idActivoTI._id, {
          estadoOperativo: 'En Mantenimiento'
        });
      } else if (['Resuelto', 'Cerrado'].includes(estado)) {
        await this.activoRepo.actualizarPorId(ticket.idActivoTI._id, {
          estadoOperativo: 'Operativo',
          fechaUltimoMant: new Date()
        });
      }
    }

    return actualizado;
  }

  async agregarBitacora(idTicket, { diagnostico, accionRealizada = '', tipoEntrada }, usuario) {
    if (!diagnostico || typeof diagnostico !== 'string' || diagnostico.trim() === '') {
      throw new AppError(400, 'El campo de diagnóstico o comentario es obligatorio.');
    }

    const ticket = await this.ticketRepo.buscarPorId(idTicket);
    if (!ticket) throw new AppError(404, 'Ticket no encontrado.');

    // Carlos
    // Bloquea nuevos registros en bitacora si el ticket esta Cerrado, o si esta Resuelto y el usuario no es Admin.
    if (ticket.estado === 'Cerrado') {
      throw new AppError(
        409,
        'El ticket está cerrado definitivamente. El Administrador debe reabrirlo para registrar nuevos avances.'
      );
    }
    if (ticket.estado === 'Cancelado') {
      throw new AppError(409, 'La orden preventiva fue cancelada; su bitácora ya no admite registros.');
    }
    if (ticket.estado === 'Resuelto' && usuario.rol !== 'Admin') {
      throw new AppError(
        409,
        'El ticket ya fue marcado como Resuelto y está bloqueado. Si faltó algo, solicita al Administrador reabrirlo.'
      );
    }

    let tipoFinal = tipoEntrada || 'Diagnostico';

    if (usuario.rol === 'Solicitante') {
      if (ticket.idSolicitante._id.toString() !== usuario.id) {
        throw new AppError(403, 'Solo puedes comentar en tus propios tickets.');
      }
      if (tipoEntrada === 'Diagnostico') {
        throw new AppError(403, 'Un solicitante no puede registrar diagnósticos técnicos.');
      }
      tipoFinal = 'Comentario';
    } else if (usuario.rol === 'Tecnico') {
      const idTec = ticket.idTecnico ? ticket.idTecnico._id.toString() : null;
      if (idTec !== usuario.id) {
        throw new AppError(403, 'Solo el técnico asignado puede registrar diagnósticos en este ticket.');
      }
      tipoFinal = 'Diagnostico';
    } else if (usuario.rol === 'Admin') {
      tipoFinal = tipoEntrada === 'Comentario' ? 'Comentario' : 'Diagnostico';
    }

    const entrada = await this.bitacoraRepo.crear({
      idTicket: ticket._id,
      idAutor: usuario.id,
      tipoEntrada: tipoFinal,
      diagnostico: diagnostico.trim(),
      accionRealizada: typeof accionRealizada === 'string' ? accionRealizada.trim() : ''
    });

    if (tipoFinal === 'Diagnostico' && ticket.estado === 'Asignado') {
      await this.ticketRepo.actualizarPorId(ticket._id, { estado: 'En Proceso' });
      if (ticket.tipoTicket === 'Preventivo') {
        await this.activoRepo.actualizarPorId(ticket.idActivoTI._id, { estadoOperativo: 'En Mantenimiento' });
      }
    }

    return entrada;
  }
}

module.exports = TicketService;
