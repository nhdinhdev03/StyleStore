import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Spin, Result, Button } from "antd";
import { toast as message } from "components/ui/Toast";
import { ROUTES } from "router";
import { getRedirectPath } from "utils/roleManager";
import authApi from "api/Admin/Auth/auth";

const OAuth2RedirectHandler = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const processOAuth2Response = async () => {
      try {
        // Prefer URL hash fragment (#token=...) so tokens are not leaked in Referer/logs; fall back to query string
        const rawSource =
          location.hash && location.hash.length > 1
            ? location.hash.substring(1)
            : location.search && location.search.length > 1
            ? location.search.substring(1)
            : "";

        // Immediately strip sensitive tokens from browser history/URL bar
        if (rawSource) {
          window.history.replaceState(null, "", location.pathname);
        }

        const params = new URLSearchParams(rawSource);
        const token = params.get("token") || "";
        const refreshToken = params.get("refreshToken") || "";
        const errorParam = params.get("error") || "";
        const userId = params.get("userId") || "";
        const email = params.get("email") || "";
        const name = params.get("name") || "";
        const rolesParam = params.get("roles") || "";
        const authProvider = params.get("authProvider") || "GOOGLE";
        const isNewUser = params.get("isNewUser") === "true";
        const roles = rolesParam ? rolesParam.split(",").filter(Boolean) : [];

        if (errorParam) {
          setError(errorParam);
          setLoading(false);
          return;
        }

        if (!token) {
          setError("Không nhận được token xác thực từ Google.");
          setLoading(false);
          return;
        }

        const userData = {
          id: userId,
          fullname: name,
          email,
          roles,
          authProvider,
          hasPassword: authProvider.includes("LOCAL"),
        };

        await authApi.processOAuth2Login(`Bearer ${token}`, refreshToken, userData);

        message.success(
          isNewUser ? "Đăng ký bằng Google thành công!" : "Đăng nhập bằng Google thành công!",
          `Chào mừng ${name || email || "bạn"} đến với StyleStore.`,
          5000
        );

        const savedRedirect = sessionStorage.getItem("postLoginRedirect");
        sessionStorage.removeItem("postLoginRedirect");
        const redirectPath = savedRedirect || getRedirectPath(roles);
        navigate(redirectPath, { replace: true });
      } catch (err) {
        setError("Đã xảy ra lỗi trong quá trình đăng nhập Google. Vui lòng thử lại.");
        setLoading(false);
      }
    };

    processOAuth2Response();
  }, [location, navigate]);

  if (loading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-canvas px-4">
        <Spin size="large" />
        <h2 className="mt-6 mb-2 text-lg font-display font-bold text-ink">
          Đang xử lý đăng nhập Google...
        </h2>
        <p className="text-sm text-ink-muted">Vui lòng đợi trong giây lát</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-canvas px-4">
        <Result
          status="error"
          title="Đăng nhập thất bại"
          subTitle={error}
          extra={[
            <Button
              type="primary"
              key="login"
              onClick={() => navigate(ROUTES.AUTH.LOGIN)}
            >
              Trở về trang đăng nhập
            </Button>,
          ]}
        />
      </div>
    );
  }

  return null;
};

export default OAuth2RedirectHandler;
