// //naelson
// Enrutamiento principal de la SPA con sesion, notifcaciones y rutas protejidas.
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificacionesProvider } from './context/NotificacionesContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import TicketsPage from './pages/TicketsPage';
import TicketDetallePage from './pages/TicketDetallePage';
import InventarioPage from './pages/InventarioPage';

function RutaPrivada({ children }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificacionesProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/tickets"
              element={
                <RutaPrivada>
                  <TicketsPage />
                </RutaPrivada>
              }
            />
            <Route
              path="/tickets/:id"
              element={
                <RutaPrivada>
                  <TicketDetallePage />
                </RutaPrivada>
              }
            />
            <Route
              path="/inventario"
              element={
                <RutaPrivada>
                  <InventarioPage />
                </RutaPrivada>
              }
            />
            <Route path="*" element={<Navigate to="/tickets" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificacionesProvider>
    </AuthProvider>
  );
}
