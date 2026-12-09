// othon
// Script de inicialización para poblar la base de datos con usuarios de los tres roles, categorías y activos base.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { conectarMongo } = require('./config/db');
const Usuario = require('./models/Usuario');
const ActivoTI = require('./models/ActivoTI');
const CategoriaIncidencia = require('./models/CategoriaIncidencia');
const Ticket = require('./models/Ticket');
const BitacoraSeguimiento = require('./models/BitacoraSeguimiento');

async function ejecutarSeed() {
  await conectarMongo();

  await Promise.all([
    BitacoraSeguimiento.deleteMany({}),
    Ticket.deleteMany({}),
    ActivoTI.deleteMany({}),
    CategoriaIncidencia.deleteMany({}),
    Usuario.deleteMany({})
  ]);

  const hashPrueba = await bcrypt.hash('Recuerdame123', 10);

  const [admin, tecnico1, tecnico2, solicitante1, solicitante2] = await Usuario.insertMany([
    {
      nombre: 'Raul',
      apellidos: 'Hernandez Huerta',
      correo: 'admin@pcdigital.com.mx',
      passwordHash: hashPrueba,
      rol: 'Admin',
      departamento: 'Sistemas'
    },
    {
      nombre: 'Carlos',
      apellidos: 'Urena Andrade',
      correo: 'tecnico1@pcdigital.com.mx',
      passwordHash: hashPrueba,
      rol: 'Tecnico',
      departamento: 'Soporte TI'
    },
    {
      nombre: 'Othon',
      apellidos: 'Lozano Vidal',
      correo: 'tecnico2@pcdigital.com.mx',
      passwordHash: hashPrueba,
      rol: 'Tecnico',
      departamento: 'Soporte TI'
    },
    {
      nombre: 'Ana',
      apellidos: 'Gomez Ruiz',
      correo: 'ana.gomez@pcdigital.com.mx',
      passwordHash: hashPrueba,
      rol: 'Solicitante',
      departamento: 'Ventas'
    },
    {
      nombre: 'Luis',
      apellidos: 'Perez Morales',
      correo: 'luis.perez@pcdigital.com.mx',
      passwordHash: hashPrueba,
      rol: 'Solicitante',
      departamento: 'Compras'
    }
  ]);

  const [catSoftware, catRed, catHardware, catPreventivo] = await CategoriaIncidencia.insertMany([
    {
      nombre: 'Software ERP',
      descripcion: 'Fallas de facturacion, inventario o aplicaciones internas.',
      prioridadBase: 'Media',
      tiempoRespuestaHoras: 8
    },
    {
      nombre: 'Red y Conectividad',
      descripcion: 'Caidas de red local, internet o impresoras compartidas.',
      prioridadBase: 'Alta',
      tiempoRespuestaHoras: 4
    },
    {
      nombre: 'Hardware Critico',
      descripcion: 'Equipos que no encienden, servidores o fallas de disco.',
      prioridadBase: 'Critica',
      tiempoRespuestaHoras: 2
    },
    {
      nombre: 'Mantenimiento Preventivo',
      descripcion: 'Limpieza fisica, revision de discos y parches del sistema.',
      prioridadBase: 'Media',
      tiempoRespuestaHoras: 48
    }
  ]);

  // raulhh
  // Cargamos equipos representativos de PcDigital para probar levantamiento, preventivos y baja logica.
  const [eq1, eq2] = await ActivoTI.insertMany([
    {
      codigoInventario: 'PCD-PC-014',
      nombreEquipo: 'Dell Optiplex 7090',
      tipo: 'Desktop',
      marca: 'Dell',
      numeroSerie: 'MX-984512-DL',
      sucursal: 'Veracruz',
      estadoOperativo: 'Operativo',
      fechaUltimoMant: new Date('2026-04-12'),
      periodicidadMant: 180,
      idUsuarioResguardo: solicitante1._id
    },
    {
      codigoInventario: 'PCD-LAP-089',
      nombreEquipo: 'ThinkPad T14 Gen 3',
      tipo: 'Laptop',
      marca: 'Lenovo',
      numeroSerie: 'LN-442190-TP',
      sucursal: 'Xalapa',
      estadoOperativo: 'Operativo',
      fechaUltimoMant: new Date('2026-09-01'),
      periodicidadMant: 180,
      idUsuarioResguardo: solicitante2._id
    },
    {
      codigoInventario: 'PCD-SRV-002',
      nombreEquipo: 'PowerEdge T150',
      tipo: 'Servidor',
      marca: 'Dell',
      numeroSerie: 'SV-110293-PE',
      sucursal: 'Veracruz',
      estadoOperativo: 'Operativo',
      fechaUltimoMant: new Date('2026-10-15'),
      periodicidadMant: 90,
      idUsuarioResguardo: admin._id
    },
    {
      codigoInventario: 'PCD-IMP-005',
      nombreEquipo: 'Epson EcoTank L3250',
      tipo: 'Impresora',
      marca: 'Epson',
      numeroSerie: 'EP-558201-TK',
      sucursal: 'Cordoba',
      estadoOperativo: 'Operativo',
      fechaUltimoMant: new Date('2026-05-20'),
      periodicidadMant: 180,
      idUsuarioResguardo: solicitante1._id
    }
  ]);

  const [tck1] = await Ticket.insertMany([
    {
      folio: 'TCK-2026-001',
      titulo: 'Lentitud extrema al abrir modulo de facturacion',
      descripcion: 'El sistema tarda mas de 3 minutos en cargar facturas.',
      tipoTicket: 'Correctivo',
      estado: 'En Proceso',
      prioridad: 'Media',
      idSolicitante: solicitante1._id,
      idTecnico: tecnico1._id,
      idActivoTI: eq1._id,
      idCategoria: catSoftware._id
    },
    {
      folio: 'TCK-2026-002',
      titulo: 'Intermitencia al sincronizar inventario de sucursal',
      descripcion: 'Se pierde conexion con el servidor de sucursal cada hora.',
      tipoTicket: 'Correctivo',
      estado: 'Abierto',
      prioridad: 'Alta',
      idSolicitante: solicitante2._id,
      idTecnico: null,
      idActivoTI: eq2._id,
      idCategoria: catRed._id
    }
  ]);

  await BitacoraSeguimiento.create({
    idTicket: tck1._id,
    idAutor: tecnico1._id,
    tipoEntrada: 'Diagnostico',
    diagnostico: 'Consumo elevado de memoria por servicio de indexacion en segundo plano.',
    accionRealizada: 'Se reinicio el servicio y se libero cache temporal.'
  });

  console.log('Seed completado con exito:');
  console.log('- Admin:       admin@pcdigital.com.mx / Recuerdame123');
  console.log('- Tecnico 1:   tecnico1@pcdigital.com.mx / Recuerdame123');
  console.log('- Tecnico 2:   tecnico2@pcdigital.com.mx / Recuerdame123');
  console.log('- Solicitante: ana.gomez@pcdigital.com.mx / Recuerdame123');
  console.log('- Solicitante: luis.perez@pcdigital.com.mx / Recuerdame123');

  await mongoose.disconnect();
}

ejecutarSeed().catch((err) => {
  console.error('Error ejecutando el seed:', err);
  process.exit(1);
});
