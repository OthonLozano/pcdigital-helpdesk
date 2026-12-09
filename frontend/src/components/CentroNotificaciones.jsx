// othon
// Centro visual de notificaciones con posicionamiento dinámico respecto al botón y cierre con Esc.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNotificaciones } from '../context/NotificacionesContext';

export default function CentroNotificaciones() {
  const {
    permisoAceptado,
    mostrarBannerPermiso,
    aceptarNotificaciones,
    rechazarNotificaciones,
    reabrirSolicitudPermiso,
    historial,
    noLeidas,
    toastActivo,
    cerrarToast,
    marcarTodasLeidas,
    limpiarHistorial
  } = useNotificaciones();

  const [panelAbierto, setPanelAbierto] = useState(false);
  const [estiloPanel, setEstiloPanel] = useState({});
  const contenedorRef = useRef(null);
  const botonCampanaRef = useRef(null);

  // othon
  // Calcula la posición horizontal y vertical del menú según la ubicación real de la campana.
  useLayoutEffect(() => {
    if (!panelAbierto) return;

    const calcularPosicion = () => {
      const margen = 12;
      const anchoDeseado = Math.min(330, window.innerWidth - margen * 2);
      const rectBoton = botonCampanaRef.current?.getBoundingClientRect();

      if (!rectBoton) {
        setEstiloPanel({
          top: '64px',
          left: `${margen}px`,
          width: `${anchoDeseado}px`
        });
        return;
      }

      // Alineamos el borde derecho del menú con el borde derecho del botón,
      // pero limitamos para que nunca quede por debajo de `margen` ni pase `window.innerWidth - margen`.
      let leftCalculado = rectBoton.right - anchoDeseado;
      if (leftCalculado + anchoDeseado > window.innerWidth - margen) {
        leftCalculado = window.innerWidth - margen - anchoDeseado;
      }
      if (leftCalculado < margen) {
        leftCalculado = margen;
      }

      const topCalculado = Math.min(rectBoton.bottom + 8, window.innerHeight - 120);

      setEstiloPanel({
        top: `${Math.max(8, topCalculado)}px`,
        left: `${leftCalculado}px`,
        width: `${anchoDeseado}px`
      });
    };

    calcularPosicion();
    window.addEventListener('resize', calcularPosicion);
    window.addEventListener('scroll', calcularPosicion, true);

    return () => {
      window.removeEventListener('resize', calcularPosicion);
      window.removeEventListener('scroll', calcularPosicion, true);
    };
  }, [panelAbierto]);

  // othon
  // Permite cerrar el menú desplegable presionando Escape o haciendo clic fuera del componente.
  useEffect(() => {
    if (!panelAbierto) return;

    const manejarTecla = (e) => {
      if (e.key === 'Escape') {
        setPanelAbierto(false);
      }
    };

    const manejarClicFuera = (e) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setPanelAbierto(false);
      }
    };

    window.addEventListener('keydown', manejarTecla);
    document.addEventListener('mousedown', manejarClicFuera);

    return () => {
      window.removeEventListener('keydown', manejarTecla);
      document.removeEventListener('mousedown', manejarClicFuera);
    };
  }, [panelAbierto]);

  return (
    <>
      {mostrarBannerPermiso && (
        <div className="permiso-banner" role="dialog" aria-label="Aviso de notificaciones">
          <div className="permiso-texto">
            <i className="fa-solid fa-bell" aria-hidden="true"></i>
            <div>
              <strong>¿Deseas activar las notificaciones de PcDigital HelpDesk?</strong>
              <div className="texto-suave">
                Te avisaremos cuando asignen tickets a técnicos o cuando tu reporte sea atendido.
              </div>
            </div>
          </div>
          <div className="acciones-fila">
            <button type="button" className="btn-primario btn-chico" onClick={aceptarNotificaciones}>
              <i className="fa-solid fa-check" aria-hidden="true"></i> Aceptar
            </button>
            <button type="button" className="btn-secundario btn-chico" onClick={rechazarNotificaciones}>
              Ahora no
            </button>
          </div>
        </div>
      )}

      <div className="notif-campana-wrap" ref={contenedorRef}>
        <button
          ref={botonCampanaRef}
          type="button"
          className={`btn-campana ${noLeidas > 0 ? 'tiene-nuevas' : ''}`}
          aria-label="Notificaciones"
          aria-expanded={panelAbierto}
          onClick={() => {
            const proximo = !panelAbierto;
            setPanelAbierto(proximo);
            if (proximo && noLeidas > 0) marcarTodasLeidas();
          }}
        >
          <i className="fa-solid fa-bell" aria-hidden="true"></i>
          {noLeidas > 0 && <span className="notif-contador">{noLeidas}</span>}
        </button>

        {panelAbierto && (
          <div
            className="notif-dropdown"
            role="dialog"
            aria-label="Panel de notificaciones"
            style={estiloPanel}
          >
            <div className="notif-dropdown-header">
              <strong>Notificaciones</strong>
              <div className="acciones-fila">
                {!permisoAceptado && (
                  <button
                    type="button"
                    className="btn-primario btn-chico"
                    onClick={reabrirSolicitudPermiso}
                  >
                    Activar
                  </button>
                )}
                {historial.length > 0 && (
                  <button
                    type="button"
                    className="btn-secundario btn-chico"
                    onClick={limpiarHistorial}
                  >
                    Limpiar
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secundario btn-chico"
                  aria-label="Cerrar notificaciones"
                  title="Cerrar (Esc)"
                  onClick={() => setPanelAbierto(false)}
                >
                  <i className="fa-solid fa-xmark" aria-hidden="true"></i> Cerrar
                </button>
              </div>
            </div>

            {!permisoAceptado ? (
              <p className="texto-suave" style={{ padding: '8px 0' }}>
                Las notificaciones están desactivadas. Pulsa "Activar" para recibir avisos.
              </p>
            ) : historial.length === 0 ? (
              <p className="texto-suave" style={{ padding: '8px 0' }}>
                Sin notificaciones nuevas por ahora.
              </p>
            ) : (
              <div className="notif-lista">
                {historial.map((item) => (
                  <div key={item.id} className={`notif-item ${item.leida ? '' : 'no-leida'}`}>
                    <div className="notif-item-top">
                      <strong>{item.titulo}</strong>
                      <span>{item.fecha}</span>
                    </div>
                    <p>{item.mensaje}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {toastActivo && permisoAceptado && (
        <div className={`toast-alerta toast-${toastActivo.tipo}`} role="status">
          <div className="toast-contenido">
            <i
              className={`fa-solid ${
                toastActivo.tipo === 'exito'
                  ? 'fa-circle-check'
                  : toastActivo.tipo === 'alerta'
                    ? 'fa-triangle-exclamation'
                    : 'fa-bell'
              }`}
              aria-hidden="true"
            ></i>
            <div>
              <strong>{toastActivo.titulo}</strong>
              <p>{toastActivo.mensaje}</p>
            </div>
          </div>
          <button
            type="button"
            className="toast-cerrar"
            aria-label="Cerrar aviso"
            onClick={cerrarToast}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
      )}
    </>
  );
}
