import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import { ROUTES, sanitizeRedirectPath } from "constants/routeConstants";
import { getRedirectPath } from "utils/roleManager";
import authApi from "api/Admin/Auth/auth";
import { Button, LoadingState } from "components/ui";
import { AuthBrandLockup, SovereigntyMark } from "../AuthShared";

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
        const image = params.get("image") || "";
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
          image,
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

        const savedRedirect = sanitizeRedirectPath(
          sessionStorage.getItem("postLoginRedirect"),
          null
        );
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
      <LoadingState
        fullPage
        label="Đang xác thực tài khoản Google..."
        subtitle="Vui lòng đợi trong giây lát để hoàn tất phiên đăng nhập."
      />
    );
  }

  if (error) {
    return (
      <div
        data-theme="store"
        className="min-h-dvh flex flex-col items-center justify-center bg-[var(--bg-editorial)] px-4 py-10"
      >
        <div className="w-full max-w-md flex flex-col items-center gap-6">
          <AuthBrandLockup variant="light" />
          <div className="w-full bg-surface border border-line rounded-lg shadow-ss-md overflow-hidden">
            <div className="h-[3px] w-full bg-accent" aria-hidden="true" />
            <div className="p-6 sm:p-8 flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-50 text-accent flex items-center justify-center">
                <AlertCircle className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-display font-extrabold text-ink">
                  Đăng nhập Google thất bại
                </h1>
                <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed">
                  {error}
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                onClick={() => navigate(ROUTES.AUTH.LOGIN)}
              >
                Trở về trang đăng nhập
              </Button>
            </div>
          </div>
          <SovereigntyMark variant="light" />
        </div>
      </div>
    );
  }

  return null;
};

export default OAuth2RedirectHandler;
