import {
  ROLES,
  ADMIN_PORTAL_ROLES,
  ROLE_ROUTES,
  ROLE_MESSAGES,
  ROLE_PERMISSIONS,
  ROLE_ALLOWED_ADMIN_ROUTES,
  ROLE_ALLOWED_ACTIONS,
} from "../hooks/roles";

export const normalizeRoleName = (rawRole) => {
  if (!rawRole) return "";
  const str =
    typeof rawRole === "string"
      ? rawRole
      : rawRole.name || rawRole.authority || "";
  return String(str).trim().replace(/^ROLE_/i, "").toUpperCase();
};

export const getHighestRole = (userRoles) => {
  const roleHierarchy = [ROLES.ADMIN, ROLES.MANAGER, ROLES.STAFF, ROLES.USER];

  if (!Array.isArray(userRoles) || userRoles.length === 0) {
    return ROLES.USER;
  }

  return userRoles.reduce((highest, current) => {
    const normalized = normalizeRoleName(current);
    const currentIndex = roleHierarchy.indexOf(normalized);
    const highestIndex = roleHierarchy.indexOf(highest);
    if (currentIndex === -1) return highest;
    return currentIndex < highestIndex ? normalized : highest;
  }, ROLES.USER);
};

export const getRedirectPath = (roles) => {
  const highestRole = getHighestRole(roles);
  return ROLE_ROUTES[highestRole] || "/";
};

export const getLoginMessage = (roles) => {
  const highestRole = getHighestRole(roles);
  return ROLE_MESSAGES[highestRole] || "Đăng nhập thành công!";
};

export const getStoredRoles = () => {
  try {
    const raw = localStorage.getItem("roles");
    if (raw && raw !== "undefined" && raw !== "null") {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const rawUser = localStorage.getItem("user");
    if (rawUser && rawUser !== "undefined" && rawUser !== "null") {
      const parsedUser = JSON.parse(rawUser);
      if (Array.isArray(parsedUser?.roles)) return parsedUser.roles;
    }
  } catch {
    // Ignore storage parse error
  }
  return [];
};

export const isStrictAdmin = (userRoles) => {
  const effectiveRoles =
    Array.isArray(userRoles) && userRoles.length > 0 ? userRoles : getStoredRoles();
  return getHighestRole(effectiveRoles) === ROLES.ADMIN;
};

export const isAdminRole = (userRoles) => {
  const highestRole = getHighestRole(userRoles);
  return ADMIN_PORTAL_ROLES.includes(highestRole);
};

export const isAdminOrStaff = isAdminRole;

export const hasPermission = (userRoles, requiredPermission) => {
  if (!Array.isArray(userRoles) || userRoles.length === 0) return false;
  const highestRole = getHighestRole(userRoles);
  const permissions = ROLE_PERMISSIONS[highestRole] || [];
  return permissions.includes("all") || permissions.includes(requiredPermission);
};

/**
 * Checks whether a user with the given role list may perform a specific operational business action.
 */
export const canPerformAction = (userRoles, action) => {
  const effectiveRoles =
    Array.isArray(userRoles) && userRoles.length > 0 ? userRoles : getStoredRoles();
  if (!effectiveRoles.length || !action) return false;

  return effectiveRoles.some((rawRole) => {
    const code = normalizeRoleName(rawRole);
    const allowed = ROLE_ALLOWED_ACTIONS[code];
    if (!Array.isArray(allowed) || allowed.length === 0) return false;
    return allowed.includes("*") || allowed.includes(action);
  });
};

/**
 * Checks whether a user with the given role list may access a specific Admin portal path.
 * Uses exact route matching against ROLE_ALLOWED_ADMIN_ROUTES so no parent path (such as
 * "/nhdinh" or "/nhdinh/users/accounts") can ever leak access to nested child routes.
 */
export const canAccessAdminRoute = (userRoles, routePath) => {
  const effectiveRoles =
    Array.isArray(userRoles) && userRoles.length > 0 ? userRoles : getStoredRoles();
  if (!effectiveRoles.length) return false;

  const cleanPath = String(routePath || "").split("?")[0].replace(/\/+$/, "") || "/";

  return effectiveRoles.some((rawRole) => {
    const code = normalizeRoleName(rawRole);
    const allowed = ROLE_ALLOWED_ADMIN_ROUTES[code];
    if (!Array.isArray(allowed) || allowed.length === 0) return false;
    if (allowed.includes("*")) return true;

    return allowed.some((allowedRoute) => {
      const normalizedAllowed = String(allowedRoute).replace(/\/+$/, "");
      return cleanPath === normalizedAllowed;
    });
  });
};
