import { useState, useCallback, useEffect } from "react";
import authApi from "api/Admin/Auth/auth";
import {
  ensureSessionVerified,
  getSessionVerificationStatus,
  getVerifiedRoles,
  isSessionVerifiedForCurrentToken,
} from "utils/authSessionStore";

const readNormalizedAuthState = () => {
  const authenticated = authApi.isAuthenticated();
  if (!authenticated) {
    return {
      authenticated: false,
      authVerified: false,
      verificationStatus: "unauthenticated",
      user: null,
      roles: [],
    };
  }

  const roles = [...getVerifiedRoles()];
  const rawUser = authApi.getUser();
  const user = rawUser
    ? { ...rawUser, roles }
    : roles.length > 0
    ? { roles }
    : null;

  return {
    authenticated,
    authVerified: isSessionVerifiedForCurrentToken(),
    verificationStatus: getSessionVerificationStatus(),
    user,
    roles,
  };
};

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [authState, setAuthState] = useState(() => readNormalizedAuthState());

  useEffect(() => {
    const syncAuth = () => {
      setAuthState(readNormalizedAuthState());
    };
    window.addEventListener("auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  // Hydrate server-authoritative profile & roles from GET /api/accounts/me once per token
  useEffect(() => {
    if (!authState.authenticated) {
      return;
    }
    if (!isSessionVerifiedForCurrentToken()) {
      ensureSessionVerified();
    }
  }, [authState.authenticated, authState.authVerified]);

  const login = useCallback(async (credentials) => {
    try {
      setLoading(true);
      setError(null);
      const result = await authApi.login(credentials);
      setAuthState(readNormalizedAuthState());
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
    setAuthState({
      authenticated: false,
      authVerified: false,
      verificationStatus: "unauthenticated",
      user: null,
      roles: [],
    });
  }, []);

  const hasRole = useCallback((role) => authApi.hasRole(role), []);

  const getUserData = useCallback(() => authApi.getUserData(), []);

  return {
    login,
    logout,
    loading,
    error,
    user: authState.user,
    roles: authState.roles,
    isAuthenticated: authState.authenticated,
    authVerified: authState.authVerified,
    verificationStatus: authState.verificationStatus,
    hasRole,
    getUserData,
  };
};
