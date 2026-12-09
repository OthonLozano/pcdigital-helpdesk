// othon
// Servicio para la gestión de catálogos de categorías de incidencia y usuarios del sistema.
const bcrypt = require('bcryptjs');
const { AppError } = require('../middlewares/errorHandler');

class CatalogoService {
  constructor({ categoriaRepo, usuarioRepo }) {
    this.categoriaRepo = categoriaRepo;
    this.usuarioRepo = usuarioRepo;
  }

  async listarCategorias() {
    return this.categoriaRepo.listar(true);
  }

  async crearCategoria({ nombre, descripcion, prioridadBase, tiempoRespuestaHoras }, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede crear categorías.');
    }
    if (!nombre || !descripcion || !prioridadBase || !tiempoRespuestaHoras) {
      throw new AppError(400, 'Todos los campos de la categoría son obligatorios.');
    }
    return this.categoriaRepo.crear({
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      prioridadBase,
      tiempoRespuestaHoras: Number(tiempoRespuestaHoras)
    });
  }

  async listarUsuarios(query, usuario) {
    const filtro = { activo: true };
    if (query.rol) filtro.rol = query.rol;
    if (usuario.rol !== 'Admin' && query.rol !== 'Tecnico') {
      throw new AppError(403, 'No tienes permisos para consultar el directorio completo de usuarios.');
    }
    return this.usuarioRepo.listar(filtro);
  }

  async crearUsuario({ nombre, apellidos, correo, password, rol, departamento }, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede dar de alta usuarios con rol específico.');
    }
    if (!nombre || !apellidos || !correo || !password || !rol || !departamento) {
      throw new AppError(400, 'Todos los campos del usuario son obligatorios.');
    }
    const existente = await this.usuarioRepo.buscarPorCorreo(correo);
    if (existente) {
      throw new AppError(409, 'Ya existe un usuario con ese correo electrónico.');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const creado = await this.usuarioRepo.crear({
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      correo: correo.toLowerCase().trim(),
      passwordHash,
      rol,
      departamento: departamento.trim()
    });
    return this.usuarioRepo.buscarPorId(creado._id);
  }

  async bajaUsuario(idUsuario, usuario) {
    if (usuario.rol !== 'Admin') {
      throw new AppError(403, 'Solo el Administrador puede desactivar usuarios.');
    }
    if (idUsuario === usuario.id) {
      throw new AppError(422, 'No puedes desactivar tu propia cuenta de administrador.');
    }
    const actualizado = await this.usuarioRepo.actualizarPorId(idUsuario, { activo: false });
    if (!actualizado) throw new AppError(404, 'Usuario no encontrado.');
    return actualizado;
  }
}

module.exports = CatalogoService;
