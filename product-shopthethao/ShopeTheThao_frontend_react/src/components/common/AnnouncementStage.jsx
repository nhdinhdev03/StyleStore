import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  ANNOUNCEMENT_THEMES,
  getPopupSizeConfig,
} from "constants/announcementPresets";
import { BrandLogo } from "components/ui";
import { resolveProductImage } from "components/ui/ProductImage";
import { sanitizeCtaUrl } from "utils/urlSanitizer";

const PARTICLE_SEEDS = [
  { left: "6%", delay: "0s", duration: "6.8s", size: 10, alt: false },
  { left: "16%", delay: "1.4s", duration: "7.8s", size: 8, alt: true },
  { left: "28%", delay: "0.6s", duration: "6.2s", size: 11, alt: false },
  { left: "42%", delay: "2.1s", duration: "8.2s", size: 9, alt: true },
  { left: "56%", delay: "0.9s", duration: "6.9s", size: 10, alt: false },
  { left: "70%", delay: "1.8s", duration: "7.4s", size: 8, alt: true },
  { left: "82%", delay: "0.3s", duration: "6.5s", size: 11, alt: false },
  { left: "92%", delay: "2.5s", duration: "7.9s", size: 9, alt: true },
];

const CLOSE_MESSAGE_TYPES = new Set([
  "ss-announcement-close",
  "SEASONAL_CLOSE",
  "CLOSE",
  "CLOSE_MODAL",
  "ANNOUNCEMENT_CLOSE",
  "close",
]);

const DONT_SHOW_TODAY_TYPES = new Set([
  "ss-announcement-dont-show-today",
  "SEASONAL_DONT_SHOW_TODAY",
  "DONT_SHOW_TODAY",
  "HIDE_TODAY",
]);

const CTA_MESSAGE_TYPES = new Set([
  "ss-announcement-cta",
  "SEASONAL_CTA",
]);

export const hasBuiltInCloseControl = (customHtml = "", customJs = "") => {
  const html = String(customHtml || "");
  const js = String(customJs || "");
  return (
    /\b(?:id|for)\s*=\s*["'](?:btn-close|btn-dismiss|btn-dont-show|tet-toggle|tet-dong|close-btn|closeBtn)["']/i.test(html) ||
    /\bclass\s*=\s*["'][^"']*\b(?:close-btn|btn-close|btn-dismiss|modal-close|popup-close|announcement-close)\b[^"']*["']/i.test(html) ||
    /\bdata-(?:close|dismiss|announcement-close|dont-show-today|hide-today)\b/i.test(html) ||
    /\baria-label\s*=\s*["'][^"']*(?:Đóng|đóng|close)[^"']*["']/i.test(html) ||
    /\b(?:SEASONAL_CLOSE|SEASONAL_DONT_SHOW_TODAY|ss-announcement-close|closeAnnouncement)\b/.test(js) ||
    /closeAnnouncement\s*\(/i.test(html)
  );
};

const sanitizeHtmlClient = (raw = "") =>
  String(raw || "")
    .replace(/<\s*(iframe|object|embed|applet|base|meta)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(iframe|object|embed|applet|base|meta)\b[^>]*\/?>/gi, "")
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "");

const buildCustomSrcDoc = (customHtml, customCss, customJs, isFullViewport = false) => {
  const safeHtml = sanitizeHtmlClient(customHtml);
  const safeCss = String(customCss || "").replace(/<\/style/gi, "<\\/style");
  const safeJs = String(customJs || "").replace(/<\/script/gi, "<\\/script");

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src https: http: data: blob:; media-src https: http:; connect-src 'none'; form-action 'none'; base-uri 'none';" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      ${isFullViewport ? "height: 100%;" : "min-height: 100%;"}
      background: transparent;
      font-family: 'Be Vietnam Pro', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    img { max-width: 100%; height: auto; }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.25); border-radius: 999px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.45); }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
    }
    ${safeCss}
  </style>
</head>
<body>
${safeHtml}
<script>
(function () {
  var closed = false;
  var IS_FULL = ${isFullViewport ? "true" : "false"};

  window.closeAnnouncement = function (hideForToday) {
    if (closed) return;
    closed = true;
    try {
      window.parent.postMessage(
        { type: hideForToday ? "ss-announcement-dont-show-today" : "ss-announcement-close" },
        "*"
      );
    } catch (e) {}
  };

  var DONT_SHOW_SELECTOR = "#btn-dont-show, [data-dont-show-today], [data-hide-today]";
  var CLOSE_CONTROL_SELECTOR =
    'button.close-btn, .close-btn, #btn-close, #btn-dismiss, [data-close], [data-dismiss], [data-announcement-close], [aria-label*="Đóng"], [aria-label*="đóng"], [aria-label*="Close" i]';

  var isElementVisible = function (el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = (el.tagName || "").toUpperCase();
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "META" || tag === "INPUT") {
      return false;
    }
    var style = window.getComputedStyle(el);
    if (!style || style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity || "1") <= 0.02) {
      return false;
    }
    var rect = el.getBoundingClientRect();
    return rect.width > 1 || rect.height > 1;
  };

  var checkIfSelfDismissed = function () {
    if (closed || !document.body) return;
    var children = document.body.children;
    if (!children || children.length === 0) return;
    var anyVisible = false;
    for (var i = 0; i < children.length; i++) {
      if (isElementVisible(children[i])) {
        anyVisible = true;
        break;
      }
    }
    if (!anyVisible) {
      window.closeAnnouncement();
    }
  };

  var scheduleDismissCheck = function () {
    setTimeout(checkIfSelfDismissed, 80);
    setTimeout(checkIfSelfDismissed, 380);
  };

  document.addEventListener("change", scheduleDismissCheck, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setTimeout(function () { window.closeAnnouncement(false); }, 80);
    }
  }, true);
  document.addEventListener("click", function (e) {
    if (IS_FULL && (e.target === document.body || e.target === document.documentElement)) {
      window.closeAnnouncement(false);
      return;
    }
    var targetEl = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (targetEl && typeof targetEl.closest === "function") {
      if (targetEl.closest(DONT_SHOW_SELECTOR)) {
        setTimeout(function () { window.closeAnnouncement(true); }, 140);
        return;
      }
      if (targetEl.closest(CLOSE_CONTROL_SELECTOR)) {
        setTimeout(function () { window.closeAnnouncement(false); }, 140);
        return;
      }
    }
    scheduleDismissCheck();
  }, true);

  if (typeof MutationObserver !== "undefined" && document.body) {
    try {
      new MutationObserver(scheduleDismissCheck).observe(document.body, {
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "aria-hidden"],
        childList: true,
        subtree: true,
      });
    } catch (e) {}
  }

  var reportHeight = function () {
    if (IS_FULL) return;
    try {
      var bodyH = document.body ? document.body.scrollHeight : 0;
      var docH = document.documentElement ? document.documentElement.scrollHeight : 0;
      var h = Math.max(bodyH, docH);
      if (h > 100) {
        window.parent.postMessage({ type: "ss-announcement-height", height: h }, "*");
      }
    } catch (e) {}
  };

  window.addEventListener("load", function () {
    reportHeight();
    setTimeout(reportHeight, 250);
  });

  if (!IS_FULL && typeof ResizeObserver !== "undefined" && document.body) {
    try {
      new ResizeObserver(reportHeight).observe(document.body);
    } catch (e) {}
  }

  try {
    ${safeJs}
  } catch (err) {
    console.warn("[StyleStore Announcement JS]", err);
  }
  setTimeout(reportHeight, 120);
})();
</script>
</body>
</html>`;
};

const DecorativeParticles = ({ effectType }) => {
  if (!effectType || effectType === "NONE") return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <style>{`
        @keyframes ss-holiday-fall {
          0% { transform: translate3d(0, -18px, 0) rotate(0deg); opacity: 0; }
          12% { opacity: 0.85; }
          88% { opacity: 0.78; }
          100% { transform: translate3d(22px, 100vh, 0) rotate(320deg); opacity: 0; }
        }
        @keyframes ss-holiday-twinkle {
          0%, 100% { transform: scale(0.75); opacity: 0.25; }
          50% { transform: scale(1.2); opacity: 0.9; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ss-holiday-particle { animation: none !important; opacity: 0.25 !important; }
        }
      `}</style>
      {PARTICLE_SEEDS.map((p, idx) => {
        if (effectType === "STARS") {
          return (
            <span
              key={idx}
              className="ss-holiday-particle absolute rounded-full"
              style={{
                left: p.left,
                top: `${10 + ((idx * 13) % 72)}%`,
                width: `${Math.max(4, p.size - 4)}px`,
                height: `${Math.max(4, p.size - 4)}px`,
                background: p.alt ? "#FEF08A" : "#FFFFFF",
                boxShadow: "0 0 10px rgba(254, 240, 138, 0.9)",
                animation: `ss-holiday-twinkle ${p.duration} ease-in-out ${p.delay} infinite`,
              }}
            />
          );
        }

        const shapeStyle =
          effectType === "SNOW"
            ? {
                borderRadius: "9999px",
                background: "rgba(255, 255, 255, 0.85)",
                boxShadow: "0 0 6px rgba(255,255,255,0.6)",
              }
            : effectType === "CONFETTI"
            ? {
                borderRadius: "2px",
                background: p.alt ? "#FACC15" : idx % 3 === 0 ? "#FB7185" : "#38BDF8",
              }
            : {
                borderRadius: "80% 0 80% 20%",
                background: p.alt ? "#FDA4AF" : "#FDE047",
              };

        return (
          <span
            key={idx}
            className="ss-holiday-particle absolute"
            style={{
              left: p.left,
              top: "-16px",
              width: `${p.size}px`,
              height: `${p.size}px`,
              ...shapeStyle,
              animation: `ss-holiday-fall ${p.duration} linear ${p.delay} infinite`,
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * Shared WYSIWYG Stage used by BOTH Storefront HolidayAnnouncementModal and Admin Live Preview.
 * Supports full interactive HTML + CSS + JavaScript inside an opaque-origin sandboxed iframe (no allow-same-origin),
 * with transparent canvas support and automatic self-dismissal detection (checkbox toggles, JS hide/remove).
 */
const AnnouncementStage = ({
  announcement,
  onCtaClick = null,
  onRequestClose = null,
  compact = false,
  fullViewport = false,
  iframeHeight = null,
  maxIframeHeight = null,
}) => {
  const iframeRef = useRef(null);
  const mode = String(announcement?.renderMode || "TEMPLATE").toUpperCase();
  const sizeConfig = getPopupSizeConfig(announcement?.popupSize);
  const theme =
    ANNOUNCEMENT_THEMES[String(announcement?.themePreset || "TET").toUpperCase()] ||
    ANNOUNCEMENT_THEMES.TET;

  const initialHeight = compact
    ? Math.min(iframeHeight || 500, 520)
    : iframeHeight || sizeConfig.defaultHeight;
  const [dynamicHeight, setDynamicHeight] = useState(initialHeight);

  useEffect(() => {
    setDynamicHeight(initialHeight);
  }, [initialHeight, announcement?.customHtml, announcement?.customCss, announcement?.customJs]);

  useEffect(() => {
    if (mode !== "CUSTOM_CODE") return undefined;

    const handleMessage = (event) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const data = event.data;
      if (!data) return;

      const isObj = typeof data === "object";
      const msgType = String(
        typeof data === "string" ? data : isObj ? data.type || "" : ""
      ).trim();
      if (!msgType) return;

      if (DONT_SHOW_TODAY_TYPES.has(msgType)) {
        onRequestClose?.(true);
        return;
      }

      if (CLOSE_MESSAGE_TYPES.has(msgType)) {
        onRequestClose?.(false);
        return;
      }

      if (CTA_MESSAGE_TYPES.has(msgType)) {
        // Never trust arbitrary URLs sent via postMessage from sandboxed custom HTML/JS
        const targetUrl = sanitizeCtaUrl(announcement?.ctaUrl || "/products", "/products");
        onCtaClick?.(targetUrl);
        return;
      }

      if (
        !fullViewport &&
        isObj &&
        msgType === "ss-announcement-height" &&
        Number.isFinite(Number(data.height))
      ) {
        const viewportCap =
          maxIframeHeight ||
          (compact
            ? 560
            : typeof window !== "undefined"
            ? Math.round(window.innerHeight * 0.78)
            : 820);
        const minH = compact
          ? 340
          : typeof window !== "undefined"
          ? Math.min(480, Math.round(window.innerHeight * 0.65))
          : 480;
        const nextH = Math.max(minH, Math.min(viewportCap, Math.ceil(Number(data.height))));
        setDynamicHeight(nextH);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [mode, compact, fullViewport, maxIframeHeight, onRequestClose, onCtaClick, announcement?.ctaUrl]);

  const customSrcDoc = useMemo(() => {
    if (mode !== "CUSTOM_CODE") return "";
    return buildCustomSrcDoc(
      announcement?.customHtml,
      announcement?.customCss,
      announcement?.customJs,
      fullViewport
    );
  }, [
    mode,
    announcement?.customHtml,
    announcement?.customCss,
    announcement?.customJs,
    fullViewport,
  ]);

  if (mode === "CUSTOM_CODE") {
    const hasCode = Boolean(String(announcement?.customHtml || "").trim());
    if (!hasCode) {
      return (
        <div className="min-h-[420px] flex flex-col items-center justify-center p-8 text-center bg-surface-subtle text-ink-secondary">
          <Sparkles className="w-8 h-8 text-ink-muted mb-2" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink m-0">Chưa có nội dung HTML / CSS / JS</p>
          <p className="text-xs text-ink-muted mt-1 m-0">
            Nhập code HTML, CSS, JavaScript hoặc bấm &quot;Import file .html&quot; để xem trước trực tiếp tại đây.
          </p>
        </div>
      );
    }

    if (fullViewport) {
      return (
        <div className="w-full h-full bg-transparent overflow-hidden">
          <iframe
            ref={iframeRef}
            title={announcement?.title || announcement?.name || "Thông báo StyleStore"}
            srcDoc={customSrcDoc}
            allowTransparency="true"
            sandbox="allow-scripts allow-popups"
            className="w-full h-full border-0 block bg-transparent"
          />
        </div>
      );
    }

    return (
      <div className="w-full bg-transparent overflow-hidden">
        <iframe
          ref={iframeRef}
          title={announcement?.title || announcement?.name || "Thông báo StyleStore"}
          srcDoc={customSrcDoc}
          allowTransparency="true"
          sandbox="allow-scripts allow-popups"
          className="w-full border-0 block bg-transparent transition-[height] duration-200"
          style={{ height: `${dynamicHeight}px` }}
        />
      </div>
    );
  }

  const imageSrc = announcement?.imageUrl
    ? resolveProductImage(announcement.imageUrl)
    : null;
  const paragraphs = String(announcement?.message || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const isSpacious = !compact && ["LARGE", "XLARGE", "FULLSCREEN"].includes(sizeConfig.value);

  return (
    <div
      className={`relative overflow-hidden ${
        compact ? "p-5 sm:p-6" : isSpacious ? "p-7 sm:p-11" : "p-6 sm:p-9"
      }`}
      style={{
        background: theme.bgStyle,
        color: theme.titleColor,
      }}
    >
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[440px] h-[240px] rounded-full blur-3xl"
        style={{ background: theme.accentGlow }}
        aria-hidden="true"
      />

      <DecorativeParticles effectType={announcement?.effectType} />

      <div
        className={`relative z-10 rounded-xl ${
          compact ? "p-5" : isSpacious ? "p-7 sm:p-10" : "p-6 sm:p-8"
        } text-center flex flex-col items-center`}
        style={{
          border: `1.5px solid ${theme.borderColor}`,
          background: theme.isDark ? "rgba(0, 0, 0, 0.3)" : "rgba(255, 255, 255, 0.88)",
        }}
      >
        <div className="mb-4">
          <BrandLogo
            size={isSpacious ? "md" : "sm"}
            variant={theme.isDark ? "dark" : "light"}
            withText={true}
          />
        </div>

        {announcement?.badgeText && (
          <span
            className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-[10px] sm:text-xs font-mono font-bold uppercase tracking-[0.14em] mb-4"
            style={{
              background: theme.badgeBg,
              color: theme.badgeText,
              border: `1px solid ${theme.borderColor}`,
            }}
          >
            {announcement.badgeText}
          </span>
        )}

        {imageSrc && (
          <div className="w-full max-w-[540px] aspect-[16/9] max-h-[240px] rounded-lg overflow-hidden mb-5 border border-white/15 shadow-md">
            <img
              src={imageSrc}
              alt={announcement?.title || "Sự kiện StyleStore"}
              width={540}
              height={304}
              loading="eager"
              decoding="async"
              className="w-full h-full max-h-[240px] object-cover block"
            />
          </div>
        )}

        <h2
          className={`font-display font-extrabold tracking-tight leading-tight m-0 ${
            compact
              ? "text-xl sm:text-2xl"
              : isSpacious
              ? "text-2xl sm:text-4xl"
              : "text-2xl sm:text-[32px]"
          }`}
          style={{ color: theme.titleColor }}
        >
          {announcement?.title || "Tiêu đề thông báo dịp lễ"}
        </h2>

        {announcement?.subtitle && (
          <p
            className={`font-semibold mt-3 max-w-2xl leading-snug m-0 ${
              isSpacious ? "text-base sm:text-lg" : "text-sm sm:text-base"
            }`}
            style={{ color: theme.subtitleColor }}
          >
            {announcement.subtitle}
          </p>
        )}

        <div
          className="w-20 h-[2px] my-5 rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${theme.borderColor}, transparent)`,
          }}
          aria-hidden="true"
        />

        {paragraphs.length > 0 && (
          <div className="flex flex-col gap-2.5 max-w-2xl mb-7">
            {paragraphs.map((line, i) => (
              <p
                key={i}
                className={`${isSpacious ? "text-sm sm:text-base" : "text-xs sm:text-sm"} leading-relaxed m-0`}
                style={{ color: theme.bodyColor }}
              >
                {line}
              </p>
            ))}
          </div>
        )}

        {announcement?.ctaLabel && (
          <button
            type="button"
            onClick={() => onCtaClick?.(sanitizeCtaUrl(announcement.ctaUrl || "/products", "/products"))}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 sm:px-8 py-2.5 rounded-full text-sm sm:text-base font-bold border-0 shadow-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
            style={{
              background: theme.ctaBg,
              color: theme.ctaText,
            }}
          >
            <span>{announcement.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export default AnnouncementStage;
