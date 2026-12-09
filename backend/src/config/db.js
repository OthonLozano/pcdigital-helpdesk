// othon
// Módulo encargado de establecer la conexión persistente con MongoDB mediante Mongoose.
const mongoose = require('mongoose');

async function conectarMongo(uri) {
  const mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('No se encontró la variable de entorno MONGO_URI.');
  }

  await mongoose.connect(mongoUri);
  console.log('Conexión establecida correctamente con MongoDB.');
  return mongoose.connection;
}

module.exports = { conectarMongo };
