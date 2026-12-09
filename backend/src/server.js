// raulhh
// Punto de entrada del servidor backend: conecta MongoDB y levanta la API en el puerto configurado.
require('dotenv').config();
const { conectarMongo } = require('./config/db');
const { crearApp } = require('./app');

const PORT = process.env.PORT || 4000;

async function iniciarServidor() {
  await conectarMongo();
  const app = crearApp();
  app.listen(PORT, () => {
    console.log(`API PcDigital HelpDesk escuchando en http://localhost:${PORT}`);
  });
}

iniciarServidor().catch((err) => {
  console.error('No se pudo iniciar el servidor:', err);
  process.exit(1);
});
