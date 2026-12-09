// //naelson
// Barra superior de navegacion con el logo oficial de PcDigital, accesos y centro de notifcaciones.
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LOGO_PCDIGITAL } from '../context/NotificacionesContext';
import CentroNotificaciones from './CentroNotificaciones';

export default function Navbar() {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  if (!usuario) return null;

  const manejarSalir = () => {
    cerrarSesion();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-marca">
        <img src={LOGO_PCDIGITAL} alt="Logo PcDigital" className="logo-pcdigital" />
        <span className="marca-etiqueta">HelpDesk</span>
      </div>

      <nav className="navbar-links">
        <NavLink
          to="/tickets"
          className={({ isActive }) => `nav-link ${isActive ? 'activo' : ''}`}
        >
          <i className="fa-solid fa-ticket" aria-hidden="true"></i> Bandeja de Tickets
        </NavLink>
        <NavLink
          to="/inventario"
          className={({ isActive }) => `nav-link ${isActive ? 'activo' : ''}`}
        >
          <i className="fa-solid fa-server" aria-hidden="true"></i> Inventario y Preventivos
        </NavLink>
      </nav>

      <div className="navbar-usuario">
        <CentroNotificaciones />
        <span>
          {usuario.nombre} {usuario.apellidos}
        </span>
        <span className="badge badge-azul">{usuario.rol}</span>
        <button type="button" className="btn-secundario btn-chico" onClick={manejarSalir}>
          <i className="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Salir
        </button>
      </div>
    </header>
  );
}
