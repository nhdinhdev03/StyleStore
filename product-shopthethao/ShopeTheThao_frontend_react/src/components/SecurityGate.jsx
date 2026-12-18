import React, { useEffect, useRef, useState, useCallback } from "react";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { API_BASE_URL, TURNSTILE_SITE_KEY } from "config/env";

const STORAGE_KEY = "ss_human_clearance";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const BYPASS_PATHS = ["/oauth2/redirect"];

let turnstileScriptPromise = null;

function loadTurnstileScript() {
  if (typeof window === "undefined")
    return Promise.reject(new Error("No window"));
  if (window.turnstile && typeof window.turnstile.render === "function") {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(
      `script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(window.turnstile), {
        once: true,
      });
      existing.addEventListener(
        "error",
        () => {
          turnstileScriptPromise = null;
          reject(new Error("Không thể tải Cloudflare Turnstile."));
        },
        { once: true },
      );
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
  const initialCached = useRef(
    shouldBypassPath() ? { bypass: true } : readCachedClearance(),
  );
  const [phase, setPhase] = useState(
    initialCached.current ? "passed" : "checking",
  );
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
        setErrorMsg(
          "Không thể kết nối tới máy chủ StyleStore. Vui lòng kiểm tra kết nối và thử lại.",
        );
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
        data?.message || "Xác minh bảo mật chưa thành công. Vui lòng thử lại.",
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
            setErrorMsg(
              "Không thể hoàn tất xác minh bảo mật. Vui lòng thử lại.",
            );
          },
        });
        setWidgetReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err?.message || "Không thể tải tiện ích xác minh Cloudflare.",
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

  const isLoading =
    phase === "checking" ||
    (phase === "challenge" && !widgetReady && !errorMsg);

  return (
    <div
      data-theme="store"
      className="relative min-h-dvh overflow-hidden bg-canvas text-ink font-sans"
    >
      {/* Decorative background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-48 h-[560px] w-[560px] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in srgb, var(--ss-success) 14%, transparent), transparent)",
        }}
      />

      <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10 sm:px-6">
        <main className="w-full max-w-[460px]">
          {/* Brand */}
          <div className="mb-6 flex items-center justify-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink font-display text-base font-extrabold text-surface">
              S
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight">
              StyleStore
            </span>
          </div>

          <section className="rounded-2xl border border-line bg-surface p-6 shadow-ss-xs sm:p-8">
            {/* Icon + heading */}
            <div className="flex flex-col items-center text-center">
              <span
                className="mb-4 grid h-14 w-14 place-items-center rounded-full"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--ss-success) 12%, transparent)",
                }}
              >
                <ShieldCheck
                  className="h-7 w-7 text-[var(--ss-success)]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </span>

              <h1 className="font-display text-[clamp(1.45rem,3vw,1.75rem)] font-extrabold leading-tight">
                Xác minh bảo mật
              </h1>

              <p className="mt-2 max-w-[360px] text-sm leading-relaxed text-ink-secondary">
                Trang web này sử dụng dịch vụ bảo mật để chống bot độc hại. Chỉ
                mất vài giây để xác minh bạn không phải là bot.
              </p>
            </div>

            {/* Step indicator */}
            <ol className="mt-6 flex items-center justify-center gap-3 text-xs font-semibold">
              <li className="flex items-center gap-1.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] text-surface">
                  1
                </span>
                <span>Xác minh</span>
              </li>
              <li aria-hidden="true" className="h-px w-8 bg-line" />
              <li className="flex items-center gap-1.5 text-ink-muted">
                <span className="grid h-5 w-5 place-items-center rounded-full border border-line text-[10px]">
                  2
                </span>
                <span>Vào cửa hàng</span>
              </li>
            </ol>

            {/* Verification panel */}
            <div className="mt-6 rounded-xl border border-line-subtle bg-canvas p-4 sm:p-5">
              <div className="flex min-h-[72px] flex-col items-center justify-center gap-3">
                {isLoading ? (
                  <div
                    role="status"
                    className="flex items-center gap-3 text-sm text-ink-secondary"
                  >
                    <span
                      className="inline-block h-[18px] w-[18px] shrink-0 animate-spin rounded-full border-2 border-line border-t-[var(--ss-success)]"
                      aria-hidden="true"
                    />
                    <span>Đang xác minh...</span>
                  </div>
                ) : null}

                <div
                  ref={containerRef}
                  className={
                    phase === "challenge"
                      ? "flex min-h-[65px] w-full justify-center"
                      : "h-0 min-h-0 overflow-hidden"
                  }
                />

                {verifying && (
                  <div className="text-sm font-medium text-[var(--ss-success)]">
                    Đang xác thực kết quả bảo mật với máy chủ...
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex w-full flex-wrap items-center gap-3 rounded-lg border border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)] px-3.5 py-3 text-sm text-[var(--ss-danger)]"
                  >
                    <span className="min-w-[180px] flex-1">{errorMsg}</span>
                    <button
                      type="button"
                      onClick={resetWidget}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--ss-danger-border)] bg-surface px-3 py-1.5 text-xs font-semibold text-[var(--ss-danger)] transition-colors hover:bg-[var(--ss-danger-bg)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Thử lại
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Trust footer */}
          <footer className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ss-success)]" />
              Chống spam &amp; bot tự động
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ss-success)]" />
              Phiên có hiệu lực 30 phút
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ss-success)]" />
              Bảo mật bởi Cloudflare Turnstile
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default SecurityGate;
