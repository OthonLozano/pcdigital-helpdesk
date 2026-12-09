// othon
// Esquema de Usuario con soporte para los tres roles obligatorios del sistema y baja lógica.
const mongoose = require('mongoose');

const usuarioSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    apellidos: { type: String, required: true, trim: true },
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    rol: {
      type: String,
      enum: ['Solicitante', 'Tecnico', 'Admin'],
      default: 'Solicitante',
      required: true
    },
    departamento: { type: String, required: true, trim: true },
    activo: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Usuario', usuarioSchema);
