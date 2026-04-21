import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(() => {
    try { return JSON.parse(localStorage.getItem('sy_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // Verify token on mount — rehydrates user from server
  useEffect(() => {
    const token = localStorage.getItem('sy_token');
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('sy_user', JSON.stringify(res.user));
      })
      .catch(() => {
        localStorage.removeItem('sy_token');
        localStorage.removeItem('sy_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('sy_token', res.token);
    localStorage.setItem('sy_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  }, []);

  // Accept full form data so language + goals are sent
  const register = useCallback(async ({ name, email, password, language, goals }) => {
    const res = await authApi.register({ name, email, password, language, goals });
    localStorage.setItem('sy_token', res.token);
    localStorage.setItem('sy_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('sy_token');
    localStorage.removeItem('sy_user');
    setUser(null);
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('sy_user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
