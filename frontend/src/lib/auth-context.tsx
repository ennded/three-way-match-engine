'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getToken, setToken as persistToken, clearToken } from './auth';
import { api } from './api';

interface AuthContextValue {
  token: string | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Deliberately NOT a lazy useState initializer: localStorage doesn't exist
  // during SSR, so reading it eagerly would render "logged out" on the server
  // and "logged in" on the client's first paint — a hydration mismatch. Both
  // server and first client render must agree (token: null, loading: true);
  // the real token is only read after mount, via this effect.
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration-safe by design, see comment above
    setTokenState(getToken());
    setLoading(false);
  }, []);

  async function login() {
    const { token: newToken } = await api.login();
    persistToken(newToken);
    setTokenState(newToken);
  }

  function logout() {
    clearToken();
    setTokenState(null);
  }

  return <AuthContext.Provider value={{ token, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useRequireAuth() {
  const { token, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !token) router.replace('/login');
  }, [loading, token, router]);

  return { token, loading };
}
