import React, { useEffect, useRef, useState, useCallback } from "react";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { API_BASE_URL, TURNSTILE_SITE_KEY } from "config/env";
import { BrandLogo } from "components/ui";

const STORAGE_KEY = "ss_human_clearance";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const BYPASS_PATHS = ["/oauth2/redirect"];
const SCRIPT_TIMEOUT_MS = 10000;
const FETCH_TIMEOUT_MS = 8000;
const SLOW_HINT_DELAY_MS = 6000;

let turnstileScriptPromise = null;

function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

function loadTurnstileScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }
  if (window.turnstile && typeof window.turnstile.render === "function") {
    return Promise.resolve(window.turnstile);
  }
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finishResolve = (api) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      resolve(api);
    };
    const finishReject = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      turnstileScriptPromise = null;
      reject(err);
    };

    const timeoutId = setTimeout(() => {
      finishReject(
        new Error(
          "Tải tiện ích xác minh Cloudflare quá lâu. Vui lòng kiểm tra mạng hoặc tắt trình chặn quảng cáo và thử lại.",
        ),
      );
    }, SCRIPT_TIMEOUT_MS);

    const existing = document.querySelector(
      `script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]`,
    );
    if (existing) {
      if (window.turnstile && typeof window.turnstile.render === "function") {
        finishResolve(window.turnstile);
        return;
      }
      if (existing.dataset.ssFailed === "1") {
        existing.remove();
      } else {
        existing.addEventListener(
          "load",
          () => {
            if (window.turnstile && typeof window.turnstile.render === "function") {
              finishResolve(window.turnstile);
            } else {
              finishReject(new Error("Cloudflare Turnstile chưa sẵn sàng."));
            }
          },
          { once: true },
        );
        existing.addEventListener(
          "error",
          () => {
            existing.dataset.ssFailed = "1";
            finishReject(new Error("Không thể tải Cloudflare Turnstile."));
          },
          { once: true },
        );
        return;
      }
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.turnstile && typeof window.turnstile.render === "function") {
        finishResolve(window.turnstile);
      } else {
        finishReject(new Error("Cloudflare Turnstile chưa sẵn sàng."));
      }
    };
    script.onerror = () => {
      script.dataset.ssFailed = "1";
      finishReject(
        new Error("Không thể kết nối tới dịch vụ xác minh Cloudflare."),
      );
    };
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

function readCachedClearance() {
  try {
    // Prefer localStorage so 30-min verified sessions persist across tabs; fall back to sessionStorage
    const raw =
      localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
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
    clearClearance();
  } catch {
    // Ignore storage error
  }
  return null;
}

function saveClearance(token, expiresAt) {
  const serialized = JSON.stringify({ token, expiresAt });
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Fallback below
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage error
  }
}

function clearClearance() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}

function formatTurnstileError(code) {
  const raw = code ? String(code) : "";
  if (raw.startsWith("110")) {
    return `Tên miền chưa khớp cấu hình Cloudflare Turnstile (mã ${raw}). Vui lòng kiểm tra Domain allowlist.`;
  }
  if (raw.startsWith("200") || raw.startsWith("300")) {
    return `Trình duyệt hoặc mạng đang chặn quá trình xác minh (mã ${raw}). Vui lòng tắt AdBlock/VPN hoặc bấm Thử lại.`;
  }
  if (raw.startsWith("600")) {
    return `Xác minh bảo mật chưa hoàn tất (mã ${raw}). Vui lòng bấm Thử lại.`;
  }
  return raw
    ? `Không thể hoàn tất xác minh bảo mật (mã ${raw}). Vui lòng thử lại.`
    : "Không thể hoàn tất xác minh bảo mật. Vui lòng thử lại.";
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
  const [isSlow, setIsSlow] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [renderAttempt, setRenderAttempt] = useState(0);
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const handleTokenRef = useRef(null);

  const loadConfig = useCallback(async () => {
    setErrorMsg("");
    setIsSlow(false);

    // Preload Turnstile script in parallel when site key is already known at build time
    if (TURNSTILE_SITE_KEY) {
      loadTurnstileScript().catch(() => {
        // Error surfaced cleanly once challenge phase renders
      });
    }

    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/security/turnstile/config`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
        },
      );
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
      // Silently verify cached clearance token with backend so forged storage is rejected
      fetchWithTimeout(`${API_BASE_URL}/security/turnstile/status`, {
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

  useEffect(() => {
    if (phase === "passed" || errorMsg) {
      setIsSlow(false);
      return;
    }
    const timer = setTimeout(() => setIsSlow(true), SLOW_HINT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase, errorMsg]);

  const resetWidget = useCallback(() => {
    setErrorMsg("");
    setVerifying(false);
    setIsSlow(false);
    if (window.turnstile && widgetIdRef.current !== null) {
      try {
        window.turnstile.reset(widgetIdRef.current);
        return;
      } catch {
        // Fall through to full re-render
      }
    }
    setRenderAttempt((n) => n + 1);
    loadConfig();
  }, [loadConfig]);

  const handleToken = useCallback(async (token) => {
    setVerifying(true);
    setErrorMsg("");
    setIsSlow(false);
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/security/turnstile/verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ "cf-turnstile-response": token }),
        },
      );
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
    } catch (err) {
      setVerifying(false);
      setErrorMsg(
        err?.name === "AbortError"
          ? "Máy chủ xác minh phản hồi chậm. Vui lòng bấm Thử lại."
          : "Không thể gửi xác minh tới máy chủ. Vui lòng thử lại.",
      );
      if (window.turnstile && widgetIdRef.current !== null) {
        window.turnstile.reset(widgetIdRef.current);
      }
    }
  }, []);

  handleTokenRef.current = handleToken;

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
          retry: "auto",
          "retry-interval": 2500,
          "refresh-expired": "auto",
          callback: (token) => handleTokenRef.current?.(token),
          "expired-callback": () => {
            setErrorMsg("Phiên xác minh đã hết hạn. Đang làm mới...");
            if (widgetIdRef.current !== null) {
              turnstile.reset(widgetIdRef.current);
            }
          },
          "timeout-callback": () => {
            setIsSlow(false);
            setErrorMsg(
              "Cloudflare xác minh quá thời gian chờ. Vui lòng bấm Thử lại.",
            );
          },
          "error-callback": (errorCode) => {
            setIsSlow(false);
            setErrorMsg(formatTurnstileError(errorCode));
          },
        });
        setWidgetReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setIsSlow(false);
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
  }, [phase, siteKey, action, renderAttempt]);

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
          <div className="mb-6 flex items-center justify-center">
            <BrandLogo size="md" variant="light" />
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

                {isSlow && !verifying && !errorMsg && (
                  <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-xs text-ink-secondary">
                    <span className="flex-1 min-w-[160px]">
                      Xác minh đang lâu hơn bình thường (mạng chậm, VPN hoặc trình chặn quảng cáo có thể gây treo).
                    </span>
                    <button
                      type="button"
                      onClick={resetWidget}
                      className="inline-flex items-center gap-1 rounded-sm border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Tải lại
                    </button>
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
