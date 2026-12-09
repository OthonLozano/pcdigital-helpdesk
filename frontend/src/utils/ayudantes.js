// naelson
// Funciones auxiliares reutilisables con las tres formas de declaracion vistas en clase.

// 1. Funcion declarada con function: devuelve una etiqueta legible del equipo y su sucursal.
export function describirActivo(activo) {
  if (!activo) return 'Equipo sin asignar';
  return `${activo.codigoInventario} — ${activo.nombreEquipo} (${activo.sucursal || 'Veracruz'})`;
}

// 2. Funciones flecha con retorno implicito: comprueban estado operativo y ticket activo.
export const esActivoOperativo = (activo) => activo && activo.estadoOperativo !== 'Baja';
export const esTicketActivo = (ticket) =>
  ['Abierto', 'Asignado', 'En Proceso'].includes(ticket.estado);

// 3. Funcion flecha con bloque y return explicito: normaliza texto para busquedas sin distinguir mayusculas.
export const normalizarTexto = (texto) => {
  const limpio = String(texto ?? '').trim().toLowerCase();
  return limpio;
};
