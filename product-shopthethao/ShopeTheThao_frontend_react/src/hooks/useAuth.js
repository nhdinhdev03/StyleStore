import { useState, useCallback, useEffect } from "react";
import authApi from "api/Admin/Auth/auth";

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [authenticated, setAuthenticated] = useState(() =>
    authApi.isAuthenticated()
  );
  const [user, setUser] = useState(() => authApi.getUserData());

  useEffect(() => {
    const syncAuth = () => {
      setAuthenticated(authApi.isAuthenticated());
      setUser(authApi.getUserData());
    };
    window.addEventListener("auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      setLoading(true);
      setError(null);
      const result = await authApi.login(credentials);
      setAuthenticated(authApi.isAuthenticated());
      setUser(authApi.getUserData());
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setAuthenticated(false);
    setUser(null);
  }, []);

  const hasRole = useCallback((role) => authApi.hasRole(role), []);

  const getUserData = useCallback(() => authApi.getUserData(), []);

  return {
    login,
    logout,
    loading,
    error,
    user,
    isAuthenticated: authenticated,
    hasRole,
    getUserData,
  };
};
