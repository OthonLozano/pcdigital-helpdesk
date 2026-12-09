// raulhh
// Configuracion base de Vite para la SPA de PcDigital HelpDesk.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  }
});
