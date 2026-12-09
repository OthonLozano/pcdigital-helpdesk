// Carlos
// Enrutador principal de la API REST con proteccion de sesion y roles por endpoint.
const express = require('express');
const { requerirRol } = require('../middlewares/auth');

function crearRutas({ autenticar, authController, ticketController, activoController, catalogoController }) {
  const router = express.Router();

  router.get('/health', (req, res) => {
    res.status(200).json({ ok: true, servicio: 'PcDigital HelpDesk & Asset Control API' });
  });

  // Rutas de autenticacion
  router.post('/auth/register', authController.registrar);
  router.post('/auth/login', authController.iniciarSesion);
  router.get('/auth/me', autenticar, authController.perfil);

  // Rutas de catalogos
  router.get('/categorias', autenticar, catalogoController.listarCategorias);
  router.post('/categorias', autenticar, requerirRol('Admin'), catalogoController.crearCategoria);
  router.get('/usuarios', autenticar, catalogoController.listarUsuarios);
  router.post('/usuarios', autenticar, requerirRol('Admin'), catalogoController.crearUsuario);
  router.patch('/usuarios/:id/baja', autenticar, requerirRol('Admin'), catalogoController.bajaUsuario);

  // Rutas de inventario y mantenimiento preventivo (Proceso 3)
  router.get('/activos', autenticar, activoController.listar);
  router.get('/activos/:id', autenticar, activoController.obtenerDetalle);
  router.post('/activos', autenticar, requerirRol('Admin'), activoController.crear);
  router.patch('/activos/:id', autenticar, requerirRol('Admin', 'Tecnico'), activoController.actualizar);
  router.post('/activos/:id/preventivo', autenticar, requerirRol('Admin'), activoController.programarPreventivo);
  router.patch('/activos/:id/baja', autenticar, requerirRol('Admin'), activoController.darDeBaja);
  router.delete('/activos/:id', autenticar, requerirRol('Admin'), activoController.eliminar);
  router.patch('/preventivos/:id/cancelar', autenticar, requerirRol('Admin'), activoController.cancelarPreventivo);
  router.patch('/preventivos/:id/posponer', autenticar, requerirRol('Admin'), activoController.posponerPreventivo);

  // Rutas de tickets y bitacora (Procesos 1 y 2)
  router.get('/tickets', autenticar, ticketController.listar);
  router.get('/tickets/:id', autenticar, ticketController.obtenerDetalle);
  router.post('/tickets', autenticar, requerirRol('Solicitante', 'Admin'), ticketController.crear);
  router.patch('/tickets/:id', autenticar, requerirRol('Solicitante', 'Admin'), ticketController.editar);
  router.patch('/tickets/:id/asignar', autenticar, requerirRol('Admin'), ticketController.asignar);
  router.patch('/tickets/:id/estado', autenticar, ticketController.cambiarEstado);
  router.post('/tickets/:id/bitacora', autenticar, ticketController.agregarBitacora);

  return router;
}

module.exports = crearRutas;
