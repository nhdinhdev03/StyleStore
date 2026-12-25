import axiosClient from "api/global/axiosClient";

/**
 * Server-Authoritative In-Memory Auth & Role Store.
 *
 * Security invariants:
 * 1. User roles are NEVER persisted to or read from localStorage/sessionStorage.
 *    Tampering with localStorage["roles"] or localStorage["user"] in DevTools has ZERO effect.
 * 2. Every role list comes strictly from a signed Backend response
 *    (/api/auth/signin, /api/auth/google, /api/auth/oauth2/exchange,
 *     /api/auth/login-otp/verify, /api/auth/verify-account, or GET /api/accounts/me).
 * 3. Protected/Admin routes wait for ensureSessionVerified() before rendering any Admin layout or data.
 */

const normalizeRoleList = (rawRoles) => {
  if (!Array.isArray(rawRoles)) return [];
  const seen = new Set();
  const out = [];
  for (const item of rawRoles) {
    const raw =
      typeof item === "string"
        ? item
        : item?.name || item?.authority || "";
    const normalized = String(raw)
      .trim()
      .replace(/^ROLE_/i, "")
      .toUpperCase();
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      out.push(normalized);
    }
  }
  return Object.freeze(out);
};

const readRawToken = () => {
  try {
    const t = localStorage.getItem("token");
    if (!t || t === "undefined" || t === "null") return null;
    return t;
  } catch {
    return null;
  }
};

const purgeLegacyLocalStorageAuth = () => {
  try {
    if (localStorage.getItem("roles") !== null) {
      localStorage.removeItem("roles");
    }
    if (localStorage.getItem("user") !== null) {
      localStorage.removeItem("user");
    }
    if (localStorage.getItem("refreshToken") !== null) {
      localStorage.removeItem("refreshToken");
    }
  } catch {
    // Ignore storage access errors
  }
};

// Private closure state — unreachable from localStorage / sessionStorage
let state = {
  token: null,
  roles: Object.freeze([]),
  user: null,
  status: "idle", // "idle" | "verifying" | "verified" | "unauthenticated" | "error"
};

let verifyPromise = null;
let verifyPromiseToken = null;

// Immediately clean up any legacy localStorage["roles"] / ["user"] / ["refreshToken"]
if (typeof window !== "undefined") {
  purgeLegacyLocalStorageAuth();

  window.addEventListener("ss:token-refreshed", (e) => {
    const nextToken = e?.detail?.token || readRawToken();
    if (nextToken && state.status === "verified") {
      state = { ...state, token: nextToken };
    }
  });

  window.addEventListener("ss:auth-cleared", () => {
    clearVerifiedSession({ emit: false });
  });

  window.addEventListener("storage", (e) => {
    if (e.key === "roles" || e.key === "user" || e.key === "refreshToken") {
      purgeLegacyLocalStorageAuth();
      return;
    }
    if (e.key === "token") {
      const nextToken = readRawToken();
      if (!nextToken) {
        clearVerifiedSession({ emit: true });
      } else if (nextToken !== state.token) {
        state = {
          token: null,
          roles: Object.freeze([]),
          user: null,
          status: "idle",
        };
        window.dispatchEvent(new Event("auth-change"));
      }
    }
  });
}

const stripRolesFromUser = (userObj) => {
  if (!userObj || typeof userObj !== "object") return null;
  const { roles: _ignored, ...rest } = userObj;
  return rest;
};

export const setVerifiedSession = (token, userObj, rawRoles) => {
  const normalizedRoles = normalizeRoleList(rawRoles);
  const safeUser = stripRolesFromUser(userObj);

  purgeLegacyLocalStorageAuth();

  state = {
    token: token || readRawToken(),
    roles: normalizedRoles,
    user: safeUser ? Object.freeze({ ...safeUser }) : null,
    status: normalizedRoles.length > 0 ? "verified" : "unauthenticated",
  };

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-change"));
  }
  return state;
};

export const updateVerifiedUser = (partialUser) => {
  const safePartial = stripRolesFromUser(partialUser);
  if (!safePartial) return state.user;
  purgeLegacyLocalStorageAuth();
  const merged = { ...(state.user || {}), ...safePartial };
  state = {
    ...state,
    user: Object.freeze(merged),
  };
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-change"));
  }
  return state.user;
};

export const syncVerifiedTokenAfterRefresh = (nextToken) => {
  if (!nextToken) return;
  if (state.status === "verified") {
    state = { ...state, token: nextToken };
  }
};

export const clearVerifiedSession = ({ emit = true } = {}) => {
  state = {
    token: null,
    roles: Object.freeze([]),
    user: null,
    status: "unauthenticated",
  };
  verifyPromise = null;
  verifyPromiseToken = null;
  purgeLegacyLocalStorageAuth();
  if (emit && typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-change"));
  }
};

export const getVerifiedRoles = () => {
  const currentToken = readRawToken();
  if (!currentToken) return Object.freeze([]);
  if (state.status !== "verified" || state.token !== currentToken) {
    return Object.freeze([]);
  }
  return state.roles;
};

export const getVerifiedUser = () => {
  const currentToken = readRawToken();
  if (!currentToken) return null;
  if (state.status === "verified" && state.token === currentToken && state.user) {
    return state.user;
  }
  return null;
};

export const getSessionVerificationStatus = () => {
  const currentToken = readRawToken();
  if (!currentToken) return "unauthenticated";
  if (state.status === "verified" && state.token === currentToken) {
    return "verified";
  }
  if (verifyPromise && verifyPromiseToken === currentToken) {
    return "verifying";
  }
  return state.status === "error" ? "error" : "idle";
};

export const isSessionVerifiedForCurrentToken = () => {
  const currentToken = readRawToken();
  return Boolean(
    currentToken &&
      state.status === "verified" &&
      state.token === currentToken &&
      state.roles.length > 0
  );
};

/**
 * Queries Backend GET /api/accounts/me using the cryptographically signed JWT
 * (and transparent HttpOnly refresh cookie if expired) to hydrate authoritative roles in memory.
 */
export const ensureSessionVerified = async (force = false) => {
  purgeLegacyLocalStorageAuth();
  const currentToken = readRawToken();
  if (!currentToken) {
    clearVerifiedSession({ emit: true });
    return { verified: false, roles: [], user: null };
  }

  if (!force && isSessionVerifiedForCurrentToken()) {
    return { verified: true, roles: state.roles, user: state.user };
  }

  if (!force && verifyPromise && verifyPromiseToken === currentToken) {
    return verifyPromise;
  }

  state = { ...state, status: "verifying" };
  verifyPromiseToken = currentToken;
  verifyPromise = axiosClient
    .get("/accounts/me")
    .then((res) => {
      const me = res?.data;
      const latestToken = readRawToken();
      if (!latestToken || !me || typeof me !== "object") {
        clearVerifiedSession({ emit: true });
        return { verified: false, roles: [], user: null };
      }

      const serverRoles = normalizeRoleList(me.roles);
      const profileData = {
        id: me.id,
        fullname: me.fullname,
        email: me.email,
        phone: me.phone,
        address: me.address,
        birthday: me.birthday,
        gender: me.gender,
        image: me.image,
        hasPassword: me.hasPassword !== false,
        authProvider: me.authProvider || "LOCAL",
      };

      setVerifiedSession(latestToken, profileData, serverRoles);
      return { verified: true, roles: serverRoles, user: profileData };
    })
    .catch((err) => {
      const httpStatus = err?.response?.status;
      if (httpStatus === 401 || httpStatus === 403 || httpStatus === 404) {
        try {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("roles");
        } catch {
          // ignore
        }
        clearVerifiedSession({ emit: true });
        return { verified: false, roles: [], user: null, rejected: true };
      }
      // Network/5xx error: fail closed (do NOT fall back to localStorage roles)
      state = {
        token: null,
        roles: Object.freeze([]),
        user: null,
        status: "error",
      };
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth-change"));
      }
      return { verified: false, roles: [], user: null, networkError: true };
    })
    .finally(() => {
      verifyPromise = null;
      verifyPromiseToken = null;
    });

  return verifyPromise;
};
