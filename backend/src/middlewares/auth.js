// othon
// Middlewares de autenticación JWT y validación estricta de permisos por rol en el servidor.
const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

// El middleware se crea con el repositorio de usuarios inyectado (igual que los servicios)
// para comprobar en cada petición que la cuenta siga existiendo y activa. Así, un usuario
// dado de baja pierde el acceso de inmediato aunque su token aún no haya expirado, y el rol
// se toma de la base de datos y no del token.
function crearAutenticar({ usuarioRepo }) {
  return async function autenticar(req, res, next) {
    const header = req.headers.authorization || '';
    const [tipo, token] = header.split(' ');

    if (tipo !== 'Bearer' || !token) {
      return next(new AppError(401, 'Se requiere un token de autenticación válido.'));
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return next(new AppError(401, 'El token es inválido o ha expirado.'));
    }

    try {
      const usuario = await usuarioRepo.buscarPorId(payload.id);
      if (!usuario || !usuario.activo) {
        return next(new AppError(401, 'La cuenta no existe o fue desactivada. Inicia sesión de nuevo.'));
      }

      req.usuario = {
        id: usuario._id.toString(),
        rol: usuario.rol,
        correo: usuario.correo,
        nombre: `${usuario.nombre} ${usuario.apellidos}`
      };
      return next();
    } catch (err) {
      return next(err);
    }
  };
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

module.exports = { crearAutenticar, requerirRol };
