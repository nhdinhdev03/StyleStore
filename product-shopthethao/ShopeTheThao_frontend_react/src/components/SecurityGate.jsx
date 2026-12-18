import React, { useEffect, useRef, useState, useCallback } from "react";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { API_BASE_URL, TURNSTILE_SITE_KEY } from "config/env";

const STORAGE_KEY = "ss_human_clearance";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const BYPASS_PATHS = ["/oauth2/redirect"];

let turnstileScriptPromise = null;

function loadTurnstileScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.turnstile && typeof window.turnstile.render === "function") {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.turnstile), { once: true });
      existing.addEventListener("error", () => {
        turnstileScriptPromise = null;
        reject(new Error("Không thể tải Cloudflare Turnstile."));
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        turnstileScriptPromise = null;
        reject(new Error("Cloudflare Turnstile chưa sẵn sàng."));
      }
    };
    script.onerror = () => {
      turnstileScriptPromise = null;
      reject(new Error("Không thể kết nối tới dịch vụ xác minh Cloudflare."));
    };
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

function readCachedClearance() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.token === "string" &&
      parsed.token.includes(".") &&
      typeof parsed.expiresAt === "number" &&
      parsed.expiresAt > Date.now() + 5000
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function saveClearance(token, expiresAt) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token, expiresAt }));
  } catch {
    // Ignore storage error
  }
}

function clearClearance() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}

function shouldBypassPath() {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname || "";
  return BYPASS_PATHS.some((prefix) => path.startsWith(prefix));
}

const SecurityGate = ({ children }) => {
  const initialCached = useRef(shouldBypassPath() ? { bypass: true } : readCachedClearance());
  const [phase, setPhase] = useState(initialCached.current ? "passed" : "checking");
  const [siteKey, setSiteKey] = useState(TURNSTILE_SITE_KEY);
  const [action, setAction] = useState("site_entry");
  const [widgetReady, setWidgetReady] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  const loadConfig = useCallback(async () => {
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE_URL}/security/turnstile/config`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        if (TURNSTILE_SITE_KEY) {
          setSiteKey(TURNSTILE_SITE_KEY);
          setPhase("challenge");
          return;
        }
        setPhase("passed");
        return;
      }
      const data = await res.json();
      if (!data?.enabled) {
        setPhase("passed");
        return;
      }
      const resolvedKey = (data.siteKey || TURNSTILE_SITE_KEY || "").trim();
      if (!resolvedKey) {
        setPhase("passed");
        return;
      }
      setSiteKey(resolvedKey);
      setAction(data.action || "site_entry");
      setPhase("challenge");
    } catch {
      if (TURNSTILE_SITE_KEY) {
        setSiteKey(TURNSTILE_SITE_KEY);
        setPhase("challenge");
        setErrorMsg("Không thể kết nối tới máy chủ StyleStore. Vui lòng kiểm tra kết nối và thử lại.");
      } else {
        setPhase("passed");
      }
    }
  }, []);

  useEffect(() => {
    if (shouldBypassPath()) {
      setPhase("passed");
      return;
    }

    const cached = readCachedClearance();
    if (cached) {
      // Silently verify cached clearance token with backend so forged sessionStorage is rejected
      fetch(`${API_BASE_URL}/security/turnstile/status`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "X-Human-Verification": cached.token,
        },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.enabled && !data.verified) {
            clearClearance();
            setPhase("checking");
            loadConfig();
          }
        })
        .catch(() => {
          // Keep session usable if transient network blip
        });
      return;
    }

    loadConfig();
  }, [loadConfig]);

  const resetWidget = useCallback(() => {
    setErrorMsg("");
    setVerifying(false);
    if (window.turnstile && widgetIdRef.current !== null) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // Ignore reset failure
      }
    } else {
      loadConfig();
    }
  }, [loadConfig]);

  const handleToken = useCallback(async (token) => {
    setVerifying(true);
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE_URL}/security/turnstile/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ "cf-turnstile-response": token }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.verified) {
        if (data.clearanceToken && data.expiresAt) {
          saveClearance(data.clearanceToken, data.expiresAt);
        }
        setVerifying(false);
        setPhase("passed");
        return;
      }

      setVerifying(false);
      setErrorMsg(
        data?.message || "Xác minh bảo mật chưa thành công. Vui lòng thử lại."
      );
      if (window.turnstile && widgetIdRef.current !== null) {
        window.turnstile.reset(widgetIdRef.current);
      }
    } catch {
      setVerifying(false);
      setErrorMsg("Không thể gửi xác minh tới máy chủ. Vui lòng thử lại.");
      if (window.turnstile && widgetIdRef.current !== null) {
        window.turnstile.reset(widgetIdRef.current);
      }
    }
  }, []);

  useEffect(() => {
    if (phase !== "challenge" || !siteKey) return;
    let cancelled = false;
    setWidgetReady(false);

    loadTurnstileScript()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;
        if (widgetIdRef.current !== null) {
          try {
            turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore
          }
          widgetIdRef.current = null;
        }
        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme: "light",
          language: "vi",
          size: "normal",
          callback: (token) => handleToken(token),
          "expired-callback": () => {
            setErrorMsg("Phiên xác minh đã hết hạn. Vui lòng xác minh lại.");
            if (widgetIdRef.current !== null) {
              turnstile.reset(widgetIdRef.current);
            }
          },
          "error-callback": () => {
            setErrorMsg("Không thể hoàn tất xác minh bảo mật. Vui lòng thử lại.");
          },
        });
        setWidgetReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err?.message || "Không thể tải tiện ích xác minh Cloudflare."
          );
        }
      });

    return () => {
      cancelled = true;
      if (window.turnstile && widgetIdRef.current !== null) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [phase, siteKey, action, handleToken]);

  if (phase === "passed") {
    return children;
  }

  const hostLabel =
    typeof window !== "undefined" ? window.location.host : "StyleStore";

  return (
    <div
      data-theme="store"
      className="min-h-dvh bg-canvas text-ink flex flex-col justify-between px-6 pt-12 pb-7 font-sans"
    >
      <main className="w-full max-w-[720px] mx-auto mt-[8vh]">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary mb-3.5 tracking-[0.02em]">
          <ShieldCheck className="w-4 h-4 text-[var(--ss-success)]" strokeWidth={2} aria-hidden="true" />
          <span>StyleStore · {hostLabel}</span>
        </div>

        <h1 className="font-display font-extrabold text-ink text-[clamp(1.65rem,3.2vw,2.25rem)] leading-tight mb-3">
          Thực hiện xác minh bảo mật
        </h1>

        <p className="text-sm sm:text-base leading-relaxed text-ink-secondary mb-7 max-w-[620px]">
          Trang web này sử dụng dịch vụ bảo mật để chống bot độc hại. Trang này
          hiển thị trong khi trang web xác minh bạn không phải là bot.
        </p>

        <div className="min-h-[72px] flex flex-col items-start gap-3.5">
          {phase === "checking" || (phase === "challenge" && !widgetReady && !errorMsg) ? (
            <div className="w-[300px] max-w-full h-[65px] border border-line rounded-sm bg-surface flex items-center gap-3 px-4 text-sm text-ink shadow-ss-xs">
              <span
                className="w-[18px] h-[18px] border-2 border-line border-t-[var(--ss-success)] rounded-full inline-block animate-spin shrink-0"
                aria-hidden="true"
              />
              <span>Đang xác minh...</span>
            </div>
          ) : null}

          <div
            ref={containerRef}
            className={phase === "challenge" ? "min-h-[65px] visible" : "min-h-0 invisible"}
          />

          {verifying && (
            <div className="text-sm text-[var(--ss-success)] font-medium">
              Đang xác thực kết quả bảo mật với máy chủ...
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 px-3.5 py-3 rounded-md border border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] text-sm max-w-[460px]"
            >
              <span className="flex-1 min-w-[200px]">{errorMsg}</span>
              <button
                type="button"
                onClick={resetWidget}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[var(--ss-danger-border)] bg-surface text-[var(--ss-danger)] font-semibold text-xs hover:bg-[var(--ss-danger-bg)] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Thử lại
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="w-full max-w-[720px] mx-auto mt-12 pt-4 border-t border-line-subtle text-xs text-ink-muted flex justify-between flex-wrap gap-2">
        <span>Bảo vệ chống spam &amp; bot tự động · Phiên xác minh có hiệu lực 30 phút</span>
        <span>Hiệu suất &amp; bảo mật bởi Cloudflare Turnstile</span>
      </footer>
    </div>
  );
};

export default SecurityGate;
