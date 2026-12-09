// othon
// Script de comparación acotada entre MongoDB (Mongoose) y PostgreSQL (Sequelize) sobre la entidad ActivoTI.
require('dotenv').config();
const mongoose = require('mongoose');
const { conectarMongo } = require('../config/db');
const Usuario = require('../models/Usuario');
const ActivoTI = require('../models/ActivoTI');
const ActivoRepository = require('../repositories/activoRepository');
const { crearActivoPgRepository } = require('./activoPgRepository');

async function medir(fn) {
  const inicio = performance.now();
  const resultado = await fn();
  const ms = Number((performance.now() - inicio).toFixed(2));
  return { resultado, ms };
}

async function ejecutarComparativa() {
  const codigoPrueba = 'PCD-CMP-999';
  const seriePrueba = 'CMP-PG-MONGO-999';

  await conectarMongo();
  const usuarioBase = await Usuario.findOne();
  if (!usuarioBase) {
    throw new Error('Ejecuta primero "node src/seed.js" para contar con un usuario base.');
  }

  await ActivoTI.deleteMany({ codigoInventario: codigoPrueba });
  const mongoRepo = new ActivoRepository();

  const mongoCrear = await medir(() =>
    mongoRepo.crear({
      codigoInventario: codigoPrueba,
      nombreEquipo: 'HP ProDesk 600 Comparativa',
      tipo: 'Desktop',
      marca: 'HP',
      numeroSerie: seriePrueba,
      sucursal: 'Veracruz',
      periodicidadMant: 180,
      estadoOperativo: 'Operativo',
      idUsuarioResguardo: usuarioBase._id
    })
  );
  const mongoListar = await medir(() => mongoRepo.listar({ codigoInventario: codigoPrueba }));
  const mongoActualizar = await medir(() =>
    mongoRepo.actualizarPorId(mongoCrear.resultado._id, {
      estadoOperativo: 'Baja',
      motivoBaja: 'Prueba comparativa de baja lógica'
    })
  );
  await ActivoTI.deleteMany({ codigoInventario: codigoPrueba });
  await mongoose.disconnect();

  const pgRepo = crearActivoPgRepository(process.env.PG_URI);
  await pgRepo.inicializar();

  const pgCrear = await medir(() =>
    pgRepo.crear({
      codigoInventario: codigoPrueba,
      nombreEquipo: 'HP ProDesk 600 Comparativa',
      tipo: 'Desktop',
      marca: 'HP',
      numeroSerie: seriePrueba,
      sucursal: 'Veracruz',
      periodicidadMant: 180,
      estadoOperativo: 'Operativo'
    })
  );
  const pgListar = await medir(() => pgRepo.listar({ codigoInventario: codigoPrueba }));
  const pgActualizar = await medir(() =>
    pgRepo.actualizarPorId(pgCrear.resultado.id, {
      estadoOperativo: 'Baja',
      motivoBaja: 'Prueba comparativa de baja lógica'
    })
  );
  await pgRepo.cerrar();

  console.log('\n=== EVIDENCIA DE COMPARATIVA ACOTADA: MONGODB (MONGOOSE) VS POSTGRESQL (SEQUELIZE) ===');
  console.table([
    { Operacion: 'Crear ActivoTI', MongoDB_ms: mongoCrear.ms, PostgreSQL_ms: pgCrear.ms },
    { Operacion: 'Consultar por codigo', MongoDB_ms: mongoListar.ms, PostgreSQL_ms: pgListar.ms },
    { Operacion: 'Baja logica', MongoDB_ms: mongoActualizar.ms, PostgreSQL_ms: pgActualizar.ms }
  ]);
  console.log('Conclusion: Ambas implementaciones respetaron la misma interfaz de repositorio.');
  console.log('Se mantiene MongoDB + Mongoose como motor principal por flexibilidad de esquemas en bitacora y tickets.');
}

ejecutarComparativa().catch((err) => {
  console.error('Error en comparativa PostgreSQL:', err);
  process.exit(1);
});
