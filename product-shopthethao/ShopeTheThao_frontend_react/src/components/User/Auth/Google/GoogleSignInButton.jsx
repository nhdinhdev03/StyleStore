import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import authApi from "api/Admin/Auth/auth";
import { BACKEND_ORIGIN, GOOGLE_CLIENT_ID } from "config/env";

const GoogleLogoIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

const isValidClientId = (id) =>
  Boolean(id && id.trim() && id.trim().toLowerCase() !== "placeholder");

/**
 * Initiates the hardened backend OAuth2 Authorization Code + PKCE redirect flow
 * (/oauth2/authorization/google -> HMAC HttpOnly state/PKCE cookie -> single-use opaque code).
 * Avoids loading external gsi/client popup scripts and eliminates COOP postMessage warnings.
 */
const GoogleSignInButton = ({
  mode = "login",
  disabled = false,
  onStart,
  onError,
}) => {
  const [enabled, setEnabled] = useState(() => isValidClientId(GOOGLE_CLIENT_ID));
  const [configChecked, setConfigChecked] = useState(() => isValidClientId(GOOGLE_CLIENT_ID));
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    let mounted = true;
    authApi
      .getGoogleConfig()
      .then((cfg) => {
        if (!mounted) return;
        setEnabled(Boolean(cfg?.enabled && isValidClientId(cfg.clientId)));
      })
      .catch(() => {
        // Keep current frontend env fallback
      })
      .finally(() => {
        if (mounted) setConfigChecked(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleClick = () => {
    if (redirecting || disabled) return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      onError?.("Không có kết nối Internet. Vui lòng kiểm tra mạng và thử lại.");
      return;
    }

    if (configChecked && !enabled) {
      onError?.(
        "Đăng nhập Google chưa được cấu hình (thiếu Google Client ID / Secret). Vui lòng kiểm tra file .env."
      );
      return;
    }

    setRedirecting(true);
    onStart?.();
    const baseOrigin = (BACKEND_ORIGIN || "").replace(/\/+$/, "");
    window.location.assign(`${baseOrigin}/oauth2/authorization/google`);
  };

  const label = mode === "register" ? "Đăng ký với Google" : "Tiếp tục với Google";

  return (
    <div className="w-full flex flex-col items-center">
      <button
        type="button"
        disabled={redirecting || disabled}
        onClick={handleClick}
        className="w-full min-h-[44px] px-4 py-2.5 border border-[#D5DDE8] bg-white text-ink text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-[0_1px_2px_rgba(11,19,36,0.04)] transition-all duration-150 hover:bg-[#F8FAFC] hover:border-[#0B1324] hover:shadow-[0_4px_12px_-4px_rgba(11,19,36,0.12)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B1324]/10 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {redirecting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-ink-secondary" aria-hidden="true" />
            <span>Đang chuyển hướng tới Google...</span>
          </>
        ) : (
          <>
            <GoogleLogoIcon />
            <span>{label}</span>
          </>
        )}
      </button>
    </div>
  );
};

export default GoogleSignInButton;
