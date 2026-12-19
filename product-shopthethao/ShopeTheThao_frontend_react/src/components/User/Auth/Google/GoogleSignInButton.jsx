import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import authApi from "api/Admin/Auth/auth";
import { GOOGLE_CLIENT_ID } from "config/env";

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let gisLoadPromise = null;

const loadGoogleIdentityScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Môi trường trình duyệt không khả dụng."));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.google?.accounts?.id) resolve(window.google.accounts.id);
        else reject(new Error("Không thể khởi tạo Google Identity Services."));
      });
      existing.addEventListener("error", () => {
        gisLoadPromise = null;
        reject(new Error("Không thể tải dịch vụ đăng nhập Google. Vui lòng kiểm tra kết nối mạng."));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        gisLoadPromise = null;
        reject(new Error("Không thể khởi tạo Google Identity Services."));
      }
    };
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("Không thể tải dịch vụ đăng nhập Google. Vui lòng kiểm tra kết nối mạng."));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
};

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

const GoogleSignInButton = ({
  mode = "login",
  disabled = false,
  onStart,
  onSuccess,
  onError,
}) => {
  const wrapperRef = useRef(null);
  const gsiContainerRef = useRef(null);
  const callbacksRef = useRef({ onStart, onSuccess, onError });
  callbacksRef.current = { onStart, onSuccess, onError };

  const [clientId, setClientId] = useState(() =>
    isValidClientId(GOOGLE_CLIENT_ID) ? GOOGLE_CLIENT_ID : ""
  );
  const [configChecked, setConfigChecked] = useState(() =>
    isValidClientId(GOOGLE_CLIENT_ID)
  );
  const [gsiReady, setGsiReady] = useState(false);
  const [scriptError, setScriptError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [buttonWidth, setButtonWidth] = useState(360);

  // Resolve Google Client ID from frontend env or backend public config
  useEffect(() => {
    if (isValidClientId(clientId)) {
      setConfigChecked(true);
      return;
    }
    let mounted = true;
    authApi
      .getGoogleConfig()
      .then((cfg) => {
        if (!mounted) return;
        if (cfg?.enabled && isValidClientId(cfg.clientId)) {
          setClientId(cfg.clientId.trim());
        }
      })
      .catch(() => {
        // Keep unconfigured fallback state
      })
      .finally(() => {
        if (mounted) setConfigChecked(true);
      });
    return () => {
      mounted = false;
    };
  }, [clientId]);

  // Track responsive container width for GIS button (Google supports 200..400px)
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return undefined;

    const updateWidth = () => {
      const measured = Math.floor(el.getBoundingClientRect().width || 320);
      setButtonWidth(Math.min(400, Math.max(200, measured - 4)));
    };
    updateWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Initialize & render official Google Identity Services button
  useEffect(() => {
    if (!isValidClientId(clientId) || !gsiContainerRef.current) {
      setGsiReady(false);
      return undefined;
    }

    let cancelled = false;
    setScriptError("");

    loadGoogleIdentityScript()
      .then((googleIdApi) => {
        if (cancelled || !gsiContainerRef.current) return;

        googleIdApi.initialize({
          client_id: clientId,
          context: mode === "register" ? "signup" : "signin",
          ux_mode: "popup",
          cancel_on_tap_outside: true,
          callback: async (response) => {
            const credential = response?.credential;
            if (!credential) {
              callbacksRef.current.onError?.(
                "Bạn đã hủy đăng nhập bằng Google hoặc không nhận được xác thực."
              );
              return;
            }

            if (typeof navigator !== "undefined" && !navigator.onLine) {
              callbacksRef.current.onError?.(
                "Không có kết nối Internet. Vui lòng kiểm tra mạng và thử lại."
              );
              return;
            }

            setVerifying(true);
            callbacksRef.current.onStart?.();
            try {
              const result = await authApi.googleLogin(credential);
              callbacksRef.current.onSuccess?.(result);
            } catch (err) {
              const serverMsg =
                err?.response?.data?.message ||
                (!err?.response
                  ? "Không thể kết nối máy chủ xác thực. Vui lòng kiểm tra kết nối Internet."
                  : "Đăng nhập Google thất bại. Vui lòng thử lại.");
              callbacksRef.current.onError?.(serverMsg);
            } finally {
              setVerifying(false);
            }
          },
        });

        gsiContainerRef.current.innerHTML = "";
        googleIdApi.renderButton(gsiContainerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          locale: "vi",
          width: buttonWidth,
        });
        setGsiReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setGsiReady(false);
        setScriptError(
          err?.message || "Không thể tải dịch vụ đăng nhập Google."
        );
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, mode, buttonWidth]);

  const handleFallbackClick = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      callbacksRef.current.onError?.(
        "Không có kết nối Internet. Vui lòng kiểm tra mạng và thử lại."
      );
      return;
    }
    if (scriptError) {
      callbacksRef.current.onError?.(scriptError);
      return;
    }
    if (configChecked && !isValidClientId(clientId)) {
      callbacksRef.current.onError?.(
        "Đăng nhập Google chưa được cấu hình (thiếu Google Client ID). Vui lòng thiết lập VITE_GOOGLE_CLIENT_ID và GOOGLE_CLIENT_ID."
      );
      return;
    }
  };

  const showOfficialButton =
    isValidClientId(clientId) && !scriptError && !verifying && !disabled;

  return (
    <div ref={wrapperRef} className="w-full flex flex-col items-center">
      {/* Official GIS rendered button container */}
      <div
        ref={gsiContainerRef}
        className={
          showOfficialButton && gsiReady
            ? "w-full max-w-full overflow-hidden flex justify-center min-h-[44px]"
            : "sr-only"
        }
        aria-hidden={!(showOfficialButton && gsiReady)}
      />

      {/* Custom StyleStore button shown while verifying, loading, offline, or before Client ID setup */}
      {(!showOfficialButton || !gsiReady) && (
        <button
          type="button"
          disabled={verifying || disabled}
          onClick={handleFallbackClick}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#D5DDE8] bg-white text-ink text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-[0_1px_2px_rgba(11,19,36,0.04)] transition-all duration-150 hover:bg-[#F8FAFC] hover:border-[#0B1324] hover:shadow-[0_4px_12px_-4px_rgba(11,19,36,0.12)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B1324]/10 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {verifying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-ink-secondary" aria-hidden="true" />
              <span>Đang xác thực với Google...</span>
            </>
          ) : (
            <>
              <GoogleLogoIcon />
              <span>Tiếp tục với Google</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default GoogleSignInButton;
