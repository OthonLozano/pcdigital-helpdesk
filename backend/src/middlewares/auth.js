// othon
// Middlewares de autenticación JWT y validación estricta de permisos por rol en el servidor.
const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const [tipo, token] = header.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return next(new AppError(401, 'Se requiere un token de autenticación válido.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = {
      id: payload.id,
      rol: payload.rol,
      correo: payload.correo,
      nombre: payload.nombre
    };
    return next();
  } catch (err) {
    return next(new AppError(401, 'El token es inválido o ha expirado.'));
  }
}

function requerirRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return next(new AppError(401, 'Sesión no autenticada.'));
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return next(new AppError(403, 'No tienes permisos para realizar esta operación.'));
    }
    return next();
  };
}

module.exports = { autenticar, requerirRol };
