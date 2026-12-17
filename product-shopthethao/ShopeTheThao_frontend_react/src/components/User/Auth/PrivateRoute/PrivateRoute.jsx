import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import UserLayout from "layouts/User";
import UserNotFound from "pages/NotFound/UserNotFound";
import { hasPermission, isAdminRole } from "utils/roleManager";
import { ADMIN_PREFIX, ROUTES } from "constants/routeConstants";

const safeGetRoles = () => {
  try {
    const raw = localStorage.getItem("roles");
    if (!raw || raw === "undefined" || raw === "null") return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const PrivateRoute = ({ children, requiredPermission }) => {
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isAuthenticated = Boolean(token && token !== "undefined");
  const userRoles = safeGetRoles();
  const isAdminPath = location.pathname.startsWith(`/${ADMIN_PREFIX}`);

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.AUTH.LOGIN}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (isAdminPath && !isAdminRole(userRoles)) {
    return (
      <UserLayout>
        <UserNotFound />
      </UserLayout>
    );
  }

  if (requiredPermission && !hasPermission(userRoles, requiredPermission)) {
    return (
      <UserLayout>
        <UserNotFound />
      </UserLayout>
    );
  }

  return children;
};

export default PrivateRoute;
