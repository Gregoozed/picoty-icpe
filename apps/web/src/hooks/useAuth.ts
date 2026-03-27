import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

export interface UserSite {
  id: string;
  name: string;
  region: string | null;
  dhycaId?: string;
}

export interface UserEntity {
  id: string;
  name: string;
  slug: string;
}

interface User {
  id: string;
  email: string;
  name: string;
  role: 'station_manager' | 'icpe_admin' | 'super_admin';
  sites?: UserSite[];
  entity?: UserEntity | null;
}

export interface DemoAccount {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setState({ user: data.user, loading: false, error: null });
    } catch {
      setState({ user: null, loading: false, error: null });
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (email: string, password: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      await api.post('/auth/login', { email, password });
      // Fetch full user with sites after login cookie is set
      const me = await api.get('/auth/me');
      setState({ user: me.data.user, loading: false, error: null });
      return true;
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })
          .response?.data?.error?.message ?? 'Erreur de connexion';
      setState((s) => ({ ...s, loading: false, error: message }));
      return false;
    }
  };

  const demoLogin = async (email: string) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      await api.post('/auth/demo-login', { email });
      // Fetch full user with sites after login cookie is set
      const me = await api.get('/auth/me');
      setState({ user: me.data.user, loading: false, error: null });
      return true;
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })
          .response?.data?.error?.message ?? 'Erreur de connexion';
      setState((s) => ({ ...s, loading: false, error: message }));
      return false;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setState({ user: null, loading: false, error: null });
  };

  return { ...state, login, demoLogin, logout };
}
