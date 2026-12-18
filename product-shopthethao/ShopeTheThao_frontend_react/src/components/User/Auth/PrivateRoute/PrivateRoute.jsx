import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import UserLayout from "layouts/User";
import UserNotFound from "pages/NotFound/UserNotFound";
import authApi from "api/Admin/Auth/auth";
import {
  canAccessAdminRoute,
  getStoredRoles,
  hasPermission,
  isAdminRole,
} from "utils/roleManager";
import { ADMIN_PREFIX, ADMIN_ROUTES, ROUTES } from "constants/routeConstants";

const PrivateRoute = ({ children, requiredPermission }) => {
  const location = useLocation();
  const isAuthenticated = authApi.isAuthenticated();
  const userRoles = getStoredRoles();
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

  // Regular customers (USER) are completely blocked from /nhdinh/*
  if (isAdminPath && !isAdminRole(userRoles)) {
    return (
      <UserLayout>
        <UserNotFound />
      </UserLayout>
    );
  }

  // Staff / Manager attempting to open an Admin page outside their role is redirected
  // immediately BEFORE the page mounts (so the restricted UI & API calls never run)
  if (isAdminPath && !canAccessAdminRoute(userRoles, location.pathname)) {
    return <Navigate to={ADMIN_ROUTES.PORTAL} replace />;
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
