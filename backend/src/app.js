// Carlos
// Ensamblado de la aplicacion Express mediante inyeccion de dependencias para desacoplar capas y facilitar pruebas.
const express = require('express');
const cors = require('cors');

const UsuarioRepository = require('./repositories/usuarioRepository');
const ActivoRepository = require('./repositories/activoRepository');
const CategoriaRepository = require('./repositories/categoriaRepository');
const TicketRepository = require('./repositories/ticketRepository');
const BitacoraRepository = require('./repositories/bitacoraRepository');

const AuthService = require('./services/authService');
const TicketService = require('./services/ticketService');
const ActivoService = require('./services/activoService');
const CatalogoService = require('./services/catalogoService');

const crearAuthController = require('./controllers/authController');
const crearTicketController = require('./controllers/ticketController');
const crearActivoController = require('./controllers/activoController');
const crearCatalogoController = require('./controllers/catalogoController');
const crearRutas = require('./routes');
const { crearAutenticar } = require('./middlewares/auth');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

function crearApp(dependenciasPersonalizadas = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const usuarioRepo = dependenciasPersonalizadas.usuarioRepo || new UsuarioRepository();
  const activoRepo = dependenciasPersonalizadas.activoRepo || new ActivoRepository();
  const categoriaRepo = dependenciasPersonalizadas.categoriaRepo || new CategoriaRepository();
  const ticketRepo = dependenciasPersonalizadas.ticketRepo || new TicketRepository();
  const bitacoraRepo = dependenciasPersonalizadas.bitacoraRepo || new BitacoraRepository();

  const authService = new AuthService({ usuarioRepo });
  const ticketService = new TicketService({ ticketRepo, activoRepo, categoriaRepo, usuarioRepo, bitacoraRepo });
  const activoService = new ActivoService({ activoRepo, ticketRepo, categoriaRepo, usuarioRepo, bitacoraRepo });
  const catalogoService = new CatalogoService({ categoriaRepo, usuarioRepo });

  const rutas = crearRutas({
    autenticar: crearAutenticar({ usuarioRepo }),
    authController: crearAuthController(authService),
    ticketController: crearTicketController(ticketService),
    activoController: crearActivoController(activoService),
    catalogoController: crearCatalogoController(catalogoService)
  });

  app.use('/api', rutas);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { crearApp };
