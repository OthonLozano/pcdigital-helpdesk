// othon
// Repositorio para el catálogo de categorías de incidencia.
const CategoriaIncidencia = require('../models/CategoriaIncidencia');

class CategoriaRepository {
  async listar(soloActivas = true) {
    const filtro = soloActivas ? { activo: true } : {};
    return CategoriaIncidencia.find(filtro).sort({ nombre: 1 });
  }

  async buscarPorId(id) {
    return CategoriaIncidencia.findById(id);
  }

  async buscarPorNombre(nombre) {
    return CategoriaIncidencia.findOne({ nombre: new RegExp(`^${nombre.trim()}$`, 'i') });
  }

  async crear(datos) {
    return CategoriaIncidencia.create(datos);
  }
}

module.exports = CategoriaRepository;
