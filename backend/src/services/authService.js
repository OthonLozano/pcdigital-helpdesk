// othon
// Servicio de autenticación encargado del registro seguro con hash bcrypt y emisión de tokens JWT.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { AppError } = require('../middlewares/errorHandler');

class AuthService {
  constructor({ usuarioRepo }) {
    this.usuarioRepo = usuarioRepo;
  }

  generarToken(usuario) {
    return jwt.sign(
      {
        id: usuario._id.toString(),
        rol: usuario.rol,
        correo: usuario.correo,
        nombre: `${usuario.nombre} ${usuario.apellidos}`
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );
  }

  formatearUsuario(usuario) {
    return {
      id: usuario._id.toString(),
      nombre: usuario.nombre,
      apellidos: usuario.apellidos,
      correo: usuario.correo,
      rol: usuario.rol,
      departamento: usuario.departamento,
      activo: usuario.activo
    };
  }

  async registrar({ nombre, apellidos, correo, password, departamento }) {
    if (!nombre || !apellidos || !correo || !password || !departamento) {
      throw new AppError(400, 'Todos los campos de registro son obligatorios.');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError(400, 'La contraseña debe tener al menos 6 caracteres.');
    }

    const existente = await this.usuarioRepo.buscarPorCorreo(correo);
    if (existente) {
      throw new AppError(409, 'Ya existe una cuenta registrada con ese correo electrónico.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const usuario = await this.usuarioRepo.crear({
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      correo: correo.toLowerCase().trim(),
      passwordHash,
      rol: 'Solicitante',
      departamento: departamento.trim(),
      activo: true
    });

    const token = this.generarToken(usuario);
    return { token, usuario: this.formatearUsuario(usuario) };
  }

  async iniciarSesion({ correo, password }) {
    if (!correo || !password) {
      throw new AppError(400, 'Debes proporcionar correo y contraseña.');
    }

    const usuario = await this.usuarioRepo.buscarPorCorreo(correo);
    if (!usuario || !usuario.activo) {
      throw new AppError(401, 'Credenciales inválidas o cuenta inactiva.');
    }

    const coincide = await bcrypt.compare(password, usuario.passwordHash);
    if (!coincide) {
      throw new AppError(401, 'Credenciales inválidas o cuenta inactiva.');
    }

    const token = this.generarToken(usuario);
    return { token, usuario: this.formatearUsuario(usuario) };
  }

  async obtenerPerfil(idUsuario) {
    const usuario = await this.usuarioRepo.buscarPorId(idUsuario);
    if (!usuario || !usuario.activo) {
      throw new AppError(404, 'Usuario no encontrado.');
    }
    return this.formatearUsuario(usuario);
  }
}

module.exports = AuthService;
