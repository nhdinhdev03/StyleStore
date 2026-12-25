import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import UserLayout from "layouts/User";
import UserNotFound from "pages/NotFound/UserNotFound";
import authApi from "api/Admin/Auth/auth";
import {
  canAccessAdminRoute,
  hasPermission,
  isAdminRole,
} from "utils/roleManager";
import {
  ensureSessionVerified,
  getSessionVerificationStatus,
  getVerifiedRoles,
  isSessionVerifiedForCurrentToken,
} from "utils/authSessionStore";
import { ADMIN_PREFIX, ADMIN_ROUTES, ROUTES } from "constants/routeConstants";

const PrivateRoute = ({ children, requiredPermission }) => {
  const location = useLocation();
  const [, setTick] = useState(0);

  const isAuthenticated = authApi.isAuthenticated();
  const isVerified = isAuthenticated && isSessionVerifiedForCurrentToken();
  const verificationStatus = getSessionVerificationStatus();
  const userRoles = [...getVerifiedRoles()];
  const isAdminPath = location.pathname.startsWith(`/${ADMIN_PREFIX}`);

  // Subscribe to auth-change & auto-verify against Backend /api/accounts/me BEFORE mounting any Admin UI
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    const onReconnected = () => {
      if (authApi.isAuthenticated() && !isSessionVerifiedForCurrentToken()) {
        ensureSessionVerified(true).finally(bump);
      }
    };
    window.addEventListener("auth-change", bump);
    window.addEventListener("ss:be-reconnected", onReconnected);

    if (authApi.isAuthenticated() && !isSessionVerifiedForCurrentToken()) {
      ensureSessionVerified().finally(bump);
    }

    return () => {
      window.removeEventListener("auth-change", bump);
      window.removeEventListener("ss:be-reconnected", onReconnected);
    };
  }, [location.pathname, isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.AUTH.LOGIN}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  // Wait for Backend /api/accounts/me verification before rendering ANY Admin layout, sidebar, or page.
  // This guarantees DevTools localStorage tampering can NEVER flash or mount restricted Admin views.
  if (!isVerified) {
    return (
      <div
        data-theme="admin"
        className="min-h-dvh w-full flex flex-col items-center justify-center gap-3 bg-[#fafafa] text-[#09090b] p-6"
      >
        <div
          className="w-8 h-8 rounded-full border-2 border-[#e4e4e7] border-t-[#09090b] animate-spin"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-[#52525b] m-0">
          {verificationStatus === "error"
            ? "Đang kết nối lại máy chủ để xác thực quyền truy cập..."
            : "Đang xác thực quyền truy cập..."}
        </p>
        {verificationStatus === "error" && (
          <button
            type="button"
            onClick={() => ensureSessionVerified(true)}
            className="mt-1 px-4 py-2 text-xs font-semibold rounded-md bg-[#09090b] text-white border-0 cursor-pointer hover:bg-[#27272a]"
          >
            Thử xác thực lại
          </button>
        )}
      </div>
    );
  }

  // Regular customers (USER) are completely blocked from /admin/*
  if (isAdminPath && !isAdminRole(userRoles)) {
    return (
      <UserLayout>
        <UserNotFound />
      </UserLayout>
    );
  }

  // Staff / Manager attempting to open an Admin page outside their server-verified role
  // is redirected immediately BEFORE the page mounts (so restricted UI & 403 APIs never run)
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
