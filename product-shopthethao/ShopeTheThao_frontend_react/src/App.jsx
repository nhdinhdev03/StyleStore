import React, { useEffect, useRef, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { publicRoutes, privateRoutes } from "./router";
import LayoutPageDefault from "./layouts/LayoutPageDefault";
import UserLayout from "./layouts/User";
import NotFound from "./pages/NotFound/notFound";
import PrivateRoute from "./components/User/Auth/PrivateRoute/PrivateRoute";
import Unauthorized from "./pages/NotFound/Unauthorized";
import ErrorBoundary from "./components/ErrorBoundary";
import SecurityGate from "./components/SecurityGate";
import HolidayAnnouncementModal from "./components/User/HolidayAnnouncementModal";
import { ToastProvider, toast, LoadingState } from "./components/ui";
import { ShopProvider } from "./context/ShopContext";
import authApi, { getTokenExpiryMs, isTokenExpired } from "./api/Admin/Auth/auth";
import { ADMIN_PREFIX, ROUTES } from "./constants/routeConstants";

const PAGE_TITLES = [
  { match: (p) => p === "/", title: "StyleStore | Thời Trang & Hiệu Suất Thể Thao Chính Hãng" },
  { match: (p) => p.includes("/products") || p.includes("/category") || p.includes("/search") || p.includes("/brands"), title: "Sản phẩm thể thao | StyleStore" },
  { match: (p) => p.includes("/seefulldetails") || p.includes("/product/"), title: "Chi tiết sản phẩm | StyleStore" },
  { match: (p) => p.includes("/cart"), title: "Giỏ hàng | StyleStore" },
  { match: (p) => p.includes("/checkout"), title: "Thanh toán an toàn | StyleStore" },
  { match: (p) => p.includes("/wishlist"), title: "Sản phẩm yêu thích | StyleStore" },
  { match: (p) => p.includes("/checkorders"), title: "Theo dõi đơn hàng | StyleStore" },
  { match: (p) => p.includes("/ordershistory"), title: "Lịch sử mua hàng | StyleStore" },
  { match: (p) => p.includes("/profile"), title: "Hồ sơ cá nhân | StyleStore" },
  { match: (p) => p.includes("/login") || p.includes("/auth/"), title: "Đăng nhập & Đăng ký | StyleStore" },
  { match: (p) => p.includes("/about"), title: "Về StyleStore | Thời Trang Thể Thao" },
  { match: (p) => p.includes("/contact"), title: "Liên hệ & Hỗ trợ | StyleStore" },
  { match: (p) => p.includes("/policy"), title: "Chính sách khách hàng | StyleStore" },
  { match: (p) => p.startsWith("/nhdinh"), title: "Quản trị hệ thống | StyleStore Admin" },
];

function RouteLifecycleManager() {
  const { pathname, search } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    const pathChanged = prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    if (pathChanged) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } else if (window.scrollY > 240) {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }

    const matched = PAGE_TITLES.find((entry) => entry.match(pathname));
    document.title = matched ? matched.title : "StyleStore | Thời Trang & Hiệu Suất Thể Thao";
  }, [pathname, search]);

  return null;
}

const PROTECTED_PATH_PREFIXES = [
  `/${ADMIN_PREFIX}`,
  ROUTES.USER.PROFILE,
  ROUTES.USER.CHECKOUT,
  ROUTES.USER.ORDERS,
  ROUTES.USER.ORDERHISTORY,
];

function isProtectedPath(pathname) {
  return PROTECTED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function SessionExpiryWatcher() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const notifiedRef = useRef(false);

  useEffect(() => {
    let timerId = null;

    const handleExpired = (customMsg) => {
      if (notifiedRef.current) return;
      notifiedRef.current = true;
      authApi.clearExpiredSession();
      toast.warning(
        "Phiên đăng nhập đã hết hạn",
        customMsg ||
          "Phiên đăng nhập đã tự động kết thúc sau thời gian quy định. Vui lòng đăng nhập lại."
      );
      if (isProtectedPath(pathname)) {
        navigate(ROUTES.AUTH.LOGIN, {
          replace: true,
          state: { from: pathname },
        });
      }
      // Reset guard shortly so future sessions can notify again
      setTimeout(() => {
        notifiedRef.current = false;
      }, 2000);
    };

    const scheduleCheck = () => {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
      const rawToken = localStorage.getItem("token");
      if (!rawToken || rawToken === "undefined" || rawToken === "null") {
        return;
      }
      if (isTokenExpired(rawToken)) {
        handleExpired();
        return;
      }
      const expMs = getTokenExpiryMs(rawToken);
      if (expMs !== null) {
        const remainingMs = Math.max(0, expMs - Date.now());
        // Cap timeout to 24h max safe setTimeout interval
        timerId = setTimeout(() => {
          handleExpired();
        }, Math.min(remainingMs + 500, 2147483647));
      }
    };

    const onAuthExpiredEvent = (e) => handleExpired(e?.detail?.message);
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") return;
      scheduleCheck();
    };

    scheduleCheck();
    window.addEventListener("auth-change", scheduleCheck);
    window.addEventListener("storage", scheduleCheck);
    window.addEventListener("auth-expired", onAuthExpiredEvent);
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    return () => {
      if (timerId) clearTimeout(timerId);
      window.removeEventListener("auth-change", scheduleCheck);
      window.removeEventListener("storage", scheduleCheck);
      window.removeEventListener("auth-expired", onAuthExpiredEvent);
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
    };
  }, [pathname, navigate]);

  return null;
}

function PublicRouteGuard({
  component: Component,
  layout: Layout,
  requiresUnverified,
  requiresAuth,
}) {
  const LayoutWrapper = Layout || LayoutPageDefault;
  const hasValidAuth = authApi.isAuthenticated() && Boolean(authApi.getUser());

  if (requiresUnverified && hasValidAuth) {
    return <Navigate to="/" replace />;
  }

  if (requiresAuth && !hasValidAuth) {
    return (
      <UserLayout>
        <Unauthorized />
      </UserLayout>
    );
  }

  return (
    <LayoutWrapper>
      <Suspense fallback={<LoadingState fullPage label="Đang tải không gian StyleStore..." />}>
        <Component />
      </Suspense>
    </LayoutWrapper>
  );
}

const App = () => {
  return (
    <ErrorBoundary>
      <SecurityGate>
        <MotionConfig reducedMotion="user">
        <ToastProvider>
          <ShopProvider>
            <Router>
              <RouteLifecycleManager />
              <SessionExpiryWatcher />
              <HolidayAnnouncementModal />
              <Routes>
                {publicRoutes
                  .filter((r) => Boolean(r.path))
                  .map(
                    ({
                      path,
                      component,
                      layout,
                      requiresUnverified,
                      requiresAuth,
                    }) => (
                      <Route
                        key={path}
                        path={path}
                        element={
                          <PublicRouteGuard
                            component={component}
                            layout={layout}
                            requiresUnverified={requiresUnverified}
                            requiresAuth={requiresAuth}
                          />
                        }
                      />
                    )
                  )}

                {privateRoutes
                  .filter((r) => Boolean(r.path))
                  .map(({ path, component: Component, layout: Layout }) => {
                    const LayoutWrapper = Layout || LayoutPageDefault;
                    return (
                      <Route
                        key={path}
                        path={path}
                        element={
                          <PrivateRoute>
                            <Suspense fallback={<LoadingState fullPage label="Đang tải bảng điều khiển quản trị..." />}>
                              <LayoutWrapper>
                                <Suspense fallback={<LoadingState fullPage label="Đang đồng bộ dữ liệu quản trị..." />}>
                                  <Component />
                                </Suspense>
                              </LayoutWrapper>
                            </Suspense>
                          </PrivateRoute>
                        }
                      />
                    );
                  })}

                <Route
                  path="*"
                  element={
                    <UserLayout>
                      <NotFound />
                    </UserLayout>
                  }
                />
              </Routes>
            </Router>
          </ShopProvider>
        </ToastProvider>
        </MotionConfig>
      </SecurityGate>
    </ErrorBoundary>
  );
};

export default App;
