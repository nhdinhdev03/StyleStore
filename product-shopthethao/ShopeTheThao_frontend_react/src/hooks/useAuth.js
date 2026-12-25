import { useState, useCallback, useEffect } from "react";
import authApi from "api/Admin/Auth/auth";
import axiosClient from "api/global/axiosClient";

let profileSyncInFlight = null;
let lastSyncedToken = null;

const readNormalizedAuthState = () => {
  const authenticated = authApi.isAuthenticated();
  if (!authenticated) {
    return { authenticated: false, user: null, roles: [] };
  }

  const { user: rawUser, roles: storedRoles } = authApi.getUserData();
  const roles =
    Array.isArray(storedRoles) && storedRoles.length > 0
      ? storedRoles
      : Array.isArray(rawUser?.roles)
      ? rawUser.roles
      : [];

  const user = rawUser
    ? { ...rawUser, roles }
    : roles.length > 0
    ? { roles }
    : null;

  return { authenticated, user, roles };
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

  // Hydrate latest avatar & profile fields from /accounts/me once per token
  useEffect(() => {
    if (!authState.authenticated) {
      lastSyncedToken = null;
      return;
    }
    const token = authApi.getToken();
    if (!token || lastSyncedToken === token || profileSyncInFlight) return;

    profileSyncInFlight = axiosClient
      .get("/accounts/me")
      .then((res) => {
        const me = res?.data;
        if (me && typeof me === "object") {
          lastSyncedToken = token;
          const serverRoles = Array.isArray(me.roles)
            ? me.roles
                .map((r) => (typeof r === "string" ? r : r?.name))
                .filter(Boolean)
            : null;
          if (serverRoles && serverRoles.length > 0) {
            localStorage.setItem("roles", JSON.stringify(serverRoles));
          }
          authApi.updateStoredUser({
            id: me.id ?? authState.user?.id,
            fullname: me.fullname ?? authState.user?.fullname,
            email: me.email ?? authState.user?.email,
            phone: me.phone ?? authState.user?.phone,
            address: me.address ?? authState.user?.address,
            birthday: me.birthday ?? authState.user?.birthday,
            gender: me.gender ?? authState.user?.gender,
            image: me.image ?? authState.user?.image,
            hasPassword: me.hasPassword !== false,
            ...(serverRoles && serverRoles.length > 0 ? { roles: serverRoles } : {}),
          });
        }
      })
      .catch(() => {
        // Keep cached user from login payload if /accounts/me is temporarily unavailable
      })
      .finally(() => {
        profileSyncInFlight = null;
      });
  }, [authState.authenticated, authState.user?.id]);

  const login = useCallback(async (credentials) => {
    try {
      setLoading(true);
      setError(null);
      lastSyncedToken = null;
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
    lastSyncedToken = null;
    await authApi.logout();
    setAuthState({ authenticated: false, user: null, roles: [] });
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
    hasRole,
    getUserData,
  };
};
