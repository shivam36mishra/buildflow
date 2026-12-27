import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import axios from "axios";
import api, { advanceSessionGeneration, SESSION_EXPIRED_EVENT } from "../services/api";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified?: boolean;
}
interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  authError: string;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  register: (name: string, email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  logout: () => Promise<boolean>;
  endSession: () => void;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Remove credentials left by earlier BuildFlow versions. New credentials
// are HttpOnly cookies, never accessible to React or stored in Web Storage.
function clearLegacyTokens() {
  try {
    for (const key of ["buildflow-auth", "buildflow-token", "buildflow-session-token", "buildflow-auth-session"]) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  } catch { /* Storage may be blocked by browser privacy settings. */ }
}
function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Unable to connect to the backend. Please check that the server is running.";
    const message = error.response.data?.message;
    return typeof message === "string" ? message : "Authentication failed. Please try again.";
  }
  return "Something went wrong. Please try again.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState("");
  const sessionChannel = useRef<BroadcastChannel | null>(null);
  const notifyTabs = () => sessionChannel.current?.postMessage("session-changed");
  const endSession = useCallback(() => {
    advanceSessionGeneration();
    clearLegacyTokens();
    setUser(null);
    setIsAuthenticated(false);
    setAuthError("");
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    clearLegacyTokens();
    api.get("/auth/me", { signal: controller.signal })
      .then(response => {
        if (!controller.signal.aborted && response.data.user) {
          setUser(response.data.user);
          setIsAuthenticated(true);
        }
      })
      .catch(error => {
        if (!controller.signal.aborted && (!axios.isAxiosError(error) || error.response?.status !== 401)) setAuthError(getErrorMessage(error));
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    const expired = () => {
      endSession();
      setAuthError("Your session expired or was revoked. Please sign in again.");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, expired);
    // Cookies are shared across tabs. Remove stale private data if another
    // tab signs in/out or changes its password.
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("buildflow-auth-changes");
      sessionChannel.current = channel;
      channel.onmessage = event => { if (event.data === "session-changed") window.location.reload(); };
    }
    return () => {
      controller.abort();
      window.removeEventListener(SESSION_EXPIRED_EVENT, expired);
      sessionChannel.current?.close();
      sessionChannel.current = null;
    };
  }, [endSession]);

  const authenticate = async (path: "/auth/login" | "/auth/register", payload: Record<string, string | boolean>): Promise<boolean> => {
    setAuthError("");
    try {
      const response = await api.post(path, payload);
      if (!response.data.user?.id) throw new Error("Invalid authentication response.");
      // Verify the browser actually accepted the session cookie before exposing
      // any authenticated routes (important for misconfigured deployment origins).
      const verified = await api.get("/auth/me");
      if (verified.data.user?.id !== response.data.user.id) throw new Error("Session cookie unavailable.");
      advanceSessionGeneration();
      setUser(verified.data.user);
      setIsAuthenticated(true);
      notifyTabs();
      return true;
    } catch (error) {
      setAuthError(getErrorMessage(error));
      return false;
    }
  };
  const login = (email: string, password: string, rememberMe = false) =>
    authenticate("/auth/login", { email, password, rememberMe });
  const register = (name: string, email: string, password: string, rememberMe = false) =>
    authenticate("/auth/register", { name, email, password, rememberMe });
  const endSessionAndNotify = useCallback(() => { endSession(); sessionChannel.current?.postMessage("session-changed"); }, [endSession]);
  const logout = useCallback(async () => {
    setAuthError("");
    try {
      await api.post("/auth/logout", {});
      endSessionAndNotify();
      return true;
    } catch (error) {
      setAuthError(getErrorMessage(error));
      return false;
    }
  }, [endSessionAndNotify]);
  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, authError, login, register, logout, endSession: endSessionAndNotify }}>
      {isLoading ? (
        <div className="flex min-h-screen items-center justify-center bg-bf-concrete text-bf-text">
          <div className="text-center">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-bf-steel border-t-transparent" />
            <p className="text-sm text-bf-muted">Loading BuildFlow...</p>
          </div>
        </div>
      ) : children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider");
  return context;
}
