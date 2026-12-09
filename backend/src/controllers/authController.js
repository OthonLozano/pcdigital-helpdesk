// othon
// Controlador HTTP de autenticación (registro, inicio de sesión y perfil actual).
function crearAuthController(authService) {
  return {
    registrar: async (req, res, next) => {
      try {
        const resultado = await authService.registrar(req.body);
        return res.status(201).json(resultado);
      } catch (err) {
        return next(err);
      }
    },
    iniciarSesion: async (req, res, next) => {
      try {
        const resultado = await authService.iniciarSesion(req.body);
        return res.status(200).json(resultado);
      } catch (err) {
        return next(err);
      }
    },
    perfil: async (req, res, next) => {
      try {
        const usuario = await authService.obtenerPerfil(req.usuario.id);
        return res.status(200).json({ usuario });
      } catch (err) {
        return next(err);
      }
    }
  };
}

module.exports = crearAuthController;
