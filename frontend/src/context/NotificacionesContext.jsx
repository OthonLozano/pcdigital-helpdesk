// othon
// Contexto de notificaciones que detecta cambios en tickets según el rol y dispara avisos emergentes.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from './AuthContext';

const PERMISO_KEY = 'pcd_notif_aceptadas';
const HISTORIAL_KEY = 'pcd_notif_historial';
const SNAPSHOT_KEY = 'pcd_notif_snapshot';

export const LOGO_PCDIGITAL =
  'https://imagedelivery.net/wExMwKP1304LY2ReXCyTPg/b3a3dd83-fb24-405d-ff8a-8ab6c0daa100/w=386,h=140';

const NotificacionesContext = createContext(null);

function leerJsonSeguro(clave, fallback) {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function NotificacionesProvider({ children }) {
  const { usuario } = useAuth();

  const [permisoAceptado, setPermisoAceptado] = useState(() => {
    const guardado = leerJsonSeguro(PERMISO_KEY, null);
    return guardado === true;
  });

  const [mostrarBannerPermiso, setMostrarBannerPermiso] = useState(() => {
    return leerJsonSeguro(PERMISO_KEY, null) === null;
  });

  const [historial, setHistorial] = useState(() => leerJsonSeguro(HISTORIAL_KEY, []));
  const [toastActivo, setToastActivo] = useState(null);
  const snapshotRef = useRef(leerJsonSeguro(SNAPSHOT_KEY, {}));
  const inicializadoRef = useRef(false);

  useEffect(() => {
    localStorage.setItem(HISTORIAL_KEY, JSON.stringify(historial.slice(0, 25)));
  }, [historial]);

  useEffect(() => {
    if (!usuario) {
      inicializadoRef.current = false;
      setToastActivo(null);
    }
  }, [usuario]);

  const dispararAviso = useCallback(
    (titulo, mensaje, tipo = 'info') => {
      if (!permisoAceptado) return;

      const nueva = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        titulo,
        mensaje,
        tipo,
        fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        leida: false
      };

      setHistorial((prev) => [nueva, ...prev].slice(0, 25));
      setToastActivo(nueva);

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(titulo, { body: mensaje });
        } catch {
          // Algunos navegadores bloquean notificaciones nativas en contextos no seguros
        }
      }
    },
    [permisoAceptado]
  );

  useEffect(() => {
    if (!toastActivo) return;
    const timer = setTimeout(() => setToastActivo(null), 5500);
    return () => clearTimeout(timer);
  }, [toastActivo]);

  const aceptarNotificaciones = async () => {
    localStorage.setItem(PERMISO_KEY, JSON.stringify(true));
    setPermisoAceptado(true);
    setMostrarBannerPermiso(false);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignorar si el usuario cierra el diálogo del navegador
      }
    }

    const avisoBienvenida = {
      id: `${Date.now()}-ok`,
      titulo: 'Notificaciones activadas',
      mensaje: 'Recibirás avisos cuando asignen tickets o cambie el estado de atención.',
      tipo: 'exito',
      fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      leida: false
    };
    setHistorial((prev) => [avisoBienvenida, ...prev].slice(0, 25));
    setToastActivo(avisoBienvenida);
  };

  const rechazarNotificaciones = () => {
    localStorage.setItem(PERMISO_KEY, JSON.stringify(false));
    setPermisoAceptado(false);
    setMostrarBannerPermiso(false);
  };

  const reabrirSolicitudPermiso = () => {
    setMostrarBannerPermiso(true);
  };

  const sincronizarConTickets = useCallback(
    (ticketsLista = []) => {
      if (!usuario) return;

      const nuevoSnapshot = {};
      for (const t of ticketsLista) {
        const tecNombre = t.idTecnico
          ? `${t.idTecnico.nombre || ''} ${t.idTecnico.apellidos || ''}`.trim()
          : '';
        nuevoSnapshot[t._id] = {
          folio: t.folio,
          titulo: t.titulo,
          estado: t.estado,
          prioridad: t.prioridad,
          idTecnico: t.idTecnico?._id || null,
          nombreTecnico: tecNombre
        };
      }

      if (!inicializadoRef.current) {
        snapshotRef.current = nuevoSnapshot;
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(nuevoSnapshot));
        inicializadoRef.current = true;
        return;
      }

      const previo = snapshotRef.current || {};

      for (const id of Object.keys(nuevoSnapshot)) {
        const actual = nuevoSnapshot[id];
        const anterior = previo[id];

        if (usuario.rol === 'Tecnico') {
          const asignadoAhora = actual.idTecnico === usuario.id;
          const estabaAsignadoAntes = anterior && anterior.idTecnico === usuario.id;

          if (asignadoAhora && !estabaAsignadoAntes) {
            dispararAviso(
              `Nuevo ticket asignado: ${actual.folio}`,
              `El administrador te asignó "${actual.titulo}" (Prioridad: ${actual.prioridad}).`,
              'alerta'
            );
          } else if (asignadoAhora && anterior && anterior.prioridad !== actual.prioridad) {
            dispararAviso(
              `Prioridad actualizada en ${actual.folio}`,
              `La prioridad cambió de ${anterior.prioridad} a ${actual.prioridad}.`,
              'info'
            );
          }
        }

        if (usuario.rol === 'Solicitante' && anterior) {
          const fueAsignadoOEnProceso =
            anterior.estado === 'Abierto' &&
            ['Asignado', 'En Proceso'].includes(actual.estado) &&
            actual.nombreTecnico;

          if (fueAsignadoOEnProceso) {
            dispararAviso(
              `Ticket en atención: ${actual.folio}`,
              `Tu ticket "${actual.titulo}" ya está siendo atendido por ${actual.nombreTecnico} (${actual.estado}).`,
              'info'
            );
          } else if (
            actual.nombreTecnico &&
            !anterior.nombreTecnico &&
            ['Asignado', 'En Proceso'].includes(actual.estado)
          ) {
            dispararAviso(
              `Técnico asignado a ${actual.folio}`,
              `Se asignó a ${actual.nombreTecnico} para atender tu reporte.`,
              'info'
            );
          }

          const fueAtendido =
            !['Resuelto', 'Cerrado'].includes(anterior.estado) &&
            ['Resuelto', 'Cerrado'].includes(actual.estado);

          if (fueAtendido) {
            dispararAviso(
              `Ticket atendido: ${actual.folio}`,
              `Tu reporte "${actual.titulo}" ya fue atendido y pasó a estado ${actual.estado}.`,
              'exito'
            );
          }
        }
      }

      snapshotRef.current = nuevoSnapshot;
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(nuevoSnapshot));
    },
    [usuario, dispararAviso]
  );

  // //raulhh
  // Consulta periodica ligera en segundo plano para detectar asignaciones o resoluciones sin recargar.
  useEffect(() => {
    if (!usuario) return;

    let activo = true;
    const revisarCambios = async () => {
      try {
        const res = await apiFetch('/tickets');
        if (activo && Array.isArray(res.tickets)) {
          sincronizarConTickets(res.tickets);
        }
      } catch {
        // Si la sesion caduco o no hay red momentanea, se reintenta en el siguiente ciclo
      }
    };

    revisarCambios();
    const intervalo = setInterval(revisarCambios, 8000);

    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, [usuario, sincronizarConTickets]);

  const marcarTodasLeidas = () => {
    setHistorial((prev) => prev.map((item) => ({ ...item, leida: true })));
  };

  const limpiarHistorial = () => {
    setHistorial([]);
    setToastActivo(null);
  };

  const noLeidas = historial.filter((n) => !n.leida).length;

  return (
    <NotificacionesContext.Provider
      value={{
        permisoAceptado,
        mostrarBannerPermiso,
        aceptarNotificaciones,
        rechazarNotificaciones,
        reabrirSolicitudPermiso,
        historial,
        noLeidas,
        toastActivo,
        cerrarToast: () => setToastActivo(null),
        marcarTodasLeidas,
        limpiarHistorial,
        sincronizarConTickets
      }}
    >
      {children}
    </NotificacionesContext.Provider>
  );
}

export function useNotificaciones() {
  return useContext(NotificacionesContext);
}
