// Carlos
// Repositorio de tickets y ordenes preventivas con poblado de relaciones y consultas de reglas de negocio.
const Ticket = require('../models/Ticket');

const ESTADOS_ACTIVOS = ['Abierto', 'Asignado', 'En Proceso'];

class TicketRepository {
  async listar(filtro = {}) {
    return Ticket.find(filtro)
      .populate('idSolicitante', 'nombre apellidos correo departamento rol')
      .populate('idTecnico', 'nombre apellidos correo departamento rol')
      .populate('idActivoTI', 'codigoInventario nombreEquipo tipo marca numeroSerie estadoOperativo sucursal')
      .populate('idCategoria', 'nombre prioridadBase tiempoRespuestaHoras')
      .sort({ fechaCreacion: -1 });
  }

  async buscarPorId(id) {
    return Ticket.findById(id)
      .populate('idSolicitante', 'nombre apellidos correo departamento rol')
      .populate('idTecnico', 'nombre apellidos correo departamento rol')
      .populate('idActivoTI', 'codigoInventario nombreEquipo tipo marca numeroSerie estadoOperativo sucursal fechaUltimoMant periodicidadMant')
      .populate('idCategoria', 'nombre prioridadBase tiempoRespuestaHoras');
  }

  async buscarDuplicadoActivo(idActivoTI, idCategoria) {
    return Ticket.findOne({
      idActivoTI,
      idCategoria,
      estado: { $in: ESTADOS_ACTIVOS }
    });
  }

  async buscarPreventivoActivo(idActivoTI) {
    return Ticket.findOne({
      idActivoTI,
      tipoTicket: 'Preventivo',
      estado: { $in: ESTADOS_ACTIVOS }
    });
  }

  async contarActivosPorEquipo(idActivoTI) {
    return Ticket.countDocuments({
      idActivoTI,
      estado: { $in: ESTADOS_ACTIVOS }
    });
  }

  // Órdenes preventivas activas de todos los equipos, para mostrar en el inventario cuáles ya tienen una programada.
  async listarPreventivosActivos() {
    return Ticket.find({ tipoTicket: 'Preventivo', estado: { $in: ESTADOS_ACTIVOS } }).select(
      'folio estado fechaLimite idActivoTI'
    );
  }

  // Cuenta todo el historial del equipo (cualquier estado); se usa para impedir su eliminación física.
  async contarPorEquipo(idActivoTI) {
    return Ticket.countDocuments({ idActivoTI });
  }

  async contarCargaAltaCriticaTecnico(idTecnico, excluirTicketId = null) {
    const filtro = {
      idTecnico,
      prioridad: { $in: ['Alta', 'Critica'] },
      estado: { $in: ['Asignado', 'En Proceso'] }
    };
    if (excluirTicketId) {
      filtro._id = { $ne: excluirTicketId };
    }
    return Ticket.countDocuments(filtro);
  }

  async contarTotal() {
    return Ticket.countDocuments();
  }

  async escalarPreventivosVencidos(ahora = new Date()) {
    return Ticket.updateMany(
      {
        tipoTicket: 'Preventivo',
        estado: { $in: ESTADOS_ACTIVOS },
        fechaLimite: { $ne: null, $lt: ahora },
        prioridad: { $in: ['Baja', 'Media'] }
      },
      { $set: { prioridad: 'Alta' } }
    );
  }

  async crear(datos) {
    const creado = await Ticket.create(datos);
    return this.buscarPorId(creado._id);
  }

  async actualizarPorId(id, cambios) {
    return Ticket.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true })
      .populate('idSolicitante', 'nombre apellidos correo departamento rol')
      .populate('idTecnico', 'nombre apellidos correo departamento rol')
      .populate('idActivoTI', 'codigoInventario nombreEquipo tipo marca numeroSerie estadoOperativo sucursal fechaUltimoMant periodicidadMant')
      .populate('idCategoria', 'nombre prioridadBase tiempoRespuestaHoras');
  }
}

module.exports = TicketRepository;
