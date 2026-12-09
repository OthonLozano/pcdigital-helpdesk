// raulhh
// Controlador del inventario de activos de TI, programacion preventiva y baja logica condicionada.
function crearActivoController(activoService) {
  return {
    listar: async (req, res, next) => {
      try {
        const activos = await activoService.listarActivos(req.query, req.usuario);
        return res.status(200).json({ total: activos.length, activos });
      } catch (err) {
        return next(err);
      }
    },
    obtenerDetalle: async (req, res, next) => {
      try {
        const detalle = await activoService.obtenerDetalle(req.params.id, req.usuario);
        return res.status(200).json(detalle);
      } catch (err) {
        return next(err);
      }
    },
    crear: async (req, res, next) => {
      try {
        const activo = await activoService.crearActivo(req.body, req.usuario);
        return res.status(201).json({ activo });
      } catch (err) {
        return next(err);
      }
    },
    actualizar: async (req, res, next) => {
      try {
        const activo = await activoService.actualizarActivo(req.params.id, req.body, req.usuario);
        return res.status(200).json({ activo });
      } catch (err) {
        return next(err);
      }
    },
    programarPreventivo: async (req, res, next) => {
      try {
        const resultado = await activoService.programarPreventivo(req.params.id, req.body, req.usuario);
        return res.status(201).json(resultado);
      } catch (err) {
        return next(err);
      }
    },
    cancelarPreventivo: async (req, res, next) => {
      try {
        const resultado = await activoService.cancelarPreventivo(req.params.id, req.body, req.usuario);
        return res.status(200).json(resultado);
      } catch (err) {
        return next(err);
      }
    },
    posponerPreventivo: async (req, res, next) => {
      try {
        const resultado = await activoService.posponerPreventivo(req.params.id, req.body, req.usuario);
        return res.status(200).json(resultado);
      } catch (err) {
        return next(err);
      }
    },
    eliminar: async (req, res, next) => {
      try {
        const eliminado = await activoService.eliminarActivo(req.params.id, req.usuario);
        return res.status(200).json({ mensaje: `Equipo ${eliminado.codigoInventario} eliminado.`, eliminado });
      } catch (err) {
        return next(err);
      }
    },
    darDeBaja: async (req, res, next) => {
      try {
        const activo = await activoService.darDeBaja(req.params.id, req.body, req.usuario);
        return res.status(200).json({ activo });
      } catch (err) {
        return next(err);
      }
    }
  };
}

module.exports = crearActivoController;
