// othon
// Contexto global de autenticación para conservar el token JWT y los datos del usuario en la SPA.
import { createContext, useContext, useState } from 'react';
import { apiFetch } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const guardado = localStorage.getItem('pcd_usuario');
    return guardado ? JSON.parse(guardado) : null;
  });

  const guardarSesion = (token, datosUsuario) => {
    localStorage.setItem('pcd_token', token);
    localStorage.setItem('pcd_usuario', JSON.stringify(datosUsuario));
    setUsuario(datosUsuario);
  };

  const iniciarSesion = async (correo, password) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password })
    });
    guardarSesion(res.token, res.usuario);
    return res.usuario;
  };

  const registrar = async (datos) => {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(datos)
    });
    guardarSesion(res.token, res.usuario);
    return res.usuario;
  };

  const cerrarSesion = () => {
    localStorage.removeItem('pcd_token');
    localStorage.removeItem('pcd_usuario');
    setUsuario(null);
  };

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, registrar, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
