import { ROLES, ROLE_ROUTES, ROLE_MESSAGES, ROLE_PERMISSIONS } from "../hooks/roles";

export const normalizeRoleName = (rawRole) => {
  if (!rawRole) return "";
  const str =
    typeof rawRole === "string"
      ? rawRole
      : rawRole.name || rawRole.authority || "";
  return String(str).trim().replace(/^ROLE_/i, "").toUpperCase();
};

export const getHighestRole = (userRoles) => {
  const roleHierarchy = [
    ROLES.ADMIN,
    ROLES.MANAGER,
    ROLES.SUPPLIER,
    ROLES.STAFF,
    ROLES.USER,
  ];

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

export const isAdminRole = (userRoles) => {
  const adminRoles = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPPLIER, ROLES.STAFF];
  const highestRole = getHighestRole(userRoles);
  return adminRoles.includes(highestRole);
};

export const isAdminOrStaff = isAdminRole;

export const hasPermission = (userRoles, requiredPermission) => {
  if (!Array.isArray(userRoles) || userRoles.length === 0) return false;
  const highestRole = getHighestRole(userRoles);
  const permissions = ROLE_PERMISSIONS[highestRole] || [];
  return permissions.includes("all") || permissions.includes(requiredPermission);
};
