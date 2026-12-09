// othon
// Controlador HTTP para los catálogos de categorías de incidencia y usuarios.
function crearCatalogoController(catalogoService) {
  return {
    listarCategorias: async (req, res, next) => {
      try {
        const categorias = await catalogoService.listarCategorias();
        return res.status(200).json({ categorias });
      } catch (err) {
        return next(err);
      }
    },
    crearCategoria: async (req, res, next) => {
      try {
        const categoria = await catalogoService.crearCategoria(req.body, req.usuario);
        return res.status(201).json({ categoria });
      } catch (err) {
        return next(err);
      }
    },
    listarUsuarios: async (req, res, next) => {
      try {
        const usuarios = await catalogoService.listarUsuarios(req.query, req.usuario);
        return res.status(200).json({ usuarios });
      } catch (err) {
        return next(err);
      }
    },
    crearUsuario: async (req, res, next) => {
      try {
        const usuario = await catalogoService.crearUsuario(req.body, req.usuario);
        return res.status(201).json({ usuario });
      } catch (err) {
        return next(err);
      }
    },
    bajaUsuario: async (req, res, next) => {
      try {
        const usuario = await catalogoService.bajaUsuario(req.params.id, req.usuario);
        return res.status(200).json({ usuario });
      } catch (err) {
        return next(err);
      }
    }
  };
}

module.exports = crearCatalogoController;
