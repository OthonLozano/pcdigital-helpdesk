// othon
// Esquema de ActivoTI para el control de inventario, resguardo y conservación de historial con baja lógica.
const mongoose = require('mongoose');

const activoTISchema = new mongoose.Schema(
  {
    codigoInventario: { type: String, required: true, unique: true, uppercase: true, trim: true },
    nombreEquipo: { type: String, required: true, trim: true },
    tipo: { type: String, required: true, trim: true },
    marca: { type: String, required: true, trim: true },
    numeroSerie: { type: String, required: true, unique: true, trim: true },
    sucursal: { type: String, default: 'Veracruz', trim: true },
    // raulhh
    // Controla el estado del equipo: pasa a En Mantenimiento cuando inicia un preventivo y a Baja en retiro logico.
    estadoOperativo: {
      type: String,
      enum: ['Operativo', 'En Mantenimiento', 'Baja'],
      default: 'Operativo',
      required: true
    },
    fechaUltimoMant: { type: Date, default: null },
    periodicidadMant: { type: Number, default: 180, min: 15 },
    motivoBaja: { type: String, default: null, trim: true },
    idUsuarioResguardo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivoTI', activoTISchema);
