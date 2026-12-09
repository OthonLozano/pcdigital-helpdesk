// Carlos
// Repositorio de BitacoraSeguimiento para consultar historial y validar diagnosticos obligatorios.
const BitacoraSeguimiento = require('../models/BitacoraSeguimiento');

class BitacoraRepository {
  async listarPorTicket(idTicket) {
    return BitacoraSeguimiento.find({ idTicket })
      .populate('idAutor', 'nombre apellidos correo rol')
      .sort({ fechaRegistro: 1 });
  }

  async contarDiagnosticos(idTicket) {
    return BitacoraSeguimiento.countDocuments({
      idTicket,
      tipoEntrada: 'Diagnostico'
    });
  }

  async crear(datos) {
    const creada = await BitacoraSeguimiento.create(datos);
    return BitacoraSeguimiento.findById(creada._id).populate('idAutor', 'nombre apellidos correo rol');
  }
}

module.exports = BitacoraRepository;
