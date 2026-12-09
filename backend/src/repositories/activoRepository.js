// raulhh
// Repositorio de ActivoTI; aisla las consultas de inventario para facilitar la comparativa con PostgreSQL.
const ActivoTI = require('../models/ActivoTI');

class ActivoRepository {
  async listar(filtro = {}) {
    return ActivoTI.find(filtro)
      .populate('idUsuarioResguardo', 'nombre apellidos correo departamento rol')
      .sort({ codigoInventario: 1 });
  }

  async buscarPorId(id) {
    return ActivoTI.findById(id).populate('idUsuarioResguardo', 'nombre apellidos correo departamento rol');
  }

  async crear(datos) {
    const creado = await ActivoTI.create(datos);
    return this.buscarPorId(creado._id);
  }

  async eliminarPorId(id) {
    return ActivoTI.findByIdAndDelete(id);
  }

  async actualizarPorId(id, cambios) {
    return ActivoTI.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true })
      .populate('idUsuarioResguardo', 'nombre apellidos correo departamento rol');
  }
}

module.exports = ActivoRepository;
