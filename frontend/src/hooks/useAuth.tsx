"use client";
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { guestLogin, isLoggedIn } from "@/lib/api";

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  loading: boolean;
  ensureAuth: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState>({
  isAuthenticated: false,
  userId: null,
  loading: true,
  ensureAuth: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const ensureAuth = useCallback(async () => {
    if (isLoggedIn()) {
      setIsAuthenticated(true);
      setUserId(localStorage.getItem("ts_user_id"));
      return;
    }
    try {
      const data = await guestLogin();
      setIsAuthenticated(true);
      setUserId(String(data.user_id));
    } catch {
      console.warn("Auto auth failed – will retry on next action");
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("ts_token");
    localStorage.removeItem("ts_user_id");
    setIsAuthenticated(false);
    setUserId(null);
  }, []);

  useEffect(() => {
    ensureAuth().finally(() => setLoading(false));
  }, [ensureAuth]);

  return (
    <AuthContext.Provider value={{ isAuthenticated, userId, loading, ensureAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
