import React, { useEffect, useRef, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  useNavigate,
  useParams,
  Navigate,
} from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { publicRoutes, privateRoutes, legacyRedirects } from "./router";
import LayoutPageDefault from "./layouts/LayoutPageDefault";
import UserLayout from "./layouts/User";
import NotFound from "./pages/NotFound/notFound";
import PrivateRoute from "./components/User/Auth/PrivateRoute/PrivateRoute";
import Unauthorized from "./pages/NotFound/Unauthorized";
import ErrorBoundary from "./components/ErrorBoundary";
// Temporarily disabled Cloudflare Turnstile gate — uncomment to re-enable
// import SecurityGate from "./components/SecurityGate";
import HolidayAnnouncementModal from "./components/User/HolidayAnnouncementModal";
import {
  ACCOUNT_RESTRICTED_CODE,
  ACCOUNT_RESTRICTED_FALLBACK_MSG,
} from "./components/User/Auth/AuthShared";
import {
  ToastProvider,
  toast,
  BrandPreloader,
  AdminWorkspaceSkeleton,
  StorefrontPageSkeleton,
} from "./components/ui";
import { ShopProvider } from "./context/ShopContext";
import authApi, { getTokenExpiryMs, isTokenExpired } from "./api/Admin/Auth/auth";
import { ADMIN_PREFIX, ROUTES, isValidProductId } from "./constants/routeConstants";

const PAGE_TITLES = [
  { match: (p) => p === "/", title: "StyleStore | Thời Trang & Hiệu Suất Thể Thao Chính Hãng" },
  { match: (p) => p.startsWith("/products") || p.startsWith("/category") || p.startsWith("/search") || p.startsWith("/brands"), title: "Sản phẩm thể thao | StyleStore" },
  { match: (p) => p.startsWith("/product/"), title: "Chi tiết sản phẩm | StyleStore" },
  { match: (p) => p.startsWith("/cart"), title: "Giỏ hàng | StyleStore" },
  { match: (p) => p.startsWith("/checkout"), title: "Thanh toán an toàn | StyleStore" },
  { match: (p) => p.startsWith("/wishlist"), title: "Sản phẩm yêu thích | StyleStore" },
  { match: (p) => p.startsWith("/account/orders"), title: "Theo dõi đơn hàng | StyleStore" },
  { match: (p) => p.startsWith("/account/order-history"), title: "Lịch sử mua hàng | StyleStore" },
  { match: (p) => p.startsWith("/account/profile"), title: "Hồ sơ cá nhân | StyleStore" },
  { match: (p) => p.startsWith("/login") || p.startsWith("/verify-otp") || p.startsWith("/oauth2"), title: "Đăng nhập & Đăng ký | StyleStore" },
  { match: (p) => p.startsWith("/about"), title: "Về StyleStore | Thời Trang Thể Thao" },
  { match: (p) => p.startsWith("/contact"), title: "Liên hệ & Hỗ trợ | StyleStore" },
  { match: (p) => p.startsWith("/policy"), title: "Chính sách khách hàng | StyleStore" },
  { match: (p) => p.startsWith(`/${ADMIN_PREFIX}`), title: "Quản trị hệ thống | StyleStore Admin" },
];

function LegacyProductRedirect() {
  const { productId } = useParams();
  if (!isValidProductId(productId)) {
    return <Navigate to={ROUTES.ERROR.NOT_FOUND} replace />;
  }
  return <Navigate to={ROUTES.SHOP.DETAILS(productId)} replace />;
}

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
  "/account",
  ROUTES.USER.CHECKOUT,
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
    let resetTimerId = null;

    const handleExpired = (customMsg, code) => {
      if (notifiedRef.current) return;
      notifiedRef.current = true;
      authApi.clearExpiredSession();
      if (code === ACCOUNT_RESTRICTED_CODE) {
        const restrictedMsg = customMsg || ACCOUNT_RESTRICTED_FALLBACK_MSG;
        toast.error("Tài khoản hiện đang bị hạn chế", restrictedMsg, 7000);
        if (isProtectedPath(pathname) || pathname === ROUTES.AUTH.LOGIN) {
          navigate(ROUTES.AUTH.LOGIN, {
            replace: true,
            state: {
              from: pathname,
              authNotice: {
                code: ACCOUNT_RESTRICTED_CODE,
                message: restrictedMsg,
              },
            },
          });
        }
      } else {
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
      }
      // Reset guard shortly so future sessions can notify again
      if (resetTimerId) clearTimeout(resetTimerId);
      resetTimerId = setTimeout(() => {
        notifiedRef.current = false;
        resetTimerId = null;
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

    const onAuthExpiredEvent = (e) =>
      handleExpired(e?.detail?.message, e?.detail?.code);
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
      if (resetTimerId) clearTimeout(resetTimerId);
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
  const hasValidAuth = authApi.isAuthenticated();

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
      <Suspense fallback={<StorefrontPageSkeleton />}>
        <Component />
      </Suspense>
    </LayoutWrapper>
  );
}

const App = () => {
  return (
    <ErrorBoundary>
      {/* Temporarily disabled Cloudflare Turnstile gate — uncomment <SecurityGate> to re-enable */}
      {/* <SecurityGate> */}
        <MotionConfig reducedMotion="user">
        <ToastProvider>
          <ShopProvider>
            <Router>
              <BrandPreloader />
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
                            <Suspense
                              fallback={
                                <div
                                  data-theme="admin"
                                  className="min-h-dvh w-full bg-canvas p-4 sm:p-6 lg:p-8"
                                >
                                  <div className="max-w-[1600px] mx-auto bg-surface border border-line rounded-xl p-4 sm:p-6">
                                    <AdminWorkspaceSkeleton />
                                  </div>
                                </div>
                              }
                            >
                              <LayoutWrapper>
                                <Suspense fallback={<AdminWorkspaceSkeleton />}>
                                  <Component />
                                </Suspense>
                              </LayoutWrapper>
                            </Suspense>
                          </PrivateRoute>
                        }
                      />
                    );
                  })}

                {legacyRedirects.map(({ from, to }) => (
                  <Route
                    key={`legacy-${from}`}
                    path={from}
                    element={<Navigate to={to} replace />}
                  />
                ))}
                <Route
                  path="/Cnhdinh/shop/seefulldetails/:productId"
                  element={<LegacyProductRedirect />}
                />
                <Route
                  path="/seefulldetails/:productId"
                  element={<LegacyProductRedirect />}
                />

                <Route
                  path="/profile"
                  element={<Navigate to="/account/profile" replace />}
                />
                <Route
                  path="/orders-history"
                  element={<Navigate to="/account/order-history" replace />}
                />
                <Route
                  path="/products/:productId"
                  element={<LegacyProductRedirect />}
                />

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
      {/* </SecurityGate> */}
    </ErrorBoundary>
  );
};

export default App;
