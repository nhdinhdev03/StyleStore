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
      style={{
        minHeight: "100dvh",
        backgroundColor: "#ffffff",
        color: "#18181b",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "48px 24px 28px",
        fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
      }}
    >
      <main
        style={{
          width: "100%",
          maxWidth: 720,
          margin: "8vh auto 0",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: 13,
            fontWeight: 600,
            color: "#52525b",
            marginBottom: 14,
            letterSpacing: "0.02em",
          }}
        >
          <ShieldCheck size={17} strokeWidth={2} color="#16a34a" />
          <span>StyleStore · {hostLabel}</span>
        </div>

        <h1
          style={{
            fontSize: "clamp(1.65rem, 3.2vw, 2.25rem)",
            fontWeight: 700,
            lineHeight: 1.25,
            margin: "0 0 12px",
            color: "#09090b",
            fontFamily: "'Plus Jakarta Sans', 'Be Vietnam Pro', sans-serif",
          }}
        >
          Thực hiện xác minh bảo mật
        </h1>

        <p
          style={{
            fontSize: "0.98rem",
            lineHeight: 1.6,
            color: "#3f3f46",
            margin: "0 0 28px",
            maxWidth: 620,
          }}
        >
          Trang web này sử dụng dịch vụ bảo mật để chống bot độc hại. Trang này
          hiển thị trong khi trang web xác minh bạn không phải là bot.
        </p>

        <div style={{ minHeight: 72, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
          {phase === "checking" || (phase === "challenge" && !widgetReady && !errorMsg) ? (
            <div
              style={{
                width: 300,
                maxWidth: "100%",
                height: 65,
                border: "1px solid #e4e4e7",
                borderRadius: 4,
                backgroundColor: "#fafafa",
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "0 16px",
                fontSize: 14,
                color: "#27272a",
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  border: "2.5px solid #e4e4e7",
                  borderTopColor: "#16a34a",
                  borderRadius: "50%",
                  display: "inline-block",
                  animation: "spin 0.8s linear infinite",
                  flexShrink: 0,
                }}
              />
              <span>Đang xác minh...</span>
            </div>
          ) : null}

          <div
            ref={containerRef}
            style={{
              minHeight: phase === "challenge" ? 65 : 0,
              visibility: phase === "challenge" ? "visible" : "hidden",
            }}
          />

          {verifying && (
            <div style={{ fontSize: 13.5, color: "#15803d", fontWeight: 500 }}>
              Đang xác thực kết quả bảo mật với máy chủ...
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
                borderRadius: 8,
                border: "1px solid #fecaca",
                backgroundColor: "#fef2f2",
                color: "#991b1b",
                fontSize: 13.5,
                maxWidth: 460,
              }}
            >
              <span style={{ flex: 1, minWidth: 200 }}>{errorMsg}</span>
              <button
                type="button"
                onClick={resetWidget}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "1px solid #fca5a5",
                  backgroundColor: "#ffffff",
                  color: "#991b1b",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <RefreshCw size={14} />
                Thử lại
              </button>
            </div>
          )}
        </div>
      </main>

      <footer
        style={{
          width: "100%",
          maxWidth: 720,
          margin: "48px auto 0",
          paddingTop: 16,
          borderTop: "1px solid #f4f4f5",
          fontSize: 12,
          color: "#71717a",
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <span>Bảo vệ chống spam &amp; bot tự động · Phiên xác minh có hiệu lực 30 phút</span>
        <span>Hiệu suất &amp; bảo mật bởi Cloudflare Turnstile</span>
      </footer>
    </div>
  );
};

export default SecurityGate;
