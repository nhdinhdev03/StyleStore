import React, { useEffect, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import { publicRoutes, privateRoutes } from "./router";
import LayoutPageDefault from "./layouts/LayoutPageDefault";
import UserLayout from "./layouts/User";
import NotFound from "./pages/NotFound/notFound";
import { PrivateRoute } from "components/User";
import Unauthorized from "./pages/NotFound/Unauthorized";
import Loading from "./pages/Loading/loading";
import { ShopProvider } from "./context/ShopContext";

const TASTE_ANTD_THEME = {
  token: {
    colorPrimary: "#0f1115",
    colorInfo: "#0f1115",
    colorSuccess: "#15803d",
    colorWarning: "#b45309",
    colorError: "#e11d48",
    colorTextBase: "#0f1115",
    colorBgBase: "#ffffff",
    borderRadius: 8,
    fontFamily:
      "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: 14,
  },
  components: {
    Button: {
      fontWeight: 600,
      controlHeight: 40,
    },
    Input: {
      controlHeight: 40,
    },
    Select: {
      controlHeight: 40,
    },
    Card: {
      borderRadiusLG: 12,
    },
  },
};

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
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
    <ConfigProvider locale={viVN} theme={TASTE_ANTD_THEME}>
      <ShopProvider>
        <Router>
          <ScrollToTop />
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
                        <LayoutWrapper>
                          <Suspense fallback={<Loading />}>
                            <Component />
                          </Suspense>
                        </LayoutWrapper>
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
    </ConfigProvider>
  );
};

export default App;
