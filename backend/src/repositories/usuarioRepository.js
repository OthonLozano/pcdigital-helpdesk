// othon
// Repositorio de acceso a datos para la colección de usuarios en MongoDB.
const Usuario = require('../models/Usuario');

class UsuarioRepository {
  async buscarPorCorreo(correo) {
    return Usuario.findOne({ correo: correo.toLowerCase().trim() });
  }

  async buscarPorId(id) {
    return Usuario.findById(id).select('-passwordHash');
  }

  async listar(filtro = {}) {
    return Usuario.find(filtro).select('-passwordHash').sort({ nombre: 1 });
  }

  async crear(datos) {
    return Usuario.create(datos);
  }

  async actualizarPorId(id, cambios) {
    return Usuario.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true }).select('-passwordHash');
  }
}

module.exports = UsuarioRepository;
