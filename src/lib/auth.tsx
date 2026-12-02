"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { ApiClientError, apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";

export type AuthUserPayload = User | { user: User };

export function unwrapAuthUser(payload: AuthUserPayload): User {
  if (typeof payload === "object" && payload !== null && "user" in payload) {
    return payload.user;
  }
  return payload;
}

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  refreshAuth: () => Promise<User | null>;
  setUser: Dispatch<SetStateAction<User | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshAuth = useCallback(async (): Promise<User | null> => {
    try {
      const payload = await apiFetch<AuthUserPayload>("/api/v1/auth/me", {
        method: "GET",
      });
      const currentUser = unwrapAuthUser(payload);
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        setUser(null);
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiFetch<void>("/api/v1/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      if (!(error instanceof ApiClientError && error.status === 401)) {
        throw error;
      }
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      refreshAuth,
      setUser,
      logout,
    }),
    [user, loading, refreshAuth, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
