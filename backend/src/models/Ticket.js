// othon
// Esquema unificado de Ticket para incidencias correctivas y órdenes de mantenimiento preventivo.
const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    folio: { type: String, required: true, unique: true, trim: true },
    titulo: { type: String, required: true, trim: true },
    descripcion: { type: String, required: true, trim: true },
    tipoTicket: {
      type: String,
      enum: ['Correctivo', 'Preventivo'],
      default: 'Correctivo',
      required: true
    },
    // Carlos
    // Estados unificados del ciclo de vida; Abierto, Asignado y En Proceso cuentan como activos para duplicados.
    estado: {
      type: String,
      // Cancelado: solo para órdenes preventivas que el Administrador cancela; no cuenta como activo.
      enum: ['Abierto', 'Asignado', 'En Proceso', 'Resuelto', 'Cerrado', 'Cancelado'],
      default: 'Abierto',
      required: true
    },
    prioridad: {
      type: String,
      enum: ['Baja', 'Media', 'Alta', 'Critica'],
      required: true
    },
    fechaCreacion: { type: Date, default: Date.now },
    fechaLimite: { type: Date, default: null },
    fechaResolucion: { type: Date, default: null },
    idSolicitante: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true
    },
    // othon
    // Permite que un ticket recién creado permanezca sin técnico asignado hasta la intervención del Admin.
    idTecnico: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      default: null
    },
    idActivoTI: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ActivoTI',
      required: true
    },
    idCategoria: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CategoriaIncidencia',
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ticket', ticketSchema);
