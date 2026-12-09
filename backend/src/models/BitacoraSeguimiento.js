// Carlos
// Registro cronologico de diagnosticos tecnicos, acciones realizadas y comentarios del solicitante.
const mongoose = require('mongoose');

const bitacoraSeguimientoSchema = new mongoose.Schema(
  {
    idTicket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true
    },
    idAutor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true
    },
    tipoEntrada: {
      type: String,
      enum: ['Diagnostico', 'Comentario'],
      default: 'Diagnostico',
      required: true
    },
    fechaRegistro: { type: Date, default: Date.now },
    diagnostico: { type: String, required: true, trim: true },
    accionRealizada: { type: String, default: '', trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('BitacoraSeguimiento', bitacoraSeguimientoSchema);
