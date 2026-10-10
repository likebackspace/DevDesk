import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setAccessToken, getAccessToken } from '@/services/api';

export type User = {
  id: string;
  email: string;
  name: string;
  username: string;
  role: 'user' | 'admin';
  avatarUrl?: string;
  bio?: string;
  onboardingCompleted: boolean;
  careerGoal?: string;
  theme?: 'system' | 'light' | 'dark';
  codingStreak?: number;
  xp?: number;
  level?: number;
  languages?: string[];
  preferredTechnologies?: string[];
  skillLevel?: string;
  college?: string;
  notificationPrefs?: Record<string, boolean>;
  privacy?: Record<string, boolean>;
  dashboardWidgets?: Array<{ id: string; enabled: boolean; order: number }>;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; username: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    if (!getAccessToken()) {
      setUser(null);
      return;
    }
    const res = await api<{ user: User }>('/api/auth/me');
    setUser(res.data.user);
  };

  useEffect(() => {
    (async () => {
      try {
        await refreshUser();
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      setUser,
      refreshUser,
      async login(email, password) {
        const res = await api<{ user: User; accessToken: string }>('/api/auth/login', {
          method: 'POST',
          json: { email, password },
        });
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
        return res.data.user;
      },
      async register(input) {
        const res = await api<{ user: User; accessToken: string }>('/api/auth/register', {
          method: 'POST',
          json: input,
        });
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
        return res.data.user;
      },
      async logout() {
        try {
          await api('/api/auth/logout', { method: 'POST' });
        } finally {
          setAccessToken(null);
          setUser(null);
        }
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
