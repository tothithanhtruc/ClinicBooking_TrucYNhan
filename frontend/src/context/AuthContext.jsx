import { useCallback, useEffect, useMemo, useState } from 'react';
import authService, { AUTH_BACKEND_READY } from '../services/authService';
import { AUTH_STORAGE_KEYS } from '../utils/constants';
import AuthContext from './authContextObject';

function readStoredUser() {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => sessionStorage.getItem(AUTH_STORAGE_KEYS.TOKEN) || null,
  );
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(false);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN);
    sessionStorage.removeItem(AUTH_STORAGE_KEYS.USER);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const response = await authService.login(credentials);
      if (response?.accessToken) {
        sessionStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, response.accessToken);
        setToken(response.accessToken);
      }
      if (response?.user) {
        sessionStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(response.user));
        setUser(response.user);
      }
      return response;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const hasRole = useCallback(
    (allowedRoles = []) => {
      if (!allowedRoles || allowedRoles.length === 0) return true;
      if (!user?.role) return false;
      return allowedRoles.includes(user.role);
    },
    [user],
  );

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token && user),
      isAuthBackendReady: AUTH_BACKEND_READY,
      login,
      logout,
      hasRole,
    }),
    [token, user, loading, login, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
