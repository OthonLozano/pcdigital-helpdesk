// naelson
// Cliente HTTP centralizado para adjuntar el token JWT y normalisar los errores que manda Express.
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export async function apiFetch(ruta, opciones = {}) {
  const token = localStorage.getItem('pcd_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(opciones.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_BASE}${ruta}`, {
    ...opciones,
    headers
  });

  const datos = await respuesta.json().catch(() => ({}));

  // Si había sesión y el servidor responde 401 (token vencido o cuenta desactivada),
  // se avisa a AuthContext para cerrar la sesión y regresar al inicio de sesión.
  if (respuesta.status === 401 && token) {
    window.dispatchEvent(
      new CustomEvent('pcd:sesion-expirada', {
        detail: datos.error || 'Tu sesión expiró. Inicia sesión de nuevo.'
      })
    );
  }

  if (!respuesta.ok) {
    const error = new Error(datos.error || 'Ocurrió un error al comunicarse con el servidor.');
    error.status = respuesta.status;
    error.detalles = datos.detalles || null;
    throw error;
  }

  return datos;
}
