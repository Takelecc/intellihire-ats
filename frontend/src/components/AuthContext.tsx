import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setAuthToken } from "../api";
import type { AuthUser } from "../types";

const TOKEN_KEY = "intellihire_token";
const USER_KEY = "intellihire_user";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  portalLogin: (email: string, password: string) => Promise<void>;
  portalRegister: (fullName: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
  isCandidate: boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredAuth(): { token: string | null; user: AuthUser | null } {
  const token = localStorage.getItem(TOKEN_KEY);
  const raw = localStorage.getItem(USER_KEY);
  if (!token || !raw) return { token: null, user: null };
  try {
    return { token, user: JSON.parse(raw) as AuthUser };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const stored = loadStoredAuth();
  const [user, setUser] = useState<AuthUser | null>(stored.user);
  const [token, setToken] = useState<string | null>(stored.token);
  const [loading, setLoading] = useState(!!stored.token);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((u) => {
        setUser(u);
        localStorage.setItem(USER_KEY, JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setToken(null);
        setUser(null);
        setAuthToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persist = useCallback((accessToken: string, authUser: AuthUser) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
    setToken(accessToken);
    setUser(authUser);
    setAuthToken(accessToken);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await api.login(email, password);
      persist(result.access_token, result.user);
    },
    [persist],
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const result = await api.register(fullName, email, password);
      persist(result.access_token, result.user);
    },
    [persist],
  );

  const portalLogin = useCallback(
    async (email: string, password: string) => {
      const result = await api.portalLogin(email, password);
      persist(result.access_token, result.user);
    },
    [persist],
  );

  const portalRegister = useCallback(
    async (fullName: string, email: string, password: string, phone?: string) => {
      const result = await api.portalRegister(fullName, email, password, phone);
      persist(result.access_token, result.user);
    },
    [persist],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setAuthToken(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        portalLogin,
        portalRegister,
        logout,
        isCandidate: user?.role === "candidate",
        isStaff: !!user && user.role !== "candidate",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
