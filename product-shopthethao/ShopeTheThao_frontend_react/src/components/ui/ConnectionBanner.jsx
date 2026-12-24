import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  RotateCw,
  ServerOff,
  WifiOff,
  X,
} from "lucide-react";
import { networkStatus, useNetworkStatus } from "utils/networkStatus";
import { lockScroll, unlockScroll } from "utils/scrollLock";
import BrandLogo from "./BrandLogo";

const REASON_META = {
  BROWSER_OFFLINE: {
    code: "BROWSER_OFFLINE",
    badge: "Ngoại tuyến",
    title: "Thiết bị đang ngoại tuyến",
    description:
      "Kiểm tra lại kết nối Wi-Fi hoặc dữ liệu di động. StyleStore sẽ tự động khôi phục ngay khi có mạng.",
    icon: WifiOff,
    tone: "danger",
  },
  TIMEOUT: {
    code: "TIMEOUT",
    badge: "Phản hồi chậm",
    title: "Đang kết nối lại máy chủ",
    description:
      "Kết nối đến máy chủ đang mất nhiều thời gian hơn bình thường. Hệ thống đang liên tục kiểm tra lại.",
    icon: Clock,
    tone: "warning",
  },
  HTTP_502: {
    code: "HTTP_502",
    badge: "Gián đoạn",
    title: "Đang khôi phục kết nối",
    description:
      "Máy chủ trung gian tạm thời chưa thể chuyển tiếp yêu cầu. Hệ thống sẽ tự động quay lại sau ít giây.",
    icon: ServerOff,
    tone: "warning",
  },
  HTTP_503: {
    code: "HTTP_503",
    badge: "Đang bảo trì",
    title: "Hệ thống đang tạm bảo trì",
    description:
      "Máy chủ đang được cập nhật hoặc khởi động lại. Mọi dữ liệu giỏ hàng và phiên làm việc vẫn được giữ nguyên.",
    icon: ServerOff,
    tone: "warning",
  },
  HTTP_504: {
    code: "HTTP_504",
    badge: "Phản hồi chậm",
    title: "Máy chủ phản hồi quá lâu",
    description:
      "Đường truyền đang tạm thời quá tải. Hệ thống sẽ tự động thử lại liên tục cho đến khi ổn định.",
    icon: Clock,
    tone: "warning",
  },
  NETWORK_ERROR: {
    code: "NETWORK_ERROR",
    badge: "Mất kết nối",
    title: "Mất kết nối máy chủ",
    description:
      "Không thể liên lạc với hệ thống StyleStore lúc này. Dữ liệu giỏ hàng và phiên làm việc của bạn vẫn an toàn.",
    icon: ServerOff,
    tone: "danger",
  },
};

const TONE_STYLES = {
  danger: {
    glow: "rgba(225, 45, 57, 0.18)",
    secondaryGlow: "rgba(99, 102, 241, 0.08)",
    ring: "rgba(244, 63, 94, 0.32)",
    iconBg: "rgba(225, 45, 57, 0.12)",
    iconBorder: "rgba(251, 113, 133, 0.28)",
    iconColor: "text-rose-300",
    pillBg: "rgba(225, 45, 57, 0.12)",
    pillBorder: "rgba(251, 113, 133, 0.28)",
    pillText: "text-rose-200",
    dot: "bg-rose-400",
    barGradient: "linear-gradient(90deg, #e12d39 0%, #fb7185 100%)",
  },
  warning: {
    glow: "rgba(245, 158, 11, 0.16)",
    secondaryGlow: "rgba(59, 130, 246, 0.08)",
    ring: "rgba(251, 191, 36, 0.30)",
    iconBg: "rgba(245, 158, 11, 0.12)",
    iconBorder: "rgba(252, 211, 77, 0.28)",
    iconColor: "text-amber-300",
    pillBg: "rgba(245, 158, 11, 0.12)",
    pillBorder: "rgba(252, 211, 77, 0.28)",
    pillText: "text-amber-200",
    dot: "bg-amber-400",
    barGradient: "linear-gradient(90deg, #d97706 0%, #fcd34d 100%)",
  },
  checking: {
    glow: "rgba(255, 255, 255, 0.12)",
    secondaryGlow: "rgba(56, 189, 248, 0.12)",
    ring: "rgba(186, 230, 253, 0.34)",
    iconBg: "rgba(255, 255, 255, 0.07)",
    iconBorder: "rgba(255, 255, 255, 0.22)",
    iconColor: "text-sky-200",
    pillBg: "rgba(56, 189, 248, 0.12)",
    pillBorder: "rgba(125, 211, 252, 0.28)",
    pillText: "text-sky-200",
    dot: "bg-sky-300",
    barGradient: "linear-gradient(90deg, rgba(255,255,255,0.2) 0%, #e0f2fe 55%, rgba(255,255,255,0.2) 100%)",
  },
  success: {
    glow: "rgba(16, 185, 129, 0.22)",
    secondaryGlow: "rgba(52, 211, 153, 0.10)",
    ring: "rgba(52, 211, 153, 0.42)",
    iconBg: "rgba(16, 185, 129, 0.14)",
    iconBorder: "rgba(110, 231, 183, 0.36)",
    iconColor: "text-emerald-300",
    pillBg: "rgba(16, 185, 129, 0.14)",
    pillBorder: "rgba(110, 231, 183, 0.36)",
    pillText: "text-emerald-200",
    dot: "bg-emerald-400",
    barGradient: "linear-gradient(90deg, #059669 0%, #6ee7b7 100%)",
  },
};

function getReasonMeta(reason, status) {
  if (reason && REASON_META[reason]) return REASON_META[reason];
  if (reason && /^HTTP_\d+/.test(reason)) {
    return { ...REASON_META.HTTP_503, code: reason };
  }
  if (status === "degraded") return REASON_META.TIMEOUT;
  return REASON_META.NETWORK_ERROR;
}

function formatClockTime(timestamp) {
  if (!timestamp) return "—";
  try {
    return new Date(timestamp).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Silky 60fps progress hairline synced directly to networkStatus auto-retry timestamps.
 * Mutates GPU `transform: scaleX()` without triggering React re-renders per frame.
 */
const RealtimeProgressTrack = ({
  checking,
  isRecovered,
  retryStartedAt,
  retryDurationMs,
  barGradient,
}) => {
  const fillRef = useRef(null);

  useEffect(() => {
    const el = fillRef.current;
    if (!el || checking || isRecovered) return undefined;

    if (!retryStartedAt || !retryDurationMs) {
      el.style.transform = "scaleX(0)";
      return undefined;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      el.style.transform = "scaleX(0.35)";
      return undefined;
    }

    let rafId = null;
    const tick = () => {
      const elapsed = Math.max(0, Date.now() - retryStartedAt);
      const ratio = Math.min(1, elapsed / retryDurationMs);
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [checking, isRecovered, retryStartedAt, retryDurationMs]);

  return (
    <div
      data-keep-round="true"
      aria-hidden="true"
      className="relative w-full h-[3px] rounded-full bg-white/[0.08] overflow-hidden"
    >
      {checking ? (
        <motion.div
          data-keep-round="true"
          className="absolute inset-y-0 w-1/2 rounded-full will-change-transform"
          style={{ background: barGradient }}
          initial={{ x: "-100%" }}
          animate={{ x: "200%" }}
          transition={{
            duration: 1.15,
            ease: [0.4, 0, 0.2, 1],
            repeat: Infinity,
          }}
        />
      ) : isRecovered ? (
        <motion.div
          data-keep-round="true"
          className="h-full w-full origin-left rounded-full"
          style={{ background: barGradient }}
          initial={{ scaleX: 0.4 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />
      ) : (
        <div
          ref={fillRef}
          data-keep-round="true"
          className="h-full w-full origin-left rounded-full will-change-transform"
          style={{ background: barGradient, transform: "scaleX(0)" }}
        />
      )}
    </div>
  );
};

/**
 * Circular radar pulse emblem with smooth GPU sonar waves.
 */
const SignalRadarEmblem = ({ checking, isRecovered, toneStyle, Icon }) => {
  const pulseCount = isRecovered ? 1 : 2;
  const ringDuration = checking ? 1.65 : isRecovered ? 0.9 : 2.8;

  return (
    <div className="relative mb-8 flex items-center justify-center w-28 h-28 sm:w-32 sm:h-32">
      {/* Concentric soft radar rings */}
      {Array.from({ length: pulseCount }).map((_, idx) => (
        <motion.span
          key={`${isRecovered ? "ok" : checking ? "chk" : "idle"}-${idx}`}
          data-keep-round="true"
          aria-hidden="true"
          className="absolute inset-0 rounded-full border will-change-transform pointer-events-none"
          style={{ borderColor: toneStyle.ring }}
          initial={{ scale: 0.62, opacity: 0.7 }}
          animate={{
            scale: isRecovered ? 1.45 : 1.28,
            opacity: 0,
          }}
          transition={{
            duration: ringDuration,
            delay: isRecovered ? 0 : idx * (ringDuration / 2),
            ease: [0.16, 1, 0.3, 1],
            repeat: isRecovered ? 0 : Infinity,
          }}
        />
      ))}

      {/* Subtle ambient disc glow */}
      <span
        data-keep-round="true"
        aria-hidden="true"
        className="absolute inset-3 rounded-full blur-xl opacity-55 transition-colors duration-500 pointer-events-none"
        style={{ backgroundColor: toneStyle.glow }}
      />

      {/* Orbital progress arc when probing */}
      {checking && (
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] pointer-events-none"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, ease: "linear", repeat: Infinity }}
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="rgba(186,230,253,0.45)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="68 225"
          />
        </motion.svg>
      )}

      {/* Primary circular glass core */}
      <div
        data-keep-round="true"
        className="relative w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-full border flex items-center justify-center backdrop-blur-xl transition-colors duration-500 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.8)]"
        style={{
          backgroundColor: toneStyle.iconBg,
          borderColor: toneStyle.iconBorder,
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isRecovered ? "recovered" : checking ? "checking" : Icon.displayName || "offline"}
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.72 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center justify-center"
          >
            {isRecovered ? (
              <CheckCircle2
                className={`w-8 h-8 sm:w-9 sm:h-9 ${toneStyle.iconColor}`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : checking ? (
              <RefreshCw
                className={`w-7 h-7 sm:w-8 sm:h-8 ${toneStyle.iconColor} motion-safe:animate-spin`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <Icon
                className={`w-7 h-7 sm:w-8 sm:h-8 ${toneStyle.iconColor}`}
                strokeWidth={1.65}
                aria-hidden="true"
              />
            )}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
};

const FullScreenOfflineOverlay = ({
  variant,
  status,
  reason,
  checking,
  isRecovered,
  retryInSec,
  retryStartedAt,
  retryDurationMs,
  disconnectedAt,
  failureCount,
  lastCheckedAt,
  lastLatencyMs,
  onRetry,
}) => {
  const isAdmin = variant === "admin";
  const meta = getReasonMeta(reason, status);
  const toneKey = isRecovered
    ? "success"
    : checking
    ? "checking"
    : meta.tone;
  const toneStyle = TONE_STYLES[toneKey];

  const [elapsedMs, setElapsedMs] = useState(() =>
    disconnectedAt ? Math.max(0, Date.now() - disconnectedAt) : 0
  );

  // Live elapsed downtime clock (1s tick, tabular-nums, zero CLS)
  useEffect(() => {
    if (isRecovered || !disconnectedAt) return undefined;
    const update = () => setElapsedMs(Math.max(0, Date.now() - disconnectedAt));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [disconnectedAt, isRecovered]);

  // Lock page scroll while full-screen overlay is visible
  useEffect(() => {
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, []);

  const badgeLabel = isRecovered
    ? "Đã khôi phục"
    : checking
    ? "Đang kiểm tra"
    : meta.badge;

  const heading = isRecovered ? "Đã kết nối lại máy chủ" : meta.title;
  const description = isRecovered
    ? typeof lastLatencyMs === "number"
      ? `Hệ thống đã hoạt động trở lại bình thường (${lastLatencyMs} ms). Đang mở lại trang...`
      : "Hệ thống đã hoạt động trở lại bình thường. Đang mở lại trang..."
    : meta.description;

  const livePhaseText = isRecovered
    ? typeof lastLatencyMs === "number"
      ? `Khôi phục hoàn tất · ${lastLatencyMs} ms`
      : "Khôi phục hoàn tất"
    : checking
    ? "Đang gửi tín hiệu kiểm tra máy chủ..."
    : reason === "BROWSER_OFFLINE"
    ? "Đang chờ kết nối mạng từ thiết bị..."
    : retryInSec > 0
    ? `Tự động kết nối lại sau ${retryInSec} giây`
    : "Đang chuẩn bị thử kết nối lại...";

  const overlayContent = (
    <motion.div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ss-offline-title"
      aria-describedby="ss-offline-desc"
      data-theme={isAdmin ? "admin" : "store"}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-0 z-[9500] flex flex-col justify-between overflow-y-auto overscroll-contain text-white ${
        isAdmin ? "bg-[#070C18]" : "bg-[#08090C]"
      }`}
    >
      {/* Smooth layered atmospheric glow — zero grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <motion.div
          className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[min(92vw,760px)] h-[min(92vw,760px)] rounded-full blur-[90px] will-change-transform"
          data-keep-round="true"
          animate={{
            backgroundColor: toneStyle.glow,
            scale: checking ? [1, 1.08, 1] : isRecovered ? 1.18 : [1, 1.05, 1],
            opacity: isRecovered ? 0.95 : [0.75, 0.95, 0.75],
          }}
          transition={{
            backgroundColor: { duration: 0.55, ease: "easeOut" },
            scale: isRecovered
              ? { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
              : { duration: checking ? 2.4 : 6.2, ease: "easeInOut", repeat: Infinity },
            opacity: isRecovered
              ? { duration: 0.45 }
              : { duration: checking ? 2.4 : 6.2, ease: "easeInOut", repeat: Infinity },
          }}
        />
        <div
          data-keep-round="true"
          className="absolute -right-[14%] -bottom-[18%] w-[min(70vw,540px)] h-[min(70vw,540px)] rounded-full blur-[110px] transition-colors duration-700"
          style={{ backgroundColor: toneStyle.secondaryGlow }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 85% 75% at 50% 45%, transparent 32%, rgba(0,0,0,0.48) 100%)",
          }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 pt-[max(1.25rem,env(safe-area-inset-top,0px))] pb-3 flex items-center justify-between gap-3">
        <BrandLogo
          size="sm"
          variant="dark"
          compactMobile
          subtitle={isAdmin ? "ADMIN CONSOLE" : "FLAGSHIP STORE"}
        />

        <span
          data-keep-round="true"
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-medium tracking-[0.04em] backdrop-blur-md transition-colors duration-500 shrink-0 ${toneStyle.pillText}`}
          style={{
            backgroundColor: toneStyle.pillBg,
            borderColor: toneStyle.pillBorder,
          }}
        >
          <span
            data-keep-round="true"
            className="relative flex h-2 w-2 shrink-0"
            aria-hidden="true"
          >
            {!isRecovered && (
              <span
                data-keep-round="true"
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 motion-safe:animate-ping ${toneStyle.dot}`}
              />
            )}
            <span
              data-keep-round="true"
              className={`relative inline-flex h-2 w-2 rounded-full transition-colors duration-500 ${toneStyle.dot}`}
            />
          </span>
          <span>{badgeLabel}</span>
        </span>
      </header>

      {/* Main Centered Recovery Stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 py-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.99 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[500px] flex flex-col items-center text-center"
        >
          <SignalRadarEmblem
            checking={checking}
            isRecovered={isRecovered}
            toneStyle={toneStyle}
            Icon={meta.icon}
          />

          {/* Headline */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={heading}
              id="ss-offline-title"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="m-0 font-display font-extrabold tracking-[-0.03em] leading-[1.12] text-white"
              style={{
                fontSize: "clamp(1.65rem, 4.4vw, 2.35rem)",
                textWrap: "balance",
              }}
            >
              {heading}
            </motion.h1>
          </AnimatePresence>

          {/* Description */}
          <p
            id="ss-offline-desc"
            className="mt-3.5 mb-0 max-w-[44ch] text-sm sm:text-[15px] leading-[1.6] text-white/70"
          >
            {description}
          </p>

          {/* Unified Realtime Connection Card */}
          <div
            data-keep-round="true"
            className="mt-8 w-full rounded-2xl border border-white/[0.09] bg-white/[0.035] backdrop-blur-xl px-5 py-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.7)] text-left"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  data-keep-round="true"
                  className={`w-2 h-2 rounded-full shrink-0 transition-colors duration-500 ${
                    checking ? "motion-safe:animate-pulse" : ""
                  } ${toneStyle.dot}`}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-[13px] font-medium text-white/90 truncate tabular-nums">
                  {livePhaseText}
                </span>
              </div>

              {!isRecovered && (
                <span
                  className="text-[11px] font-mono font-medium text-white/60 tabular-nums shrink-0"
                  title="Thời gian gián đoạn"
                >
                  {formatDuration(elapsedMs)}
                </span>
              )}
            </div>

            <RealtimeProgressTrack
              checking={checking}
              isRecovered={isRecovered}
              retryStartedAt={retryStartedAt}
              retryDurationMs={retryDurationMs}
              barGradient={toneStyle.barGradient}
            />

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-white/60 tabular-nums">
              <span className="font-mono uppercase tracking-[0.08em]">
                {meta.code}
              </span>
              <div className="flex items-center gap-3 font-mono">
                <span>Lần #{Math.max(1, failureCount)}</span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span>{formatClockTime(lastCheckedAt)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {!isRecovered && (
            <div className="mt-7 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <motion.button
                type="button"
                data-keep-round="true"
                disabled={checking}
                onClick={onRetry}
                whileTap={checking ? undefined : { scale: 0.98 }}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full bg-white text-[#0A0C10] hover:bg-white/92 text-sm font-semibold tracking-[0.01em] border-0 transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed shadow-[0_12px_32px_-12px_rgba(255,255,255,0.28)]"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${
                    checking ? "motion-safe:animate-spin" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{checking ? "Đang kết nối..." : "Kết nối lại ngay"}</span>
              </motion.button>

              <motion.button
                type="button"
                data-keep-round="true"
                onClick={() => window.location.reload()}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-white/[0.05] hover:bg-white/[0.11] text-white/90 border border-white/15 text-sm font-medium transition-colors cursor-pointer shrink-0"
              >
                <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Tải lại trang</span>
              </motion.button>
            </div>
          )}
        </motion.div>
      </main>

      {/* Calm minimal footer — zero dismiss / hide control */}
      <footer className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] text-center">
        <p className="m-0 text-xs text-white/55 tracking-[0.01em]">
          Hệ thống tự động khôi phục ngay khi kết nối máy chủ ổn định trở lại.
        </p>
      </footer>
    </motion.div>
  );

  return overlayContent;
};

/**
 * Full-screen silky realtime recovery screen when the backend server is
 * unreachable or persistently unavailable, with smooth emerald morph exit
 * on recovery and calm compact indicators for transient degraded states.
 */
export const ConnectionBanner = ({ variant = "store" }) => {
  const {
    status,
    reason,
    checking,
    justReconnected,
    dismissed,
    retryInSec,
    retryStartedAt,
    retryDurationMs,
    disconnectedAt,
    failureCount,
    lastCheckedAt,
    lastLatencyMs,
  } = useNetworkStatus();
  const isAdmin = variant === "admin";
  const handleRetry = useCallback(() => networkStatus.probeNow({ force: true }), []);

  // Preserve the full-screen overlay briefly in "recovered" emerald state for a silky exit handoff
  const isFullScreenActive =
    status === "offline" || (status === "degraded" && failureCount >= 2);
  const [holdRecovered, setHoldRecovered] = useState(false);
  const prevFullScreenRef = useRef(false);

  useEffect(() => {
    if (isFullScreenActive) {
      prevFullScreenRef.current = true;
      setHoldRecovered(false);
      return undefined;
    }

    if (prevFullScreenRef.current && status === "online") {
      prevFullScreenRef.current = false;
      setHoldRecovered(true);
      const timer = window.setTimeout(() => {
        setHoldRecovered(false);
      }, 900);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [isFullScreenActive, status]);

  const showFullScreen = isFullScreenActive || holdRecovered;

  // Compact reconnected toast ONLY when recovering from transient degraded strip (not after full-screen morph)
  if (!showFullScreen && justReconnected && status === "online") {
    const latencyLabel =
      isAdmin && typeof lastLatencyMs === "number" ? ` (${lastLatencyMs} ms)` : "";

    if (!isAdmin) {
      return (
        <div
          role="status"
          aria-live="polite"
          data-keep-round="true"
          className="fixed top-[calc(var(--ss-header-height,56px)+var(--ss-topbar-height,0px)+8px+env(safe-area-inset-top,0px))] right-3 lg:top-auto lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:right-6 z-[1090] max-w-[min(320px,calc(100vw-1.5rem))] rounded-full border border-emerald-400/35 bg-[#064E3B]/95 backdrop-blur-md text-white px-4 py-2 shadow-ss-lg flex items-center gap-2 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>Đã kết nối lại với máy chủ.</span>
        </div>
      );
    }
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full shrink-0 border-b border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] px-4 sm:px-6"
      >
        <div className="max-w-[1600px] mx-auto py-1.5 flex items-center justify-center gap-2 text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Đã kết nối lại với máy chủ{latencyLabel}.</span>
        </div>
      </div>
    );
  }

  const fullScreenPortal = (
    <AnimatePresence>
      {showFullScreen && (
        <FullScreenOfflineOverlay
          key="ss-offline-fullscreen"
          variant={variant}
          status={status}
          reason={reason}
          checking={checking}
          isRecovered={holdRecovered && status === "online"}
          retryInSec={retryInSec}
          retryStartedAt={retryStartedAt}
          retryDurationMs={retryDurationMs}
          disconnectedAt={disconnectedAt}
          failureCount={failureCount}
          lastCheckedAt={lastCheckedAt}
          lastLatencyMs={lastLatencyMs}
          onRetry={handleRetry}
        />
      )}
    </AnimatePresence>
  );

  return (
    <>
      {typeof document !== "undefined" && document.body
        ? createPortal(fullScreenPortal, document.body)
        : fullScreenPortal}

      {/* Transient single-timeout / degraded strip before escalating to full-screen */}
      {!showFullScreen && status === "degraded" && !dismissed && (
        isAdmin ? (
          <div
            role="status"
            aria-live="polite"
            className="w-full shrink-0 border-b border-amber-200 bg-amber-50/90 text-amber-950 px-4 sm:px-6"
          >
            <div className="max-w-[1600px] mx-auto py-2 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                {checking ? (
                  <Loader2
                    className="w-3.5 h-3.5 shrink-0 motion-safe:animate-spin text-amber-700"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="w-2 h-2 rounded-full shrink-0 bg-amber-500 motion-safe:animate-pulse"
                    aria-hidden="true"
                  />
                )}
                <span className="font-medium truncate tabular-nums">
                  {checking
                    ? "Đang kiểm tra kết nối..."
                    : retryInSec > 0
                    ? `Máy chủ phản hồi chậm · Tự động thử lại ${retryInSec}s`
                    : "Máy chủ phản hồi chậm"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={checking}
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 min-h-[28px] px-2.5 text-[11px] font-semibold rounded-md bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${checking ? "motion-safe:animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Thử lại
                </button>
                <button
                  type="button"
                  onClick={() => networkStatus.dismissBanner()}
                  aria-label="Đóng thông báo"
                  className="w-6 h-6 inline-flex items-center justify-center rounded-md bg-transparent border-0 text-amber-700 hover:text-amber-950 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            data-keep-round="true"
            className="fixed top-[calc(var(--ss-header-height,56px)+var(--ss-topbar-height,0px)+8px+env(safe-area-inset-top,0px))] right-3 lg:top-auto lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:right-6 z-[1090] max-w-[min(360px,calc(100vw-1.5rem))] rounded-full border border-white/15 bg-[#08090C]/92 backdrop-blur-xl text-white pl-3.5 pr-1.5 py-1.5 shadow-ss-lg"
          >
            <div className="flex items-center gap-2.5 text-xs">
              {checking ? (
                <Loader2
                  className="w-3.5 h-3.5 shrink-0 motion-safe:animate-spin text-sky-300"
                  aria-hidden="true"
                />
              ) : (
                <span
                  data-keep-round="true"
                  className="w-2 h-2 rounded-full shrink-0 bg-amber-400 motion-safe:animate-pulse"
                  aria-hidden="true"
                />
              )}
              <span className="font-medium tracking-wide text-white/95 truncate tabular-nums">
                {checking
                  ? "Đang kiểm tra kết nối..."
                  : retryInSec > 0
                  ? `Phản hồi chậm · ${retryInSec}s`
                  : "Máy chủ phản hồi chậm"}
              </span>
              <button
                type="button"
                data-keep-round="true"
                disabled={checking}
                onClick={handleRetry}
                aria-label="Thử kết nối lại với máy chủ"
                title="Thử kết nối lại"
                className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white border-0 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${checking ? "motion-safe:animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        )
      )}
    </>
  );
};

export default ConnectionBanner;
