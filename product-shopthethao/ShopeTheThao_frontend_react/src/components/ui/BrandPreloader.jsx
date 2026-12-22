import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";

// Skip global intro on OAuth2 callback so token exchange runs immediately
// (OAuth2RedirectHandler renders LoadingState fullPage using ArchitecturalLoaderView)
const SKIP_PREFIXES = ["/oauth2/redirect"];

// Snappy, zero-delay global pacing — single continuous GPU split-shutter reveal
export const INTRO_CONFIG = {
  loadMs: 1150,     // Fluid 120fps liquid-cut & odometer sweep (000 -> 100)
  exitMs: 560,      // Immediate dual-blade horizon split reveal (0ms stall)
  boostFactor: 2.6, // Hold pointer / Space turbo multiplier
};

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const DRUM_STEP_EM = 1.2;

// Razor-sharp Swiss-athletic dual-blade italic "S" monogram (centered at 120, 120)
const MONOGRAM_PATHS = [
  "M 95 52 L 177 52 L 165 76 L 107 76 L 99 92 L 149 92 L 137 116 L 63 116 Z",
  "M 145 188 L 63 188 L 75 164 L 133 164 L 141 148 L 91 148 L 103 124 L 177 124 Z",
];

const STATUS_STAGES = [
  "01 · KHỞI TẠO KHÔNG GIAN",
  "02 · ĐỒNG BỘ BỘ SƯU TẬP",
  "03 · SẴN SÀNG TRẢI NGHIỆM",
];

const OdometerDrum = React.memo(({ innerRef }) => (
  <span className="ss-odometer-viewport" aria-hidden="true">
    <span ref={innerRef} className="ss-odometer-drum">
      {DIGITS.map((d, idx) => (
        <span
          key={idx}
          className="block shrink-0 h-[1.2em] leading-[1.2em] text-center"
        >
          {d}
        </span>
      ))}
    </span>
  </span>
));

/** Continuous smooth mechanical roll so digits stay razor crisp between ticks */
function smoothDigitPos(value, place) {
  const scaled = value / place;
  const intPart = Math.floor(scaled);
  const frac = scaled - intPart;
  if (place === 1) {
    const rolled = frac < 0.68 ? 0 : Math.pow((frac - 0.68) / 0.32, 2);
    return (intPart % 10) + rolled;
  }
  const windowStart = place === 10 ? 0.91 : 0.982;
  const rolled =
    frac < windowStart
      ? 0
      : Math.pow((frac - windowStart) / (1 - windowStart), 2);
  return (intPart % 10) + rolled;
}

/**
 * Pure GPU compositor updates driven directly inside rAF:
 * ONLY touches transform, clip-path, opacity & textContent (zero SVG geometry reflows,
 * zero React re-renders from 000 -> 100).
 */
function applyVisualProgress(refs, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const value = clamped * 100;
  const pctStr = value.toFixed(2);
  const remStr = (100 - value).toFixed(2);

  // 1. Edge-to-edge top crimson laser progress bar
  if (refs.topBar.current) {
    refs.topBar.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
  }

  // 2. Center horizon split-seam trace (pre-armed at 100% for zero-delay curtain split)
  if (refs.seamLine.current) {
    refs.seamLine.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
    refs.seamLine.current.style.opacity = (0.28 + clamped * 0.72).toFixed(3);
  }

  // 3. Ambient obsidian studio glow breathing smoothly with progress
  if (refs.glow.current) {
    const glowScale = 0.86 + clamped * 0.28;
    refs.glow.current.style.transform = `translate3d(-50%, -50%, 0) scale(${glowScale.toFixed(3)})`;
    refs.glow.current.style.opacity = (0.45 + clamped * 0.55).toFixed(3);
  }

  // 4. Liquid bottom-to-top GPU clip-path reveal mapped tightly to S bounds (y: 52..188 / 240 = 21.6%..78.4%)
  const sTopPct = (21.5 + (1 - clamped) * 57).toFixed(2);
  if (refs.monogramFill.current) {
    refs.monogramFill.current.style.clipPath = `inset(${sTopPct}% 0% 0% 0%)`;
  }

  // 5. Crisp crimson kinetic laser scanline aligned pixel-perfectly with the liquid S fill edge
  if (refs.scanLine.current) {
    refs.scanLine.current.style.transform = `translate3d(0, ${sTopPct}%, 0)`;
    refs.scanLine.current.style.opacity =
      clamped > 0.015 && clamped < 0.985 ? "1" : "0";
  }

  // 6. Synchronized left-to-right liquid reveal on editorial STYLESTORE wordmark
  if (refs.wordmarkFill.current) {
    refs.wordmarkFill.current.style.clipPath = `inset(0% ${remStr}% 0% 0%)`;
  }

  // 7. Oversized editorial drum odometer (exact 1.2em step, dead-locked 100 at >= 99.6)
  const locked = value >= 99.6;
  const d0Pos = locked ? 1 : value <= 99 ? 0 : Math.pow(value - 99, 2);
  const d1Pos = locked ? 10 : smoothDigitPos(value, 10);
  const d2Pos = locked ? 10 : smoothDigitPos(value, 1);

  if (refs.digits[0].current) {
    refs.digits[0].current.style.transform = `translate3d(0, -${(
      d0Pos * DRUM_STEP_EM
    ).toFixed(4)}em, 0)`;
  }
  if (refs.digits[1].current) {
    refs.digits[1].current.style.transform = `translate3d(0, -${(
      d1Pos * DRUM_STEP_EM
    ).toFixed(4)}em, 0)`;
  }
  if (refs.digits[2].current) {
    refs.digits[2].current.style.transform = `translate3d(0, -${(
      d2Pos * DRUM_STEP_EM
    ).toFixed(4)}em, 0)`;
  }

  // 8. Live micro status text (only mutates DOM when stage index actually flips)
  if (refs.statusText.current && !refs.baseLabel) {
    const stageIdx = clamped < 0.36 ? 0 : clamped < 0.82 ? 1 : 2;
    if (stageIdx !== refs.lastStageIdx) {
      refs.lastStageIdx = stageIdx;
      refs.statusText.current.textContent = STATUS_STAGES[stageIdx];
    }
  }

  // 9. Accessible progress label update at coarse intervals
  if (refs.root.current) {
    const pct = locked ? 100 : Math.floor(Number(pctStr));
    if (
      pct !== refs.lastAriaPct &&
      (pct === 0 || pct === 100 || pct % 20 === 0)
    ) {
      refs.lastAriaPct = pct;
      refs.root.current.setAttribute(
        "aria-label",
        refs.baseLabel
          ? `${refs.baseLabel} ${pct}%`
          : `Đang tải StyleStore ${pct}%`
      );
    }
  }
}

function shouldStartIntroNow(pathname, search) {
  if (typeof window === "undefined") return false;
  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return false;
  if (SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false;
  return true;
}

/**
 * Shared Flagship Obsidian Split-Shutter Loader View.
 * - Deep matte obsidian (#090A0D) with architectural Swiss column hairlines & sharp 0px edges.
 * - Pure GPU liquid clip-path reveal on dual-blade S monogram + STYLESTORE wordmark.
 * - Single-stage zero-delay dual horizontal shutter exit directly exposing the live storefront.
 * - Supports both rAF-driven refs (BrandPreloader) and declarative `progress` prop (LoadingState).
 */
export const ArchitecturalLoaderView = ({
  progress = 0,
  label = "",
  subtitle = "",
  phase = "loading", // "loading" | "exiting"
  stageRef = null,
  visualRefs = null,
  showSkip = false,
  onSkip = null,
  onPointerDown = null,
  onPointerUp = null,
  onPointerCancel = null,
  zIndexClass = "z-[9999]",
}) => {
  // Fallback refs when used declaratively via `progress` prop (e.g. OAuth2RedirectHandler)
  const localRoot = useRef(null);
  const localTopBar = useRef(null);
  const localSeamLine = useRef(null);
  const localGlow = useRef(null);
  const localMonogramFill = useRef(null);
  const localScanLine = useRef(null);
  const localWordmarkFill = useRef(null);
  const localStatusText = useRef(null);
  const localDigit0 = useRef(null);
  const localDigit1 = useRef(null);
  const localDigit2 = useRef(null);

  const localRefsObj = useRef({
    root: localRoot,
    topBar: localTopBar,
    seamLine: localSeamLine,
    glow: localGlow,
    monogramFill: localMonogramFill,
    scanLine: localScanLine,
    wordmarkFill: localWordmarkFill,
    statusText: localStatusText,
    digits: [localDigit0, localDigit1, localDigit2],
    lastAriaPct: -1,
    lastStageIdx: -1,
    baseLabel: label,
  });

  const activeRefs = visualRefs || localRefsObj.current;
  activeRefs.baseLabel = label;

  useEffect(() => {
    if (visualRefs) return;
    applyVisualProgress(activeRefs, Math.max(0, Math.min(1, progress / 100)));
  }, [progress, visualRefs, activeRefs]);

  const isExiting = phase === "exiting";

  const content = (
    <div
      ref={activeRefs.root}
      data-theme="store"
      role="status"
      aria-live="polite"
      aria-label={label || "Đang tải StyleStore"}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={`fixed inset-0 ${zIndexClass} overflow-hidden select-none ${
        isExiting
          ? "ss-shutter-exiting pointer-events-none"
          : "pointer-events-auto"
      }`}
    >
      {/* Top & Bottom Obsidian Architectural Shutter Blades (Single GPU translate3d reveal) */}
      <div className="ss-shutter-panel ss-shutter-top" aria-hidden="true">
        <div className="ss-shutter-edge absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      </div>
      <div className="ss-shutter-panel ss-shutter-bottom" aria-hidden="true">
        <div className="ss-shutter-edge absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E12D39]/75 to-transparent" />
      </div>

      {/* Subtle Ambient Studio Spotlight Glow (fades smoothly with stage) */}
      <div
        aria-hidden="true"
        className="ss-shutter-stage fixed inset-0 pointer-events-none overflow-hidden"
      >
        <div
          ref={activeRefs.glow}
          className="absolute top-1/2 left-1/2 w-[min(92vw,720px)] h-[min(70vh,520px)] pointer-events-none"
          style={{
            transform: "translate3d(-50%, -50%, 0) scale(0.86)",
            opacity: 0.45,
            willChange: "transform, opacity",
            background:
              "radial-gradient(ellipse 62% 54% at 50% 50%, rgba(225, 45, 57, 0.13) 0%, rgba(255, 255, 255, 0.03) 44%, transparent 74%)",
          }}
        />
      </div>

      {/* Top Edge Razor-Thin Crimson Laser Progress Bar */}
      <div
        aria-hidden="true"
        className="ss-shutter-hud ss-shutter-hud-top fixed top-0 inset-x-0 h-[2px] bg-white/[0.06] z-30 pointer-events-none"
      >
        <div
          ref={activeRefs.topBar}
          className="h-full w-full origin-left"
          style={{
            transform: "scaleX(0)",
            willChange: "transform",
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.22) 0%, #FFFFFF 78%, #E12D39 100%)",
          }}
        />
      </div>

      {/* Center Horizon Split Seam (draws center-out during loading, disappears as blades part) */}
      <div
        aria-hidden="true"
        className="ss-shutter-stage fixed inset-x-0 top-1/2 -translate-y-1/2 h-px z-10 pointer-events-none"
      >
        <div
          ref={activeRefs.seamLine}
          className="w-full h-full origin-center"
          style={{
            transform: "scaleX(0)",
            opacity: 0.28,
            willChange: "transform, opacity",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.14) 22%, rgba(225,45,57,0.58) 50%, rgba(255,255,255,0.14) 78%, transparent 100%)",
          }}
        />
      </div>

      {/* Top Editorial HUD Bar */}
      <div className="ss-shutter-hud ss-shutter-hud-top fixed top-5 sm:top-7 inset-x-5 sm:inset-x-9 z-30 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 pointer-events-none">
          <span
            className="w-1.5 h-1.5 bg-[#E12D39] ss-shutter-beacon shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.26em] text-white/55">
            STYLESTORE <span className="text-white/25 mx-1">/</span> 2026
          </span>
        </div>

        {showSkip && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onSkip}
            aria-label="Bỏ qua màn hình chờ"
            className="min-h-[34px] px-3 font-mono text-[10px] uppercase tracking-[0.24em] text-white/55 hover:text-white border border-white/15 hover:border-white/40 bg-white/[0.02] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            Bỏ qua
          </button>
        )}
      </div>

      {/* Center Monolith Stage: Sharp Reticle + Dual-Blade Liquid S Monogram + Editorial Wordmark */}
      <div
        className="ss-shutter-stage fixed inset-0 z-20 flex flex-col items-center justify-center px-6 pointer-events-none"
        style={{ perspective: "1000px" }}
      >
        <div
          ref={stageRef}
          className="flex flex-col items-center"
          style={{ willChange: "transform" }}
        >
          {/* Precision Sharp-Cornered Monogram Chamber */}
          <div className="relative w-[132px] h-[132px] sm:w-[152px] sm:h-[152px] flex items-center justify-center">
            {/* 4 Razor-Sharp Architectural L-Brackets */}
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 w-3.5 h-3.5 border-t border-l border-white/30"
            />
            <span
              aria-hidden="true"
              className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r border-white/30"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l border-white/30"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r border-[#E12D39]/80"
            />

            {/* Layer 1: Etched Wireframe S Monogram */}
            <svg
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              {MONOGRAM_PATHS.map((d, idx) => (
                <path
                  key={`wire-${idx}`}
                  d={d}
                  fill="rgba(255,255,255,0.03)"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.2"
                />
              ))}
            </svg>

            {/* Layer 2: Liquid Pure-White Fill Sweeping Bottom -> Top via GPU clip-path */}
            <svg
              ref={activeRefs.monogramFill}
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
              style={{
                clipPath: "inset(100% 0% 0% 0%)",
                willChange: "clip-path",
              }}
            >
              {MONOGRAM_PATHS.map((d, idx) => (
                <path key={`fill-${idx}`} d={d} fill="#F8F8FA" />
              ))}
            </svg>

            {/* Layer 3: Glowing Crimson Laser Cut Line riding the exact upward liquid edge */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              aria-hidden="true"
            >
              <div
                ref={activeRefs.scanLine}
                className="w-full h-full px-3"
                style={{
                  transform: "translate3d(0, 78.5%, 0)",
                  opacity: 0,
                  willChange: "transform, opacity",
                }}
              >
                <div
                  className="w-full h-[2px]"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 0%, #E12D39 30%, #FF6B73 50%, #E12D39 70%, transparent 100%)",
                    boxShadow: "0 0 12px rgba(225, 45, 57, 0.9)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Synchronized Dual-Layer Editorial Wordmark */}
          <div className="mt-7 flex flex-col items-center">
            <div className="relative inline-block">
              <p className="m-0 font-display text-[17px] sm:text-[21px] font-extrabold uppercase tracking-[0.38em] pl-[0.38em] text-white/15 whitespace-nowrap">
                STYLESTORE
              </p>
              <p
                ref={activeRefs.wordmarkFill}
                aria-hidden="true"
                className="m-0 absolute inset-0 font-display text-[17px] sm:text-[21px] font-extrabold uppercase tracking-[0.38em] pl-[0.38em] text-white whitespace-nowrap"
                style={{
                  clipPath: "inset(0% 100% 0% 0%)",
                  willChange: "clip-path",
                }}
              >
                STYLESTORE
              </p>
            </div>

            <p className="mt-2 m-0 font-mono text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.26em] pl-[0.26em] text-white/45 whitespace-nowrap">
              SPEED &nbsp;·&nbsp; PRECISION &nbsp;·&nbsp; STYLE
            </p>

            {label && (
              <p className="mt-3 m-0 font-mono text-[10.5px] uppercase tracking-[0.18em] text-white/75 text-center">
                {label}
              </p>
            )}
            {subtitle && (
              <p className="mt-1 m-0 text-[11.5px] text-white/50 text-center max-w-xs leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Editorial Telemetry HUD + Oversized Crisp Mechanical Odometer */}
      <div className="ss-shutter-hud ss-shutter-hud-bottom fixed bottom-5 sm:bottom-8 inset-x-5 sm:inset-x-9 z-30 flex items-end justify-between gap-4 pointer-events-none">
        <div className="flex flex-col gap-1 min-w-0">
          <span
            ref={activeRefs.statusText}
            className="font-mono text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.22em] text-white/55 truncate"
          >
            {label || STATUS_STAGES[0]}
          </span>
          <span className="hidden sm:block font-mono text-[9px] uppercase tracking-[0.2em] text-white/40">
            GIỮ CHUỘT / SPACE TĂNG TỐC · ESC BỎ QUA
          </span>
        </div>

        {/* Crisp Oversized Editorial Odometer (000 -> 100%) */}
        <div
          aria-hidden="true"
          className="inline-flex items-baseline font-mono text-[30px] sm:text-[42px] font-light tracking-[-0.02em] text-white tabular-nums leading-none shrink-0"
        >
          <OdometerDrum innerRef={activeRefs.digits[0]} />
          <OdometerDrum innerRef={activeRefs.digits[1]} />
          <OdometerDrum innerRef={activeRefs.digits[2]} />
          <span className="ml-1 text-[11px] sm:text-[13px] font-medium text-[#E12D39] tracking-[0.1em]">
            %
          </span>
        </div>
      </div>
    </div>
  );

  // Portal directly to document.body so ancestor transforms (e.g. .ss-page-enter) never clip fixed inset-0
  if (typeof document !== "undefined" && document.body) {
    return createPortal(content, document.body);
  }
  return content;
};

/**
 * Global zero-delay intro preloader mounted once in App.jsx.
 * - Renders synchronously on frame 0 (no homepage flash before loader).
 * - Zero React state updates from 000 -> 100 (100% imperative GPU rAF).
 * - Immediate single-stage dual-blade split-shutter reveal on completion (0ms stall).
 * - StrictMode-safe, supports ?intro=1 replay, Esc / "Bỏ qua", and hold mouse/Space turbo.
 */
export const BrandPreloader = () => {
  const { pathname, search } = useLocation();

  const [phase, setPhase] = useState(() =>
    shouldStartIntroNow(pathname, search) ? "loading" : "done"
  );
  const [runId, setRunId] = useState(0);

  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const topBarRef = useRef(null);
  const seamLineRef = useRef(null);
  const glowRef = useRef(null);
  const monogramFillRef = useRef(null);
  const scanLineRef = useRef(null);
  const wordmarkFillRef = useRef(null);
  const statusTextRef = useRef(null);
  const digit0Ref = useRef(null);
  const digit1Ref = useRef(null);
  const digit2Ref = useRef(null);

  const visualRefs = useRef({
    root: rootRef,
    topBar: topBarRef,
    seamLine: seamLineRef,
    glow: glowRef,
    monogramFill: monogramFillRef,
    scanLine: scanLineRef,
    wordmarkFill: wordmarkFillRef,
    statusText: statusTextRef,
    digits: [digit0Ref, digit1Ref, digit2Ref],
    lastAriaPct: -1,
    lastStageIdx: -1,
    baseLabel: "",
  });

  const hasMountedOnceRef = useRef(false);
  const tiltRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const boostRef = useRef(false);

  const triggerImmediateExit = useCallback(() => {
    boostRef.current = false;
    tiltRef.current = { x: 0, y: 0, tx: 0, ty: 0 };
    applyVisualProgress(visualRefs.current, 1);
    setPhase((prev) => (prev === "loading" ? "exiting" : prev));
  }, []);

  const handleSkip = useCallback(
    (e) => {
      e?.stopPropagation?.();
      triggerImmediateExit();
    },
    [triggerImmediateExit]
  );

  // Handle explicit ?intro=1 replay on SPA navigation without replaying normal route changes
  useEffect(() => {
    if (!hasMountedOnceRef.current) {
      hasMountedOnceRef.current = true;
      return;
    }
    const params = new URLSearchParams(search);
    if (params.get("intro") === "1" && shouldStartIntroNow(pathname, search)) {
      tiltRef.current = { x: 0, y: 0, tx: 0, ty: 0 };
      boostRef.current = false;
      visualRefs.current.lastAriaPct = -1;
      visualRefs.current.lastStageIdx = -1;
      setRunId((n) => n + 1);
      setPhase("loading");
    }
  }, [pathname, search]);

  // Core 120fps zero-re-render loading loop (StrictMode-safe cleanup & restart)
  useEffect(() => {
    if (phase !== "loading") return undefined;

    let rafId = null;
    let virtualElapsed = 0;
    let lastNow = performance.now();
    let stopped = false;

    visualRefs.current.lastAriaPct = -1;
    visualRefs.current.lastStageIdx = -1;
    applyVisualProgress(visualRefs.current, 0);

    const tick = (now) => {
      if (stopped) return;
      const dt = Math.min(48, Math.max(0, now - lastNow));
      lastNow = now;

      // Subtle damped 3D tilt parallax while moving pointer
      const tObj = tiltRef.current;
      const lerp = 1 - Math.exp(-(dt / 1000) * 10);
      tObj.x += (tObj.tx - tObj.x) * lerp;
      tObj.y += (tObj.ty - tObj.y) * lerp;
      if (stageRef.current) {
        stageRef.current.style.transform = `rotateX(${tObj.x.toFixed(
          2
        )}deg) rotateY(${tObj.y.toFixed(2)}deg)`;
      }

      virtualElapsed += dt * (boostRef.current ? INTRO_CONFIG.boostFactor : 1);
      const rawT = Math.min(1, virtualElapsed / INTRO_CONFIG.loadMs);

      // Snappy athletic expo-out curve: fast ignition, silky acceleration, decisive arrival
      const eased =
        rawT < 0.78
          ? Math.pow(rawT / 0.78, 1.15) * 0.86
          : 0.86 + (1 - Math.pow(1 - (rawT - 0.78) / 0.22, 2.4)) * 0.14;

      applyVisualProgress(visualRefs.current, rawT >= 1 ? 1 : eased);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        // Zero stall — immediately fire GPU split-shutter reveal on this exact completion beat
        if (stageRef.current) {
          stageRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
        }
        setPhase("exiting");
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [phase, runId]);

  // Single clean exit timer matching CSS shutter duration (560ms)
  useEffect(() => {
    if (phase !== "exiting") return undefined;
    const timer = window.setTimeout(() => {
      setPhase("done");
    }, INTRO_CONFIG.exitMs + 20);
    return () => window.clearTimeout(timer);
  }, [phase, runId]);

  // Keep scrollbar locked through exit so removing it never shifts the hero mid-shutter
  useEffect(() => {
    if (phase === "done" || typeof document === "undefined") {
      return undefined;
    }
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Keyboard (Esc skip, hold Space boost) & subtle pointer tilt while loading
  useEffect(() => {
    if (phase !== "loading") return undefined;
    const onKeyDown = (e) => {
      if (e.code === "Escape") {
        handleSkip();
      } else if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        boostRef.current = true;
      }
    };
    const onKeyUp = (e) => {
      if (e.code === "Space") {
        boostRef.current = false;
      }
    };
    const onPointerMove = (e) => {
      const nx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
      const ny = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      tiltRef.current.tx = -ny * 5;
      tiltRef.current.ty = nx * 6.5;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [phase, handleSkip]);

  if (phase === "done") {
    return null;
  }

  return (
    <ArchitecturalLoaderView
      phase={phase}
      stageRef={stageRef}
      visualRefs={visualRefs.current}
      showSkip
      onSkip={handleSkip}
      onPointerDown={() => {
        if (phase === "loading") boostRef.current = true;
      }}
      onPointerUp={() => {
        boostRef.current = false;
      }}
      onPointerCancel={() => {
        boostRef.current = false;
      }}
      zIndexClass="z-[9999]"
    />
  );
};

export default BrandPreloader;
