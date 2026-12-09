// othon
// Catálogo de categorías de incidencia con prioridad base y tiempo objetivo de respuesta en horas.
const mongoose = require('mongoose');

const categoriaIncidenciaSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, unique: true, trim: true },
    descripcion: { type: String, required: true, trim: true },
    prioridadBase: {
      type: String,
      enum: ['Baja', 'Media', 'Alta', 'Critica'],
      required: true
    },
    tiempoRespuestaHoras: { type: Number, required: true, min: 1 },
    activo: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CategoriaIncidencia', categoriaIncidenciaSchema);
