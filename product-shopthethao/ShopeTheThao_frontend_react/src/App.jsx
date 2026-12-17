import React, { useEffect, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { publicRoutes, privateRoutes } from "./router";
import LayoutPageDefault from "./layouts/LayoutPageDefault";
import UserLayout from "./layouts/User";
import NotFound from "./pages/NotFound/notFound";
import PrivateRoute from "./components/User/Auth/PrivateRoute/PrivateRoute";
import Unauthorized from "./pages/NotFound/Unauthorized";
import Loading from "./pages/Loading/loading";
import ErrorBoundary from "./components/ErrorBoundary";
import SecurityGate from "./components/SecurityGate";
import { ToastProvider } from "./components/ui";
import { ShopProvider } from "./context/ShopContext";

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
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    const matched = PAGE_TITLES.find((entry) => entry.match(pathname));
    document.title = matched ? matched.title : "StyleStore | Thời Trang & Hiệu Suất Thể Thao";
  }, [pathname]);

  return null;
}

function PublicRouteGuard({
  component: Component,
  layout: Layout,
  requiresUnverified,
  requiresAuth,
}) {
  const LayoutWrapper = Layout || LayoutPageDefault;
  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");
  const hasValidAuth =
    Boolean(token && token !== "undefined") &&
    Boolean(user && user !== "undefined");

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
      <Suspense fallback={<Loading />}>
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
                            <Suspense fallback={<Loading />}>
                              <LayoutWrapper>
                                <Suspense fallback={<Loading />}>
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
