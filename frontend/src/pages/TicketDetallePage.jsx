// //Carlos
// Vista 2: detalle del ticket, bitacora con bloqueo al resolver/cerrar y notifcaciones inmediatas.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNotificaciones } from '../context/NotificacionesContext';

export default function TicketDetallePage() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { sincronizarConTickets } = useNotificaciones();

  const [ticket, setTicket] = useState(null);
  const [bitacora, setBitacora] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [diagnostico, setDiagnostico] = useState('');
  const [accionRealizada, setAccionRealizada] = useState('');
  const [copiado, setCopiado] = useState(false);

  // Formulario para posponer una orden preventiva (solo Administrador).
  const [mostrarPosponer, setMostrarPosponer] = useState(false);
  const [nuevaFechaLimite, setNuevaFechaLimite] = useState('');
  const [motivoPosponer, setMotivoPosponer] = useState('');

  const cargarDetalle = async () => {
    try {
      setCargando(true);
      const res = await apiFetch(`/tickets/${id}`);
      setTicket(res.ticket);
      setBitacora(res.bitacora || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDetalle();
  }, [id]);

  // //naelson
  // Utilidad rapida para copiar el folio al portapapeles sin dependencias extra.
  const copiarFolio = () => {
    if (!ticket) return;
    if (navigator.clipboard) navigator.clipboard.writeText(ticket.folio);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  };

  const manejarAgregarBitacora = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!diagnostico.trim()) {
      setError('Debes escribir el diagnóstico o comentario antes de guardar.');
      return;
    }

    const tipoEntrada = usuario.rol === 'Solicitante' ? 'Comentario' : 'Diagnostico';

    try {
      await apiFetch(`/tickets/${id}/bitacora`, {
        method: 'POST',
        body: JSON.stringify({ diagnostico, accionRealizada, tipoEntrada })
      });
      setDiagnostico('');
      setAccionRealizada('');
      setMensaje(
        tipoEntrada === 'Diagnostico'
          ? 'Diagnóstico guardado en la bitácora.'
          : 'Comentario registrado en el seguimiento.'
      );
      await cargarDetalle();
    } catch (err) {
      setError(err.message);
    }
  };

  const cambiarEstado = async (nuevoEstado) => {
    setError('');
    setMensaje('');

    if (nuevoEstado === 'Cerrado') {
      const confirma = window.confirm('¿Confirmas el cierre definitivo de este ticket?');
      if (!confirma) return;
    }

    try {
      const res = await apiFetch(`/tickets/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estado: nuevoEstado })
      });
      setTicket(res.ticket);
      setMensaje(`Estado actualizado a ${nuevoEstado}.`);
      const listaRes = await apiFetch('/tickets').catch(() => null);
      if (listaRes?.tickets) sincronizarConTickets(listaRes.tickets);
      await cargarDetalle();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarPosponer = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!nuevaFechaLimite || !motivoPosponer.trim()) {
      setError('Indica la nueva fecha límite y el motivo para posponer la orden.');
      return;
    }

    try {
      await apiFetch(`/preventivos/${id}/posponer`, {
        method: 'PATCH',
        body: JSON.stringify({ nuevaFechaLimite, motivo: motivoPosponer })
      });
      setMensaje(`Orden pospuesta al ${new Date(nuevaFechaLimite).toLocaleDateString('es-MX', { timeZone: 'UTC' })}.`);
      setMostrarPosponer(false);
      setNuevaFechaLimite('');
      setMotivoPosponer('');
      await cargarDetalle();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarCancelarOrden = async () => {
    setError('');
    setMensaje('');

    const motivo = window.prompt(`Escribe el motivo para cancelar la orden ${ticket.folio}:`);
    if (motivo === null) return;
    if (!motivo.trim()) {
      setError('Debes indicar el motivo de la cancelación.');
      return;
    }
    const confirma = window.confirm(`¿Confirmas cancelar la orden ${ticket.folio}? Ya no podrá reactivarse.`);
    if (!confirma) return;

    try {
      const res = await apiFetch(`/preventivos/${id}/cancelar`, {
        method: 'PATCH',
        body: JSON.stringify({ motivo: motivo.trim() })
      });
      setMensaje(`Orden ${res.orden.folio} cancelada. Estado del equipo: ${res.activo.estadoOperativo}.`);
      await cargarDetalle();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarReabrir = async () => {
    const confirma = window.confirm('¿Deseas reabrir este ticket para permitir nuevos diagnósticos y ajustes?');
    if (!confirma) return;
    const estadoDestino = ticket.idTecnico ? 'En Proceso' : 'Abierto';
    await cambiarEstado(estadoDestino);
  };

  if (cargando) {
    return (
      <div className="contenedor">
        <div className="panel">Cargando detalle del ticket...</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="contenedor">
        <div className="panel">
          <div className="alerta-error">{error || 'No se pudo cargar el ticket.'}</div>
          <Link to="/tickets" className="btn-secundario">
            Volver a la bandeja
          </Link>
        </div>
      </div>
    );
  }

  const estaResuelto = ticket.estado === 'Resuelto';
  const estaCerrado = ticket.estado === 'Cerrado';
  const estaFinalizado = estaResuelto || estaCerrado;
  const estaCancelado = ticket.estado === 'Cancelado';
  const puedeEscribirBitacora =
    !estaCancelado && (!estaFinalizado || (estaResuelto && usuario.rol === 'Admin'));
  const esPreventivoActivo =
    ticket.tipoTicket === 'Preventivo' && ['Abierto', 'Asignado', 'En Proceso'].includes(ticket.estado);
  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <div className="contenedor">
      <div style={{ marginBottom: '12px' }}>
        <Link to="/tickets" className="btn-secundario btn-chico">
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i> Volver a bandeja
        </Link>
      </div>

      {error && <div className="alerta-error">{error}</div>}
      {mensaje && <div className="alerta-exito">{mensaje}</div>}

      <div className="grid-dos-col">
        <div>
          <div className="panel anim-entrada">
            <div className="panel-cabecera">
              <div>
                <h2>{ticket.folio} — {ticket.titulo}</h2>
                <span className="texto-suave">
                  Tipo: {ticket.tipoTicket} | Categoría: {ticket.idCategoria?.nombre}
                </span>
              </div>
              <button type="button" className="btn-secundario btn-chico" onClick={copiarFolio}>
                <i className={`fa-solid ${copiado ? 'fa-check' : 'fa-copy'}`} aria-hidden="true"></i>{' '}
                {copiado ? 'Folio copiado' : 'Copiar folio'}
              </button>
            </div>

            <p>{ticket.descripcion}</p>

            <div className="acciones-fila" style={{ marginTop: '12px' }}>
              <span className="badge badge-azul">Estado: {ticket.estado}</span>
              <span className="badge badge-amarillo">Prioridad: {ticket.prioridad}</span>
              <span className="badge badge-gris">
                Técnico: {ticket.idTecnico ? `${ticket.idTecnico.nombre} ${ticket.idTecnico.apellidos}` : 'Sin asignar'}
              </span>
            </div>

            {estaResuelto && (
              <div className="alerta-info">
                <i className="fa-solid fa-lock" aria-hidden="true"></i> Este ticket está Resuelto y bloqueado para técnicos y solicitantes. El Administrador puede cerrarlo definitivamente o reabrirlo si faltó algo.
              </div>
            )}

            {estaCancelado && (
              <div className="alerta-info">
                <i className="fa-solid fa-ban" aria-hidden="true"></i> Orden preventiva cancelada por el Administrador. El motivo quedó registrado en la bitácora.
              </div>
            )}

            {estaCerrado && (
              <div className="alerta-info">
                <i className="fa-solid fa-lock" aria-hidden="true"></i> Ticket cerrado definitivamente. Ya no permite cambios ni bitácora a menos que el Administrador lo reabra.
              </div>
            )}

            {['Tecnico', 'Admin'].includes(usuario.rol) && (
              <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
                <strong>Acciones de estado:</strong>
                {usuario.rol === 'Admin' && !ticket.idTecnico && !estaFinalizado && !estaCancelado && (
                  <div className="alerta-info" style={{ marginTop: '8px' }}>
                    Este ticket aún no tiene técnico. Asígnalo desde la Bandeja de Tickets para que pueda atenderse.
                  </div>
                )}
                <div className="acciones-fila" style={{ marginTop: '8px' }}>
                  {/* Solo el técnico asignado avanza el ticket; el Administrador cierra o reabre. */}
                  {usuario.rol === 'Tecnico' && !estaFinalizado && !estaCancelado && (
                    <>
                      <button
                        type="button"
                        className="btn-secundario btn-chico"
                        onClick={() => cambiarEstado('En Proceso')}
                      >
                        <i className="fa-solid fa-gears" aria-hidden="true"></i> Marcar En Proceso
                      </button>
                      <button
                        type="button"
                        className="btn-primario btn-chico"
                        onClick={() => cambiarEstado('Resuelto')}
                      >
                        <i className="fa-solid fa-circle-check" aria-hidden="true"></i> Marcar Resuelto
                      </button>
                    </>
                  )}

                  {usuario.rol === 'Admin' && estaResuelto && (
                    <button
                      type="button"
                      className="btn-peligro btn-chico"
                      onClick={() => cambiarEstado('Cerrado')}
                    >
                      <i className="fa-solid fa-box-archive" aria-hidden="true"></i> Cerrar Ticket
                    </button>
                  )}

                  {usuario.rol === 'Admin' && estaFinalizado && (
                    <button
                      type="button"
                      className="btn-primario btn-chico"
                      onClick={manejarReabrir}
                    >
                      <i className="fa-solid fa-rotate-left" aria-hidden="true"></i> Reabrir ticket
                    </button>
                  )}

                  {/* Proceso 3: solo el Administrador pospone (si no ha iniciado) o cancela una orden preventiva. */}
                  {usuario.rol === 'Admin' && esPreventivoActivo && ticket.estado !== 'En Proceso' && (
                    <button
                      type="button"
                      className="btn-secundario btn-chico"
                      onClick={() => setMostrarPosponer(!mostrarPosponer)}
                    >
                      <i className="fa-solid fa-calendar-plus" aria-hidden="true"></i> Posponer orden
                    </button>
                  )}
                  {usuario.rol === 'Admin' && esPreventivoActivo && (
                    <button type="button" className="btn-peligro btn-chico" onClick={manejarCancelarOrden}>
                      <i className="fa-solid fa-ban" aria-hidden="true"></i> Cancelar orden
                    </button>
                  )}
                </div>

                {mostrarPosponer && usuario.rol === 'Admin' && esPreventivoActivo && (
                  <form onSubmit={manejarPosponer} style={{ marginTop: '12px' }}>
                    <div className="grid-form">
                      <div className="campo">
                        <label htmlFor="p-fecha">Nueva fecha límite</label>
                        <input
                          id="p-fecha"
                          type="date"
                          min={hoy}
                          value={nuevaFechaLimite}
                          onChange={(e) => setNuevaFechaLimite(e.target.value)}
                        />
                      </div>
                      <div className="campo">
                        <label htmlFor="p-motivo">Motivo</label>
                        <input
                          id="p-motivo"
                          value={motivoPosponer}
                          onChange={(e) => setMotivoPosponer(e.target.value)}
                          placeholder="Ej. El equipo está en uso por cierre de mes"
                        />
                      </div>
                    </div>
                    <button type="submit" className="btn-primario btn-chico" style={{ marginTop: '8px' }}>
                      Guardar nueva fecha
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className="panel anim-entrada">
            <h3>
              <i className="fa-solid fa-clipboard-list" aria-hidden="true"></i> Bitácora de seguimiento ({bitacora.length})
            </h3>

            {bitacora.length === 0 ? (
              <p className="texto-suave">Todavía no hay registros en la bitácora de este ticket.</p>
            ) : (
              bitacora.map((b) => (
                <div key={b._id} className="bitacora-item fila-animada">
                  <div className="panel-cabecera" style={{ marginBottom: '6px' }}>
                    <strong>
                      {b.idAutor?.nombre} {b.idAutor?.apellidos} ({b.idAutor?.rol})
                    </strong>
                    <span className={`badge ${b.tipoEntrada === 'Diagnostico' ? 'badge-azul' : 'badge-gris'}`}>
                      {b.tipoEntrada}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0' }}>{b.diagnostico}</p>
                  {b.accionRealizada && (
                    <p className="texto-suave" style={{ margin: '4px 0 0 0' }}>
                      <strong>Acción realizada:</strong> {b.accionRealizada}
                    </p>
                  )}
                </div>
              ))
            )}

            {puedeEscribirBitacora ? (
              <form onSubmit={manejarAgregarBitacora} style={{ marginTop: '16px' }}>
                <h4>
                  {usuario.rol === 'Solicitante'
                    ? 'Agregar comentario'
                    : estaResuelto
                      ? 'Agregar nota administrativa antes de cerrar'
                      : 'Registrar diagnóstico técnico'}
                </h4>
                <div className="campo" style={{ marginBottom: '10px' }}>
                  <label htmlFor="b-diag">
                    {usuario.rol === 'Solicitante' ? 'Comentario' : 'Diagnóstico'}
                  </label>
                  <textarea
                    id="b-diag"
                    rows="3"
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                    placeholder={
                      usuario.rol === 'Solicitante'
                        ? 'Escribe información adicional sobre la falla...'
                        : 'Describe la causa técnica identificada...'
                    }
                  />
                </div>

                {usuario.rol !== 'Solicitante' && (
                  <div className="campo" style={{ marginBottom: '10px' }}>
                    <label htmlFor="b-acc">Acción realizada</label>
                    <input
                      id="b-acc"
                      value={accionRealizada}
                      onChange={(e) => setAccionRealizada(e.target.value)}
                      placeholder="Ej. Reemplazo de cable de red y prueba de enlace"
                    />
                  </div>
                )}

                <button type="submit" className="btn-primario">
                  <i className="fa-solid fa-floppy-disk" aria-hidden="true"></i> Guardar en bitácora
                </button>
              </form>
            ) : (
              <p className="texto-suave" style={{ marginTop: '14px' }}>
                Bitácora bloqueada porque el ticket se encuentra en estado <strong>{ticket.estado}</strong>.
              </p>
            )}
          </div>
        </div>

        {/* //raulhh: ficha rapida del equipo asociado al ticket */}
        <aside className="panel anim-entrada">
          <h3>
            <i className="fa-solid fa-laptop" aria-hidden="true"></i> Ficha del equipo
          </h3>
          {ticket.idActivoTI ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem' }}>
              <div><strong>Código:</strong> {ticket.idActivoTI.codigoInventario}</div>
              <div><strong>Equipo:</strong> {ticket.idActivoTI.nombreEquipo}</div>
              <div><strong>Marca / Tipo:</strong> {ticket.idActivoTI.marca} ({ticket.idActivoTI.tipo})</div>
              <div><strong>Núm. Serie:</strong> {ticket.idActivoTI.numeroSerie}</div>
              <div><strong>Sucursal:</strong> {ticket.idActivoTI.sucursal}</div>
              <div>
                <strong>Estado operativo:</strong>{' '}
                <span className="badge badge-verde">{ticket.idActivoTI.estadoOperativo}</span>
              </div>
              <div>
                <strong>Solicitante:</strong> {ticket.idSolicitante?.nombre} {ticket.idSolicitante?.apellidos}
              </div>
              {ticket.fechaLimite && (
                <div>
                  <strong>Fecha límite:</strong>{' '}
                  {/* La fecha límite se guarda como día calendario (medianoche UTC); se muestra en UTC para no restar un día en México (UTC-6). */}
                  {new Date(ticket.fechaLimite).toLocaleDateString('es-MX', { timeZone: 'UTC' })}
                </div>
              )}
              {ticket.fechaResolucion && (
                <div>
                  <strong>Resuelto el:</strong> {new Date(ticket.fechaResolucion).toLocaleString()}
                </div>
              )}
            </div>
          ) : (
            <p className="texto-suave">Sin equipo asociado.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
