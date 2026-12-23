import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContext.js";
import { getAuthSession, loginAdmin, logoutAdmin } from "../services/api/auth.js";

export function AuthProvider({ children }) {
  const [status, setStatus] = useState({
    loading: true,
    role: null,
    authenticated: false,
    configured: true,
    error: "",
  });

  const refresh = useCallback(async () => {
    try {
      const session = await getAuthSession();
      setStatus({
        loading: false,
        username: session.username,
        role: session.role,
        authenticated: session.authenticated,
        configured: session.configured,
        error: "",
      });
    } catch (error) {
      setStatus((current) => ({
        ...current,
        loading: false,
        error: error.message,
      }));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    window.addEventListener("focus", refresh);
    window.addEventListener("fitform:auth-expired", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("fitform:auth-expired", refresh);
    };
  }, [refresh]);

  const signIn = useCallback(async (credentials) => {
    const session = await loginAdmin(credentials);
    setStatus((current) => ({
      ...current,
      loading: false,
      username: session.username,
      role: session.role,
      authenticated: session.authenticated,
    }));
  }, []);

  const signOut = useCallback(async () => {
    await logoutAdmin();
    setStatus((current) => ({ ...current, role: null, authenticated: false }));
  }, []);

  const value = useMemo(
    () => ({ ...status, signIn, signOut, refresh }),
    [status, signIn, signOut, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
