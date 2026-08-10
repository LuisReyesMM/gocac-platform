/* eslint-disable react-refresh/only-export-components */

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { API_BASE, authFetch } from '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/auth/me`);

      if (!response.ok) {
        setUser(null);
        return null;
      }

      const data = await response.json();
      const authenticatedUser = data.user || data.usuario || data;

      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      console.error('No se pudo recuperar la sesión:', error);
      setUser(null);
      return null;
    }
  };

  const logout = async () => {
    try {
      await authFetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
      });
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    } finally {
      setUser(null);

      // Limpiamos información vieja de versiones anteriores.
      localStorage.removeItem('token');
      localStorage.removeItem('usuarioId');
      localStorage.removeItem('nombreUsuario');
      localStorage.removeItem('rolUsuario');
    }
  };

  useEffect(() => {
    const loadSession = async () => {
      await refreshUser();
      setLoading(false);
    };

    loadSession();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      setUser,
      refreshUser,
      logout,
    }),
    [user, loading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }

  return context;
};

export default AuthContext;