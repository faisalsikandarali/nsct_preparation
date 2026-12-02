'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authLogout,
  authMe,
  clearStoredAuth,
  getStoredToken,
  storeAuthSession,
} from '@/lib/api-client';
import { UserProfile } from '@/types/nsct';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  setSession: (token: string, user: UserProfile) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      // Still probe /auth/me in case HttpOnly cookie is present
      try {
        const res = await authMe();
        setUser(res.user);
      } catch {
        clearStoredAuth();
        setUser(null);
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const res = await authMe();
      setUser(res.user);
      storeAuthSession(token, res.user);
    } catch {
      clearStoredAuth();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const setSession = useCallback((token: string, nextUser: UserProfile) => {
    storeAuthSession(token, nextUser);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authLogout();
    } catch {
      clearStoredAuth();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, setSession, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
