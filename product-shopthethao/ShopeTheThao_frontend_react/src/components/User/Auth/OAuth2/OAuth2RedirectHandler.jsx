import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import { ADMIN_PREFIX, ROUTES, sanitizeRedirectPath } from "constants/routeConstants";
import { getLoginMessage, getRedirectPath } from "utils/roleManager";
import authApi from "api/Admin/Auth/auth";
import { Button, LoadingState } from "components/ui";
import {
  AuthBrandLockup,
  SovereigntyMark,
  AccountRestrictedAlert,
  ACCOUNT_RESTRICTED_FALLBACK_MSG,
  isAccountRestrictedError,
} from "../AuthShared";

const OAuth2RedirectHandler = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRestricted, setIsRestricted] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const exchangedRef = useRef(false);

  useEffect(() => {
    if (exchangedRef.current) return;
    exchangedRef.current = true;

    const processOAuth2Response = async () => {
      try {
        const rawFragment =
          location.hash && location.hash.length > 1
            ? location.hash.substring(1)
            : "";

        // Immediately strip fragment/query from browser URL bar & history
        if (location.hash || location.search) {
          window.history.replaceState(null, "", location.pathname);
        }

        const params = new URLSearchParams(rawFragment);
        const errorParam = params.get("error") || "";
        const code = params.get("code") || "";

        if (errorParam) {
          if (errorParam === "account_restricted") {
            setIsRestricted(true);
            setError(ACCOUNT_RESTRICTED_FALLBACK_MSG);
          } else {
            setError("Xác thực Google không thành công. Vui lòng thử lại.");
          }
          setLoading(false);
          return;
        }

        // Reject legacy direct-token URLs to prevent session-fixation via URL injection
        if (!code) {
          setError("Không nhận được mã xác thực một lần hợp lệ từ Google.");
          setLoading(false);
          return;
        }

        const response = await authApi.exchangeOAuth2Code(code);
        const roles = response?.roles || [];
        const displayName =
          response?.user?.fullname || response?.user?.email || response?.user?.id || "";
        const isNewUser = Boolean(response?.isNewUser);

        message.success(
          isNewUser
            ? "Đăng ký bằng Google thành công!"
            : "Đăng nhập bằng Google thành công!",
          displayName
            ? isNewUser
              ? `Chào mừng ${displayName} đến với StyleStore.`
              : `${getLoginMessage(roles)} Xin chào ${displayName}.`
            : getLoginMessage(roles),
          5000
        );

        const defaultRedirect = getRedirectPath(roles);
        const savedRedirect = sanitizeRedirectPath(
          sessionStorage.getItem("postLoginRedirect"),
          null
        );
        sessionStorage.removeItem("postLoginRedirect");

        const target =
          savedRedirect &&
          (savedRedirect === ROUTES.USER.CHECKOUT ||
            !defaultRedirect.startsWith(`/${ADMIN_PREFIX}`))
            ? savedRedirect
            : defaultRedirect;
        navigate(target, { replace: true });
      } catch (err) {
        const serverMsg = err?.response?.data?.message;
        const restricted = isAccountRestrictedError(err);
        setIsRestricted(restricted);
        setError(
          serverMsg ||
            "Đã xảy ra lỗi hoặc mã xác thực Google đã hết hạn. Vui lòng đăng nhập lại."
        );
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
                  {isRestricted
                    ? "Tài khoản hiện đang bị hạn chế"
                    : "Đăng nhập Google thất bại"}
                </h1>
                {!isRestricted && (
                  <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed">
                    {error}
                  </p>
                )}
              </div>
              {isRestricted && (
                <AccountRestrictedAlert message={error} className="w-full" />
              )}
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
