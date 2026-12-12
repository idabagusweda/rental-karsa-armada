import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import client from '../api/client';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await client.get('/api/auth/me');
      setUser(response.data.user || response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      setUser(null);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Sinkron dengan interceptor 401: saat token expired/ditolak,
  // bersihkan state user agar UI (AdminProtectedRoute, Navbar)
  // tidak lagi menganggap pengguna masih login.
  useEffect(() => {
    const handleAuthExpired = () => setUser(null);
    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  const login = async (credentials) => {
    const response = await client.post('/api/auth/login', credentials);
    const { token, user: userData } = response.data;
    localStorage.setItem('token', token);
    setUser(userData);
    return response.data;
  };

  const register = async (userData) => {
    const response = await client.post('/api/auth/register', userData);
    const { token, user: newUser } = response.data;
    localStorage.setItem('token', token);
    setUser(newUser);
    return response.data;
  };

  const loginWithGoogle = useCallback((redirectTo = '/') => {
    const backendUrl = import.meta.env.VITE_API_URL;

    if (!backendUrl) {
      throw new Error('VITE_API_URL belum dikonfigurasi.');
    }

    const requestedPath = typeof redirectTo === 'string'
      ? redirectTo
      : `${redirectTo?.pathname || '/'}${redirectTo?.search || ''}${redirectTo?.hash || ''}`;

    const safePath = requestedPath.startsWith('/') && !requestedPath.startsWith('//')
      ? requestedPath
      : '/';

    const authorizationUrl = new URL('/auth/google/redirect', backendUrl);
    authorizationUrl.searchParams.set('redirect', safePath);
    window.location.assign(authorizationUrl.toString());
  }, []);

  const completeGoogleLogin = useCallback(async (code) => {
    const response = await client.post('/api/auth/google/exchange', { code });
    const { token, user: userData } = response.data;

    if (!token || !userData) {
      throw new Error('Respons login Google tidak lengkap.');
    }

    localStorage.setItem('token', token);
    setUser(userData);
    return response.data;
  }, []);

  const logout = async () => {
    try {
      await client.post('/api/auth/logout');
    } catch {
      // The token is cleared locally even if the API call fails, so a broken
      // connection can never keep the user signed in.
    } finally {
      localStorage.removeItem('token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, completeGoogleLogin, logout, fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
