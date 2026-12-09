// naelson
// Controlador para recibir peticiones de tickets, filtros, asigancion de tecnicos y bitacora.
function crearTicketController(ticketService) {
  return {
    listar: async (req, res, next) => {
      try {
        const tickets = await ticketService.listarTickets(req.query, req.usuario);
        return res.status(200).json({ total: tickets.length, tickets });
      } catch (err) {
        return next(err);
      }
    },
    obtenerDetalle: async (req, res, next) => {
      try {
        const detalle = await ticketService.obtenerDetalle(req.params.id, req.usuario);
        return res.status(200).json(detalle);
      } catch (err) {
        return next(err);
      }
    },
    crear: async (req, res, next) => {
      try {
        const ticket = await ticketService.crearTicket(req.body, req.usuario);
        return res.status(201).json({ ticket });
      } catch (err) {
        return next(err);
      }
    },
    editar: async (req, res, next) => {
      try {
        const ticket = await ticketService.editarTicket(req.params.id, req.body, req.usuario);
        return res.status(200).json({ ticket });
      } catch (err) {
        return next(err);
      }
    },
    asignar: async (req, res, next) => {
      try {
        const ticket = await ticketService.asignarTecnico(req.params.id, req.body, req.usuario);
        return res.status(200).json({ ticket });
      } catch (err) {
        return next(err);
      }
    },
    cambiarEstado: async (req, res, next) => {
      try {
        const ticket = await ticketService.cambiarEstado(req.params.id, req.body, req.usuario);
        return res.status(200).json({ ticket });
      } catch (err) {
        return next(err);
      }
    },
    agregarBitacora: async (req, res, next) => {
      try {
        const entrada = await ticketService.agregarBitacora(req.params.id, req.body, req.usuario);
        return res.status(201).json({ entrada });
      } catch (err) {
        return next(err);
      }
    }
  };
}

module.exports = crearTicketController;
