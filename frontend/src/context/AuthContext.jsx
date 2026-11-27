import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      payload?.error ||
        (contentType.includes('application/json')
          ? 'Request failed'
          : 'Could not connect to the backend'),
    );
    error.status = response.status;
    throw error;
  }
  if (!payload) {
    throw new Error('The server returned an unexpected response');
  }
  return payload;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const refreshSession = useCallback(async () => {
    setLoading(true);
    setAuthError('');
    try {
      const payload = await requestJson('/api/auth/me');
      setUser(payload.user);
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
      } else {
        setAuthError(error.message || 'Could not check your session');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const authenticate = useCallback(async (path, values) => {
    setAuthError('');
    try {
      const payload = await requestJson(path, {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setUser(payload.user);
      return payload.user;
    } catch (error) {
      setAuthError(error.message || 'Authentication failed');
      throw error;
    }
  }, []);

  const login = useCallback(
    (values) => authenticate('/api/auth/login', values),
    [authenticate],
  );
  const signup = useCallback(
    (values) => authenticate('/api/auth/signup', values),
    [authenticate],
  );

  const logout = useCallback(async () => {
    setAuthError('');
    try {
      await requestJson('/api/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (error) {
      setAuthError(error.message || 'Could not log out');
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, authError, login, signup, logout, refreshSession }),
    [user, loading, authError, login, signup, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
