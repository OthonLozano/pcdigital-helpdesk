// //naelson
// Vista 1: bandeja de tickets con notifcaciones al asignar o cambiar estado, filtros en vivo e inmutabilidad.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNotificaciones } from '../context/NotificacionesContext';
import { esActivoOperativo, normalizarTexto } from '../utils/ayudantes';
import ResumenTickets from '../components/ResumenTickets';
import BotonCopiarCodigo from '../components/BotonCopiarCodigo';
import PopoverFichaEquipo from '../components/PopoverFichaEquipo';

const STORAGE_FILTROS_KEY = 'pcd_filtros_tickets';

const FILTROS_VACIOS = {
  texto: '',
  estado: '',
  prioridad: '',
  categoria: '',
  tecnicoFiltro: ''
};

export default function TicketsPage() {
  const { usuario } = useAuth();
  const { sincronizarConTickets } = useNotificaciones();

  const [tickets, setTickets] = useState([]);
  const [activos, setActivos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // //naelson
  // Inicializacion perezosa desde localStorage para recordar los filtros del usuario al recargar la pagina.
  const [filtros, setFiltros] = useState(() => {
    try {
      const guardados = localStorage.getItem(STORAGE_FILTROS_KEY);
      return guardados ? { ...FILTROS_VACIOS, ...JSON.parse(guardados) } : FILTROS_VACIOS;
    } catch {
      return FILTROS_VACIOS;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_FILTROS_KEY, JSON.stringify(filtros));
  }, [filtros]);

  const [mostrarForm, setMostrarForm] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [idActivoTI, setIdActivoTI] = useState('');
  const [idCategoria, setIdCategoria] = useState('');

  const [ticketAsignando, setTicketAsignando] = useState(null);
  const [idTecnicoAsignar, setIdTecnicoAsignar] = useState('');
  const [prioridadAsignar, setPrioridadAsignar] = useState('Media');
  const [autorizarSobrecarga, setAutorizarSobrecarga] = useState(false);

  const cargarTickets = async () => {
    try {
      setCargando(true);
      const res = await apiFetch('/tickets');
      const lista = res.tickets || [];
      setTickets(lista);
      sincronizarConTickets(lista);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  // //raulhh
  // Cargamos el catalogo completo al montar; conservamos todos los activos para buscar con .find() sin perder historial.
  useEffect(() => {
    async function cargarInicio() {
      try {
        const [resCat, resAct] = await Promise.all([
          apiFetch('/categorias'),
          apiFetch('/activos')
        ]);
        const listaCat = resCat.categorias || [];
        const listaAct = resAct.activos || [];
        const operativos = listaAct.filter((a) => esActivoOperativo(a));

        setCategorias(listaCat);
        setActivos(listaAct);
        if (listaCat.length > 0) setIdCategoria(listaCat[0]._id);
        if (operativos.length > 0) setIdActivoTI(operativos[0]._id);

        if (usuario.rol === 'Admin') {
          const resTec = await apiFetch('/usuarios?rol=Tecnico');
          const listaTec = resTec.usuarios || [];
          setTecnicos(listaTec);
          if (listaTec.length > 0) setIdTecnicoAsignar(listaTec[0]._id);
        }
      } catch (err) {
        setError(err.message);
      }
      await cargarTickets();
    }
    cargarInicio();
  }, [usuario.rol]);

  // //naelson
  // Filtrado en tiempo real sin mutar el arreglo original de tickets usando .filter() y normalizarTexto().
  const textoNorm = normalizarTexto(filtros.texto);
  const ticketsFiltrados = tickets.filter((t) => {
    const codigo = normalizarTexto(t.idActivoTI?.codigoInventario);
    const equipo = normalizarTexto(t.idActivoTI?.nombreEquipo);
    const serie = normalizarTexto(t.idActivoTI?.numeroSerie);

    const coincideTexto =
      textoNorm === '' ||
      normalizarTexto(t.folio).includes(textoNorm) ||
      normalizarTexto(t.titulo).includes(textoNorm) ||
      normalizarTexto(t.descripcion).includes(textoNorm) ||
      codigo.includes(textoNorm) ||
      equipo.includes(textoNorm) ||
      serie.includes(textoNorm);

    const coincideEstado = !filtros.estado || t.estado === filtros.estado;
    const coincidePrioridad = !filtros.prioridad || t.prioridad === filtros.prioridad;
    const coincideCategoria = !filtros.categoria || t.idCategoria?._id === filtros.categoria;

    const coincideTecnico =
      !filtros.tecnicoFiltro ||
      (filtros.tecnicoFiltro === 'sin_asignar'
        ? !t.idTecnico
        : t.idTecnico?._id === filtros.tecnicoFiltro);

    return (
      coincideTexto &&
      coincideEstado &&
      coincidePrioridad &&
      coincideCategoria &&
      coincideTecnico
    );
  });

  const activosDisponibles = activos.filter((a) => esActivoOperativo(a));

  const actualizarFiltro = (campo, valor) => {
    setFiltros((prev) => ({ ...prev, [campo]: valor }));
  };

  const limpiarFiltros = () => {
    setFiltros(FILTROS_VACIOS);
  };

  const manejarCrearTicket = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    if (!titulo.trim() || !descripcion.trim() || !idActivoTI || !idCategoria) {
      setError('Completa titulo, descripcion, equipo y categoria para levantar el ticket.');
      return;
    }

    try {
      const res = await apiFetch('/tickets', {
        method: 'POST',
        body: JSON.stringify({ titulo, descripcion, idActivoTI, idCategoria })
      });
      setTickets((prev) => {
        const actualizada = [res.ticket, ...prev];
        sincronizarConTickets(actualizada);
        return actualizada;
      });
      setMensaje(`Ticket ${res.ticket.folio} creado en estado Abierto (sin técnico asignado).`);
      setTitulo('');
      setDescripcion('');
      setMostrarForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // //naelson
  // Flujo de asignacion desde bandeja; actualiza el arreglo con .map() sin mutar el objeto previo.
  const abrirAsignacion = (ticket) => {
    setTicketAsignando(ticket);
    setPrioridadAsignar(ticket.prioridad);
    setIdTecnicoAsignar(ticket.idTecnico?._id || (tecnicos[0]?._id || ''));
    setAutorizarSobrecarga(false);
    setError('');
    setMensaje('');
  };

  const manejarAsignar = async (e) => {
    e.preventDefault();
    if (!ticketAsignando || !idTecnicoAsignar) return;
    setError('');
    setMensaje('');

    try {
      const res = await apiFetch(`/tickets/${ticketAsignando._id}/asignar`, {
        method: 'PATCH',
        body: JSON.stringify({
          idTecnico: idTecnicoAsignar,
          prioridad: prioridadAsignar,
          autorizarSobrecarga
        })
      });
      setTickets((prev) => {
        const actualizada = prev.map((item) =>
          item._id === res.ticket._id ? { ...item, ...res.ticket } : item
        );
        sincronizarConTickets(actualizada);
        return actualizada;
      });
      setMensaje(`Ticket ${res.ticket.folio} asignado correctamente.`);
      setTicketAsignando(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const clasePrioridad = (p) => {
    if (p === 'Critica') return 'badge badge-rojo';
    if (p === 'Alta') return 'badge badge-amarillo';
    if (p === 'Media') return 'badge badge-azul';
    return 'badge badge-gris';
  };

  const claseEstado = (est) => {
    if (est === 'Resuelto' || est === 'Cerrado') return 'badge badge-verde';
    if (est === 'Cancelado') return 'badge badge-rojo';
    if (est === 'En Proceso') return 'badge badge-amarillo';
    if (est === 'Asignado') return 'badge badge-azul';
    return 'badge badge-gris';
  };

  return (
    <div className="contenedor">
      <div className="panel anim-entrada">
        <div className="panel-cabecera">
          <div>
            <h2>Bandeja de Tickets</h2>
            <span className="texto-suave">Consulta y filtra en tiempo real incidencias y mantenimientos.</span>
          </div>

          {['Solicitante', 'Admin'].includes(usuario.rol) && (
            <button
              type="button"
              className="btn-primario"
              onClick={() => {
                setMostrarForm(!mostrarForm);
                setError('');
              }}
            >
              <i className={`fa-solid ${mostrarForm ? 'fa-xmark' : 'fa-plus'}`} aria-hidden="true"></i>{' '}
              {mostrarForm ? 'Cerrar formulario' : 'Nuevo ticket'}
            </button>
          )}
        </div>

        <ResumenTickets tickets={tickets} totalFiltrados={ticketsFiltrados.length} />

        {error && <div className="alerta-error">{error}</div>}
        {mensaje && <div className="alerta-exito">{mensaje}</div>}

        {mostrarForm && (
          <form onSubmit={manejarCrearTicket} className="panel anim-entrada" style={{ background: '#f9fafb' }}>
            <h3>Levantar Nuevo Ticket</h3>
            <div className="grid-form">
              <div className="campo">
                <label htmlFor="t-equipo">Equipo afectado</label>
                <select id="t-equipo" value={idActivoTI} onChange={(e) => setIdActivoTI(e.target.value)}>
                  {activosDisponibles.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.codigoInventario} - {a.nombreEquipo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="campo">
                <label htmlFor="t-cat">Categoría</label>
                <select id="t-cat" value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)}>
                  {categorias.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.nombre} (Prioridad base: {c.prioridadBase})
                    </option>
                  ))}
                </select>
              </div>

              <div className="campo">
                <label htmlFor="t-titulo">Título / Asunto</label>
                <input
                  id="t-titulo"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ej. Sin acceso a internet"
                />
              </div>
            </div>

            <div className="campo" style={{ marginTop: '10px' }}>
              <label htmlFor="t-desc">Descripción de la falla</label>
              <textarea
                id="t-desc"
                rows="3"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Explica qué sucede en el equipo..."
              />
            </div>

            <div style={{ marginTop: '12px' }}>
              <button type="submit" className="btn-primario">
                <i className="fa-solid fa-paper-plane" aria-hidden="true"></i> Registrar ticket
              </button>
            </div>
          </form>
        )}

        {ticketAsignando && usuario.rol === 'Admin' && (
          <form onSubmit={manejarAsignar} className="panel anim-entrada" style={{ background: '#eff6ff' }}>
            <h3>Asignar técnico a {ticketAsignando.folio}</h3>
            <div className="grid-form">
              <div className="campo">
                <label htmlFor="a-tec">Técnico</label>
                <select
                  id="a-tec"
                  value={idTecnicoAsignar}
                  onChange={(e) => setIdTecnicoAsignar(e.target.value)}
                >
                  {tecnicos.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.nombre} {t.apellidos}
                    </option>
                  ))}
                </select>
              </div>

              <div className="campo">
                <label htmlFor="a-prio">Prioridad</label>
                <select
                  id="a-prio"
                  value={prioridadAsignar}
                  onChange={(e) => setPrioridadAsignar(e.target.value)}
                >
                  <option value="Baja">Baja</option>
                  <option value="Media">Media</option>
                  <option value="Alta">Alta</option>
                  <option value="Critica">Critica</option>
                </select>
              </div>

              <div className="campo">
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="checkbox"
                    checked={autorizarSobrecarga}
                    onChange={(e) => setAutorizarSobrecarga(e.target.checked)}
                  />
                  Autorizar sobrecarga (&gt;= 3 Alta/Crítica)
                </label>
              </div>
            </div>

            <div className="acciones-fila" style={{ marginTop: '12px' }}>
              <button type="submit" className="btn-primario btn-chico">
                <i className="fa-solid fa-user-check" aria-hidden="true"></i> Guardar asignación
              </button>
              <button
                type="button"
                className="btn-secundario btn-chico"
                onClick={() => setTicketAsignando(null)}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            cargarTickets();
          }}
          className="grid-filtros"
          style={{ marginBottom: '16px' }}
        >
          <div className="campo">
            <label htmlFor="f-texto">
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Buscar (tiempo real)
            </label>
            <input
              id="f-texto"
              value={filtros.texto}
              onChange={(e) => actualizarFiltro('texto', e.target.value)}
              placeholder="Folio, asunto, lap, PCD-PC-014..."
            />
          </div>

          <div className="campo">
            <label htmlFor="f-estado">Estado</label>
            <select
              id="f-estado"
              value={filtros.estado}
              onChange={(e) => actualizarFiltro('estado', e.target.value)}
            >
              <option value="">Todos</option>
              <option value="Abierto">Abierto</option>
              <option value="Asignado">Asignado</option>
              <option value="En Proceso">En Proceso</option>
              <option value="Resuelto">Resuelto</option>
              <option value="Cerrado">Cerrado</option>
              <option value="Cancelado">Cancelado</option>
            </select>
          </div>

          <div className="campo">
            <label htmlFor="f-prio">Prioridad</label>
            <select
              id="f-prio"
              value={filtros.prioridad}
              onChange={(e) => actualizarFiltro('prioridad', e.target.value)}
            >
              <option value="">Todas</option>
              <option value="Baja">Baja</option>
              <option value="Media">Media</option>
              <option value="Alta">Alta</option>
              <option value="Critica">Critica</option>
            </select>
          </div>

          <div className="campo">
            <label htmlFor="f-cat">Categoría</label>
            <select
              id="f-cat"
              value={filtros.categoria}
              onChange={(e) => actualizarFiltro('categoria', e.target.value)}
            >
              <option value="">Todas</option>
              {categorias.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {usuario.rol === 'Admin' && (
            <div className="campo">
              <label htmlFor="f-tec">Técnico</label>
              <select
                id="f-tec"
                value={filtros.tecnicoFiltro}
                onChange={(e) => actualizarFiltro('tecnicoFiltro', e.target.value)}
              >
                <option value="">Todos</option>
                <option value="sin_asignar">Sin asignar</option>
                {tecnicos.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.nombre} {t.apellidos}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="acciones-fila">
            <button type="submit" className="btn-primario btn-chico">
              <i className="fa-solid fa-rotate" aria-hidden="true"></i> Sincronizar
            </button>
            <button type="button" className="btn-secundario btn-chico" onClick={limpiarFiltros}>
              Limpiar
            </button>
          </div>
        </form>

        {cargando ? (
          <p className="texto-suave">Cargando tickets...</p>
        ) : ticketsFiltrados.length === 0 ? (
          <p className="texto-suave">No se encontraron tickets con los filtros seleccionados.</p>
        ) : (
          <div className="tabla-wrap">
            <table>
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Asunto</th>
                  <th>Equipo</th>
                  <th>Tipo / Categoría</th>
                  <th>Prioridad</th>
                  <th>Estado</th>
                  <th>Técnico</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ticketsFiltrados.map((t) => {
                  const equipoCompleto =
                    activos.find((a) => a._id === t.idActivoTI?._id) || t.idActivoTI;

                  return (
                    <tr key={t._id} className="fila-animada">
                      <td>
                        <BotonCopiarCodigo etiqueta="FOLIO" valor={t.folio} />
                      </td>
                      <td>{t.titulo}</td>
                      <td>
                        <BotonCopiarCodigo etiqueta="COD" valor={t.idActivoTI?.codigoInventario} />
                        <div className="texto-suave">{t.idActivoTI?.nombreEquipo}</div>
                        <PopoverFichaEquipo equipo={equipoCompleto} />
                      </td>
                      <td>
                        {t.tipoTicket}
                        <div className="texto-suave">{t.idCategoria?.nombre}</div>
                      </td>
                      <td>
                        <span className={clasePrioridad(t.prioridad)}>{t.prioridad}</span>
                      </td>
                      <td>
                        <span className={claseEstado(t.estado)}>{t.estado}</span>
                      </td>
                      <td>
                        {t.idTecnico ? `${t.idTecnico.nombre} ${t.idTecnico.apellidos}` : 'Sin asignar'}
                      </td>
                      <td>
                        <div className="acciones-fila">
                          <Link to={`/tickets/${t._id}`} className="btn-secundario btn-chico">
                            <i className="fa-solid fa-eye" aria-hidden="true"></i> Ver detalle
                          </Link>
                          {usuario.rol === 'Admin' && !['Resuelto', 'Cerrado', 'Cancelado'].includes(t.estado) && (
                            <button
                              type="button"
                              className="btn-primario btn-chico"
                              onClick={() => abrirAsignacion(t)}
                            >
                              <i className="fa-solid fa-user-plus" aria-hidden="true"></i> Asignar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
