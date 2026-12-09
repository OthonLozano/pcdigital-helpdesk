// //raulhh
// Vista 3: inventario con filtrado en tiempo real, iconos clave, animaciones y acciones de preventivo/baja.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function InventarioPage() {
  const { usuario } = useAuth();
  const [activos, setActivos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [texto, setTexto] = useState('');
  const [estadoOperativo, setEstadoOperativo] = useState('');
  const [filtroMant, setFiltroMant] = useState('');
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);

  const [detalleActivo, setDetalleActivo] = useState(null);

  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevoEquipo, setNuevoEquipo] = useState({
    codigoInventario: '',
    nombreEquipo: '',
    tipo: 'Desktop',
    marca: '',
    numeroSerie: '',
    sucursal: 'Veracruz',
    periodicidadMant: 180,
    idUsuarioResguardo: ''
  });

  const [activoPreventivo, setActivoPreventivo] = useState(null);
  const [prevDescripcion, setPrevDescripcion] = useState('');
  const [prevTecnico, setPrevTecnico] = useState('');
  const [prevFechaLimite, setPrevFechaLimite] = useState('');
  const [iniciarInmediato, setIniciarInmediato] = useState(false);

  const cargarActivos = async () => {
    try {
      setCargando(true);
      const res = await apiFetch('/activos');
      setActivos(res.activos || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    async function iniciar() {
      await cargarActivos();
      if (usuario.rol === 'Admin') {
        try {
          const resUsu = await apiFetch('/usuarios');
          const lista = resUsu.usuarios || [];
          setUsuarios(lista);
          const soloTec = lista.filter((u) => u.rol === 'Tecnico');
          setTecnicos(soloTec);
          if (lista.length > 0) {
            setNuevoEquipo((prev) => ({ ...prev, idUsuarioResguardo: lista[0]._id }));
          }
          if (soloTec.length > 0) setPrevTecnico(soloTec[0]._id);
        } catch (err) {
          setError(err.message);
        }
      }
    }
    iniciar();
  }, [usuario.rol]);

  // //raulhh
  // Filtrado reactivo en memoria usando .filter() e .includes() sin perder el catalogo original.
  const terminoNormalizado = texto.trim().toLowerCase();
  const activosFiltrados = activos.filter((a) => {
    const coincideEstado =
      (!estadoOperativo || a.estadoOperativo === estadoOperativo) && (!filtroMant || a.mantVencido);
    if (!terminoNormalizado) return coincideEstado;

    const coincideTexto =
      a.codigoInventario.toLowerCase().includes(terminoNormalizado) ||
      a.nombreEquipo.toLowerCase().includes(terminoNormalizado) ||
      a.numeroSerie.toLowerCase().includes(terminoNormalizado) ||
      a.marca.toLowerCase().includes(terminoNormalizado) ||
      a.tipo.toLowerCase().includes(terminoNormalizado) ||
      (a.sucursal || '').toLowerCase().includes(terminoNormalizado);

    return coincideEstado && coincideTexto;
  });

  const sugerencias = terminoNormalizado ? activosFiltrados.slice(0, 5) : [];

  const seleccionarSugerencia = (equipo) => {
    setTexto(equipo.codigoInventario);
    setMostrarSugerencias(false);
  };

  const verHistorial = async (idActivo) => {
    setError('');
    try {
      const res = await apiFetch(`/activos/${idActivo}`);
      setDetalleActivo(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarCrearEquipo = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!nuevoEquipo.codigoInventario.trim() || !nuevoEquipo.nombreEquipo.trim() || !nuevoEquipo.numeroSerie.trim()) {
      setError('Código de inventario, nombre del equipo y número de serie son obligatorios.');
      return;
    }

    try {
      const res = await apiFetch('/activos', {
        method: 'POST',
        body: JSON.stringify(nuevoEquipo)
      });
      setMensaje(`Equipo ${res.activo.codigoInventario} registrado en inventario.`);
      setMostrarNuevo(false);
      setNuevoEquipo((prev) => ({
        ...prev,
        codigoInventario: '',
        nombreEquipo: '',
        marca: '',
        numeroSerie: ''
      }));
      await cargarActivos();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarProgramarPreventivo = async (e) => {
    e.preventDefault();
    if (!activoPreventivo) return;
    setError('');
    setMensaje('');

    if (!prevDescripcion.trim() || !prevFechaLimite) {
      setError('Indica las tareas del mantenimiento y la fecha límite.');
      return;
    }

    try {
      const res = await apiFetch(`/activos/${activoPreventivo._id}/preventivo`, {
        method: 'POST',
        body: JSON.stringify({
          descripcion: prevDescripcion,
          idTecnico: prevTecnico || null,
          fechaLimite: prevFechaLimite,
          iniciarInmediato
        })
      });
      setMensaje(
        `Orden preventiva ${res.orden.folio} creada (${res.orden.estado}). Estado del equipo: ${res.activo.estadoOperativo}.`
      );
      setActivoPreventivo(null);
      setPrevDescripcion('');
      setIniciarInmediato(false);
      await cargarActivos();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarDarDeBaja = async (equipo) => {
    setError('');
    setMensaje('');

    const motivo = window.prompt(
      `Escribe el motivo de baja lógica para el equipo ${equipo.codigoInventario} (${equipo.nombreEquipo}):`
    );
    if (motivo === null) return;
    if (!motivo.trim()) {
      setError('Debes indicar un motivo de retiro para completar la baja lógica.');
      return;
    }

    const confirma = window.confirm(
      `¿Confirmas dar de baja el equipo ${equipo.codigoInventario}? Se conservará su historial.`
    );
    if (!confirma) return;

    try {
      await apiFetch(`/activos/${equipo._id}/baja`, {
        method: 'PATCH',
        body: JSON.stringify({ motivoBaja: motivo.trim() })
      });
      setMensaje(`Equipo ${equipo.codigoInventario} cambiado a estado Baja.`);
      await cargarActivos();
    } catch (err) {
      setError(err.message);
    }
  };

  // Eliminación física con DELETE: el servidor la impide (409) si el equipo ya tiene historial.
  const manejarEliminar = async (equipo) => {
    setError('');
    setMensaje('');

    const confirma = window.confirm(
      `¿Eliminar definitivamente el equipo ${equipo.codigoInventario}? Solo es posible si nunca tuvo tickets ni mantenimientos.`
    );
    if (!confirma) return;

    try {
      const res = await apiFetch(`/activos/${equipo._id}`, { method: 'DELETE' });
      setMensaje(res.mensaje);
      if (detalleActivo?.activo?._id === equipo._id) setDetalleActivo(null);
      await cargarActivos();
    } catch (err) {
      setError(err.message);
    }
  };

  // El servidor calcula la próxima fecha preventiva (último mantenimiento + periodicidad) y si está vencida.
  const totalVencidos = activos.filter((a) => a.mantVencido).length;
  const formatearFecha = (fecha) => new Date(fecha).toLocaleDateString('es-MX', { timeZone: 'UTC' });

  const claseEstadoEquipo = (est) => {
    if (est === 'Operativo') return 'badge badge-verde';
    if (est === 'En Mantenimiento') return 'badge badge-amarillo';
    return 'badge badge-rojo';
  };

  return (
    <div className="contenedor">
      <div className="panel anim-entrada">
        <div className="panel-cabecera">
          <div>
            <h2>Inventario de Activos TI</h2>
            <span className="texto-suave">
              Mostrando {activosFiltrados.length} de {activos.length} equipos registrados.
            </span>
            {totalVencidos > 0 && usuario.rol !== 'Solicitante' && (
              <div className="alerta-info" style={{ marginTop: '8px' }}>
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>{' '}
                {totalVencidos} equipo(s) con mantenimiento preventivo vencido.{' '}
                <button
                  type="button"
                  className="btn-secundario btn-chico"
                  onClick={() => setFiltroMant('vencido')}
                >
                  Ver vencidos
                </button>
              </div>
            )}
          </div>

          {usuario.rol === 'Admin' && (
            <button
              type="button"
              className="btn-primario"
              onClick={() => {
                setMostrarNuevo(!mostrarNuevo);
                setError('');
              }}
            >
              <i className={`fa-solid ${mostrarNuevo ? 'fa-xmark' : 'fa-plus'}`} aria-hidden="true"></i>{' '}
              {mostrarNuevo ? 'Cerrar alta' : 'Nuevo equipo'}
            </button>
          )}
        </div>

        {error && <div className="alerta-error">{error}</div>}
        {mensaje && <div className="alerta-exito">{mensaje}</div>}

        {mostrarNuevo && usuario.rol === 'Admin' && (
          <form onSubmit={manejarCrearEquipo} className="panel anim-entrada" style={{ background: '#f9fafb' }}>
            <h3>Registrar Equipo en Inventario</h3>
            <div className="grid-form">
              <div className="campo">
                <label>Código de inventario</label>
                <input
                  value={nuevoEquipo.codigoInventario}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, codigoInventario: e.target.value })}
                  placeholder="Ej. PCD-LAP-101"
                />
              </div>
              <div className="campo">
                <label>Nombre / Modelo</label>
                <input
                  value={nuevoEquipo.nombreEquipo}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, nombreEquipo: e.target.value })}
                  placeholder="Ej. ThinkPad E14"
                />
              </div>
              <div className="campo">
                <label>Tipo</label>
                <select
                  value={nuevoEquipo.tipo}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, tipo: e.target.value })}
                >
                  <option value="Desktop">Desktop</option>
                  <option value="Laptop">Laptop</option>
                  <option value="Servidor">Servidor</option>
                  <option value="Impresora">Impresora</option>
                </select>
              </div>
              <div className="campo">
                <label>Marca</label>
                <input
                  value={nuevoEquipo.marca}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, marca: e.target.value })}
                  placeholder="Ej. Lenovo"
                />
              </div>
              <div className="campo">
                <label>Número de serie</label>
                <input
                  value={nuevoEquipo.numeroSerie}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, numeroSerie: e.target.value })}
                  placeholder="Ej. SN-882311"
                />
              </div>
              <div className="campo">
                <label>Sucursal</label>
                <select
                  value={nuevoEquipo.sucursal}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, sucursal: e.target.value })}
                >
                  <option value="Veracruz">Veracruz</option>
                  <option value="Xalapa">Xalapa</option>
                  <option value="Cordoba">Cordoba</option>
                  <option value="Puebla">Puebla</option>
                  <option value="En Linea">En Linea</option>
                </select>
              </div>
              <div className="campo">
                <label>Usuario en resguardo</label>
                <select
                  value={nuevoEquipo.idUsuarioResguardo}
                  onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, idUsuarioResguardo: e.target.value })}
                >
                  {usuarios.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.nombre} {u.apellidos} ({u.departamento})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <button type="submit" className="btn-primario">
                <i className="fa-solid fa-floppy-disk" aria-hidden="true"></i> Guardar equipo
              </button>
            </div>
          </form>
        )}

        {activoPreventivo && usuario.rol === 'Admin' && (
          <form onSubmit={manejarProgramarPreventivo} className="panel anim-entrada" style={{ background: '#eff6ff' }}>
            <h3>Programar mantenimiento preventivo: {activoPreventivo.codigoInventario}</h3>
            <p className="texto-suave">
              Si queda programado a futuro, el equipo sigue Operativo hasta que el técnico inicie la orden.
            </p>
            <div className="grid-form">
              <div className="campo">
                <label>Técnico asignado</label>
                <select value={prevTecnico} onChange={(e) => setPrevTecnico(e.target.value)}>
                  <option value="">Sin asignar por ahora</option>
                  {tecnicos.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.nombre} {t.apellidos}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label>Fecha límite</label>
                <input
                  type="date"
                  value={prevFechaLimite}
                  onChange={(e) => setPrevFechaLimite(e.target.value)}
                />
              </div>
              <div className="campo">
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={iniciarInmediato}
                    onChange={(e) => setIniciarInmediato(e.target.checked)}
                  />
                  Iniciar mantenimiento de inmediato (cambia a En Mantenimiento)
                </label>
              </div>
            </div>

            <div className="campo" style={{ marginTop: '10px' }}>
              <label>Tareas de mantenimiento</label>
              <textarea
                rows="2"
                value={prevDescripcion}
                onChange={(e) => setPrevDescripcion(e.target.value)}
                placeholder="Ej. Limpieza física, cambio de pasta térmica y respaldo de disco"
              />
            </div>

            <div className="acciones-fila" style={{ marginTop: '12px' }}>
              <button type="submit" className="btn-primario btn-chico">
                <i className="fa-solid fa-calendar-check" aria-hidden="true"></i> Crear orden preventiva
              </button>
              <button
                type="button"
                className="btn-secundario btn-chico"
                onClick={() => setActivoPreventivo(null)}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMostrarSugerencias(false);
            cargarActivos();
          }}
          className="grid-filtros"
          style={{ marginBottom: '14px' }}
        >
          <div className="campo buscador-wrap">
            <label htmlFor="inv-buscar">
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Buscar equipo (tiempo real)
            </label>
            <input
              id="inv-buscar"
              autoComplete="off"
              value={texto}
              onFocus={() => setMostrarSugerencias(true)}
              onBlur={() => setTimeout(() => setMostrarSugerencias(false), 150)}
              onChange={(e) => {
                setTexto(e.target.value);
                setMostrarSugerencias(true);
              }}
              placeholder="Ej. lap, t14, PCD-PC-014, serie..."
            />

            {mostrarSugerencias && sugerencias.length > 0 && (
              <div className="sugerencias-lista" role="listbox" aria-label="Sugerencias de equipos">
                {sugerencias.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    className="sugerencia-item"
                    onMouseDown={() => seleccionarSugerencia(s)}
                  >
                    <span>
                      <strong>{s.codigoInventario}</strong> — {s.nombreEquipo}
                    </span>
                    <span className="texto-suave">{s.numeroSerie}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="campo">
            <label htmlFor="inv-est">Estado operativo</label>
            <select
              id="inv-est"
              value={estadoOperativo}
              onChange={(e) => setEstadoOperativo(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="Operativo">Operativo</option>
              <option value="En Mantenimiento">En Mantenimiento</option>
              <option value="Baja">Baja</option>
            </select>
          </div>

          <div className="campo">
            <label htmlFor="inv-mant">Mantenimiento</label>
            <select id="inv-mant" value={filtroMant} onChange={(e) => setFiltroMant(e.target.value)}>
              <option value="">Todos</option>
              <option value="vencido">Vencido</option>
            </select>
          </div>

          <div className="acciones-fila">
            <button type="submit" className="btn-primario btn-chico">
              <i className="fa-solid fa-rotate" aria-hidden="true"></i> Buscar
            </button>
            <button
              type="button"
              className="btn-secundario btn-chico"
              onClick={() => {
                setTexto('');
                setEstadoOperativo('');
                setFiltroMant('');
                setMostrarSugerencias(false);
              }}
            >
              Limpiar
            </button>
          </div>
        </form>

        {cargando ? (
          <p className="texto-suave">Cargando inventario...</p>
        ) : activosFiltrados.length === 0 ? (
          <p className="texto-suave">No hay equipos que coincidan con tu búsqueda.</p>
        ) : (
          <div className="tabla-wrap">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Equipo</th>
                  <th>Núm. Serie</th>
                  <th>Sucursal</th>
                  <th>Resguardo</th>
                  <th>Estado</th>
                  <th>Próximo mant.</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {activosFiltrados.map((a) => (
                  <tr key={a._id} className="fila-animada">
                    <td><strong>{a.codigoInventario}</strong></td>
                    <td>
                      {a.nombreEquipo}
                      <div className="texto-suave">{a.marca} - {a.tipo}</div>
                    </td>
                    <td>{a.numeroSerie}</td>
                    <td>{a.sucursal}</td>
                    <td>
                      {a.idUsuarioResguardo
                        ? `${a.idUsuarioResguardo.nombre} ${a.idUsuarioResguardo.apellidos}`
                        : '-'}
                    </td>
                    <td>
                      <span className={claseEstadoEquipo(a.estadoOperativo)}>{a.estadoOperativo}</span>
                    </td>
                    <td>
                      {a.estadoOperativo === 'Baja' ? (
                        <span className="texto-suave">No aplica</span>
                      ) : a.proximoMant ? (
                        <>
                          {formatearFecha(a.proximoMant)}
                          <div>
                            {a.mantVencido ? (
                              <span className="badge badge-rojo">Vencido hace {Math.abs(a.diasParaMant)} día(s)</span>
                            ) : a.diasParaMant <= 15 ? (
                              <span className="badge badge-amarillo">En {a.diasParaMant} día(s)</span>
                            ) : (
                              <span className="texto-suave">En {a.diasParaMant} días</span>
                            )}
                          </div>
                        </>
                      ) : (
                        <span className="texto-suave">Sin registro</span>
                      )}
                      {a.ordenPreventivaActiva && (
                        <div>
                          <Link to={`/tickets/${a.ordenPreventivaActiva._id}`} style={{ color: '#2563eb', fontWeight: 600 }}>
                            {a.ordenPreventivaActiva.folio}
                          </Link>{' '}
                          <span className="texto-suave">({a.ordenPreventivaActiva.estado})</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="acciones-fila">
                        <button
                          type="button"
                          className="btn-secundario btn-chico"
                          onClick={() => verHistorial(a._id)}
                        >
                          <i className="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Historial
                        </button>
                        {usuario.rol === 'Admin' && a.estadoOperativo !== 'Baja' && (
                          <>
                            <button
                              type="button"
                              className="btn-primario btn-chico"
                              onClick={() => {
                                setActivoPreventivo(a);
                                setError('');
                              }}
                            >
                              <i className="fa-solid fa-wrench" aria-hidden="true"></i> Preventivo
                            </button>
                            <button
                              type="button"
                              className="btn-peligro btn-chico"
                              onClick={() => manejarDarDeBaja(a)}
                            >
                              <i className="fa-solid fa-ban" aria-hidden="true"></i> Dar de baja
                            </button>
                          </>
                        )}
                        {usuario.rol === 'Admin' && (
                          <button
                            type="button"
                            className="btn-secundario btn-chico"
                            onClick={() => manejarEliminar(a)}
                          >
                            <i className="fa-solid fa-trash" aria-hidden="true"></i> Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detalleActivo && (
        <div className="panel anim-entrada">
          <div className="panel-cabecera">
            <h3>
              Historial clínico: {detalleActivo.activo.codigoInventario} ({detalleActivo.activo.nombreEquipo})
            </h3>
            <button
              type="button"
              className="btn-secundario btn-chico"
              onClick={() => setDetalleActivo(null)}
            >
              Cerrar historial
            </button>
          </div>
          {detalleActivo.activo.proximoMant && detalleActivo.activo.estadoOperativo !== 'Baja' && (
            <p className="texto-suave">
              Último mantenimiento:{' '}
              {detalleActivo.activo.fechaUltimoMant ? formatearFecha(detalleActivo.activo.fechaUltimoMant) : 'sin registro'}
              {' '}| Periodicidad: {detalleActivo.activo.periodicidadMant} días | Próximo:{' '}
              <strong>{formatearFecha(detalleActivo.activo.proximoMant)}</strong>
              {detalleActivo.activo.mantVencido && ' (vencido)'}
            </p>
          )}
          {detalleActivo.activo.motivoBaja && (
            <p className="alerta-error">Motivo de baja: {detalleActivo.activo.motivoBaja}</p>
          )}
          {detalleActivo.historialTickets.length === 0 ? (
            <p className="texto-suave">Este equipo aún no tiene tickets ni mantenimientos registrados.</p>
          ) : (
            <ul>
              {detalleActivo.historialTickets.map((t) => (
                <li key={t._id} style={{ marginBottom: '6px' }}>
                  <Link to={`/tickets/${t._id}`} style={{ color: '#2563eb', fontWeight: 600 }}>
                    {t.folio}
                  </Link>{' '}
                  — {t.titulo} ({t.tipoTicket} | {t.estado})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
