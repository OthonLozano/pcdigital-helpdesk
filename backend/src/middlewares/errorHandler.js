// Carlos
// Clase de error controlada y middlewares centrales para responder siempre en JSON con el codigo HTTP correcto.
class AppError extends Error {
  constructor(status, message, detalles = null) {
    super(message);
    this.status = status;
    this.detalles = detalles;
  }
}

function notFoundHandler(req, res) {
  return res.status(404).json({ error: 'Ruta no encontrada.' });
}

function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const cuerpo = { error: err.message };
    if (err.detalles) cuerpo.detalles = err.detalles;
    return res.status(err.status).json(cuerpo);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'El cuerpo JSON está mal formado.' });
  }

  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: 'El identificador enviado no tiene un formato válido.' });
  }

  if (err && err.name === 'ValidationError') {
    const detalles = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Datos de entrada inválidos.', detalles });
  }

  if (err && err.code === 11000) {
    const campo = Object.keys(err.keyPattern || {})[0] || 'registro';
    return res.status(409).json({ error: `Ya existe un registro con ese valor en ${campo}.` });
  }

  console.error('Error no controlado:', err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
}

module.exports = { AppError, notFoundHandler, errorHandler };
