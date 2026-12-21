import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";

// Skip full intro on OAuth2 callback so token exchange runs immediately
// (OAuth2RedirectHandler renders LoadingState fullPage using the exact same visual)
const SKIP_PREFIXES = ["/oauth2/redirect"];

// Centralized production intro timing — edit here to tune global pacing
export const INTRO_CONFIG = {
  loadMs: 2650,     // Silky 120fps 000 -> 100 scanline & drum odometer sweep
  lockMs: 240,      // Specular highlight pass + crisp frame lock at 100%
  portalMs: 600,    // Pure obsidian (#0A0B0E) aperture expansion
  revealMs: 560,    // Velvet dissolve into live storefront hero
  boostFactor: 2.3, // Hold mouse / Space multiplier
};

const PORTAL_EASE = [0.82, 0, 0.18, 1];
const REVEAL_EASE = [0.22, 1, 0.36, 1];
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

// Precision Swiss-athletic dual-blade italic "S" monogram (exact 1:2 shear, uniform 24px stroke,
// 8px laser-cut central speed channel, centered mathematically at (120, 120)).
const MONOGRAM_PATHS = [
  "M 95 52 L 177 52 L 165 76 L 107 76 L 99 92 L 149 92 L 137 116 L 63 116 Z",
  "M 145 188 L 63 188 L 75 164 L 133 164 L 141 148 L 91 148 L 103 124 L 177 124 Z",
];

// High-density precision CNC scanline shutter blinds (zero seams at 100%)
const BAR_COUNT = 20;
const BAR_Y_START = 48;
const BAR_SPAN = 144;
const BAR_STEP = BAR_SPAN / BAR_COUNT;
const BAR_FULL_H = BAR_STEP + 1.5;

const OdometerDrum = React.memo(({ innerRef }) => (
  <span className="ss-odometer-viewport" aria-hidden="true">
    <span ref={innerRef} className="ss-odometer-drum">
      {DIGITS.map((d, idx) => (
        <span
          key={idx}
          className="block shrink-0 h-[1.4em] leading-[1.4em] text-center"
        >
          {d}
        </span>
      ))}
    </span>
  </span>
));

const CadCross = React.memo(({ innerRef, angle = 0 }) => (
  <svg
    ref={innerRef}
    width="13"
    height="13"
    viewBox="0 0 13 13"
    fill="none"
    aria-hidden="true"
    style={{ transform: `rotate(${angle}deg)`, willChange: "transform" }}
  >
    <line x1="6.5" y1="0.5" x2="6.5" y2="12.5" stroke="#4D4D4A" strokeWidth="1.15" />
    <line x1="0.5" y1="6.5" x2="12.5" y2="6.5" stroke="#4D4D4A" strokeWidth="1.15" />
  </svg>
));

/** Computes continuous smooth drum roll position so digits sit crisp between rolls */
function smoothDigitPos(value, place) {
  const scaled = value / place;
  const intPart = Math.floor(scaled);
  const frac = scaled - intPart;
  if (place === 1) {
    // Ones wheel rolls smoothly across the whole step near the boundary
    const rolled = frac < 0.72 ? 0 : Math.pow((frac - 0.72) / 0.28, 2);
    return (intPart % 10) + rolled;
  }
  // Tens/hundreds snap cleanly in the final 0.12 of a rollover
  const windowStart = place === 10 ? 0.92 : 0.985;
  const rolled = frac < windowStart ? 0 : Math.pow((frac - windowStart) / (1 - windowStart), 2);
  return (intPart % 10) + rolled;
}

/**
 * Imperatively updates every GPU layer of the loader directly from rAF
 * for locked 60/120fps motion with zero React re-renders.
 */
function applyVisualProgress(refs, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const value = clamped * 100;

  // 1. Clockwise hairline frame trace
  if (refs.frameTrace.current) {
    refs.frameTrace.current.style.strokeDashoffset = String(1 - clamped);
  }

  // 2. Leading crimson beacon dot riding the exact perimeter
  if (refs.traceDot.current) {
    let x = 0.75;
    let y = 0.75;
    if (clamped <= 0.25) {
      x = 0.75 + (clamped / 0.25) * 238.5;
      y = 0.75;
    } else if (clamped <= 0.5) {
      x = 239.25;
      y = 0.75 + ((clamped - 0.25) / 0.25) * 238.5;
    } else if (clamped <= 0.75) {
      x = 239.25 - ((clamped - 0.5) / 0.25) * 238.5;
      y = 239.25;
    } else {
      x = 0.75;
      y = 239.25 - ((clamped - 0.75) / 0.25) * 238.5;
    }
    refs.traceDot.current.setAttribute("cx", x.toFixed(2));
    refs.traceDot.current.setAttribute("cy", y.toFixed(2));
    refs.traceDot.current.style.opacity = clamped > 0.005 && clamped < 0.995 ? "1" : "0";
  }

  // 3. Staggered 2-blade CNC scanline blind fill inside precision S monogram
  const bladeFills = [
    Math.max(0, Math.min(1, clamped / 0.72)),
    Math.max(0, Math.min(1, (clamped - 0.18) / 0.74)),
  ];
  for (let b = 0; b < 2; b += 1) {
    const fillPct = bladeFills[b];
    const bars = refs.bars[b];
    for (let i = 0; i < BAR_COUNT; i += 1) {
      const rect = bars[i];
      if (!rect) continue;
      // Top blade sweeps top->bottom; bottom blade sweeps bottom->top for opposing kinetic energy
      const orderIdx = b === 0 ? i : BAR_COUNT - 1 - i;
      const threshold = orderIdx / BAR_COUNT;
      const localP = Math.max(0, Math.min(1, (fillPct - threshold) * BAR_COUNT * 0.78));
      if (localP <= 0.005) {
        rect.style.opacity = "0";
        rect.setAttribute("height", "0");
      } else {
        const h = Math.max(1.1, BAR_FULL_H * localP);
        rect.setAttribute("height", h.toFixed(2));
        rect.style.opacity = (0.28 + localP * 0.72).toFixed(3);
        rect.setAttribute(
          "fill",
          localP < 0.68 && fillPct < 0.995 ? "#E12D39" : "#1B1B1D"
        );
      }
    }
  }

  // 4. Counter-rotating precision '+' corner marks
  const crossRotations = [
    clamped * 225,
    45 + clamped * 180,
    clamped * 165,
    clamped * 270,
  ];
  for (let i = 0; i < 4; i += 1) {
    const node = refs.crosses[i]?.current;
    if (node) {
      node.style.transform = `rotate(${crossRotations[i].toFixed(2)}deg)`;
    }
  }

  // 5. Center-out hairline divider below the frame
  if (refs.hairline.current) {
    refs.hairline.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
  }

  // 6. Smooth mechanical drum odometer (exact em steps, zero sub-pixel drift, dead-locked 100)
  const locked = value >= 99.6;
  const d0Pos = locked ? 1 : value <= 99 ? 0 : Math.pow(value - 99, 2);
  const d1Pos = locked ? 10 : smoothDigitPos(value, 10);
  const d2Pos = locked ? 10 : smoothDigitPos(value, 1);

  if (refs.digits[0].current) {
    refs.digits[0].current.style.transform = `translate3d(0, -${(d0Pos * 1.4).toFixed(4)}em, 0)`;
  }
  if (refs.digits[1].current) {
    refs.digits[1].current.style.transform = `translate3d(0, -${(d1Pos * 1.4).toFixed(4)}em, 0)`;
  }
  if (refs.digits[2].current) {
    refs.digits[2].current.style.transform = `translate3d(0, -${(d2Pos * 1.4).toFixed(4)}em, 0)`;
  }

  // 7. Subtle accessible label sync only at ~10% intervals
  if (refs.root.current) {
    const pct = locked ? 100 : Math.floor(value);
    if (pct !== refs.lastAriaPct && (pct === 0 || pct === 100 || pct % 10 === 0)) {
      refs.lastAriaPct = pct;
      refs.root.current.setAttribute(
        "aria-label",
        refs.baseLabel ? `${refs.baseLabel} ${pct}%` : `Đang tải StyleStore ${pct}%`
      );
    }
  }
}

/**
 * Shared gallery-grade StyleStore minimalist loader canvas.
 * - Warm architectural stone surface (#D4D3CF) with subtle studio vignette & tactile grain.
 * - Razor-sharp dual-blade italic "S" monogram filled by opposing CNC scanlines.
 * - 100% direct rAF GPU updates (zero React re-renders from 000 to 100).
 * - Pure obsidian (#0A0B0E) aperture expansion + velvet dissolve on exit.
 */
export const ArchitecturalLoaderView = ({
  progress = 0,
  label = "",
  subtitle = "",
  phase = "loading", // "loading" | "lock" | "portal" | "reveal"
  stageRef = null,
  visualRefs = null,
  showSkip = false,
  onSkip = null,
  onPointerDown = null,
  onPointerUp = null,
  onPointerCancel = null,
  zIndexClass = "z-[9999]",
}) => {
  const rawId = useId();
  const idPrefix = `ss-s-${rawId.replace(/:/g, "")}`;

  // Internal fallback refs when driven via `progress` prop (e.g. OAuth2RedirectHandler)
  const localRoot = useRef(null);
  const localFrameTrace = useRef(null);
  const localTraceDot = useRef(null);
  const localHairline = useRef(null);
  const localCross0 = useRef(null);
  const localCross1 = useRef(null);
  const localCross2 = useRef(null);
  const localCross3 = useRef(null);
  const localDigit0 = useRef(null);
  const localDigit1 = useRef(null);
  const localDigit2 = useRef(null);
  const localBars = useRef([[], []]);

  const activeRefs = visualRefs || {
    root: localRoot,
    frameTrace: localFrameTrace,
    traceDot: localTraceDot,
    hairline: localHairline,
    crosses: [localCross0, localCross1, localCross2, localCross3],
    digits: [localDigit0, localDigit1, localDigit2],
    bars: localBars.current,
    lastAriaPct: -1,
    baseLabel: label,
  };
  activeRefs.baseLabel = label;

  // Apply progress prop updates imperatively when used without BrandPreloader's rAF loop
  useEffect(() => {
    if (visualRefs) return;
    applyVisualProgress(activeRefs, Math.max(0, Math.min(1, progress / 100)));
  }, [progress, visualRefs]); // eslint-disable-line react-hooks/exhaustive-deps

  const isLock = phase === "lock";
  const isPortal = phase === "portal";
  const isReveal = phase === "reveal";
  const isExiting = isPortal || isReveal;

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
        isExiting ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* Tactile Warm Architectural Stone Backdrop + Studio Radial Light + Micro Film Grain */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{
          duration: 0.14,
          delay: isPortal ? Math.max(0.08, (INTRO_CONFIG.portalMs - 140) / 1000) : 0,
          ease: "linear",
        }}
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 46%, #DEDCD7 0%, #D4D3CF 46%, #C3C2BD 100%)",
        }}
      >
        <div className="absolute inset-0 ss-film-grain opacity-[0.032] pointer-events-none" />
      </motion.div>

      {/* Quiet Top-Right Skip Control */}
      {showSkip && (
        <motion.button
          type="button"
          initial={{ opacity: 0.45 }}
          animate={{ opacity: isExiting ? 0 : 0.48 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.22 }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onSkip}
          aria-label="Bỏ qua màn hình chờ"
          className="fixed top-6 right-7 z-30 min-h-[34px] px-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#2F2F2D] bg-transparent border-0 hover:text-[#0C0D10] transition-opacity cursor-pointer"
        >
          Bỏ qua
        </motion.button>
      )}

      {/* Centered Architectural Aperture + Rotating Registration Marks + Precision Monogram */}
      <div
        className="fixed inset-0 flex flex-col items-center justify-center px-6"
        style={{ perspective: "1200px" }}
      >
        <div
          ref={stageRef}
          className="relative"
          style={{
            transform: isExiting ? "rotateX(0deg) rotateY(0deg)" : undefined,
            transformStyle: "preserve-3d",
            willChange: "transform",
          }}
        >
          {/* Expanding Pure-Black Portal Square (zero 3D behind, pure velvet reveal) */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.99, opacity: 0 }}
            animate={
              isReveal
                ? { scale: 14, opacity: 0 }
                : isPortal
                ? { scale: 14, opacity: 1 }
                : { scale: 0.99, opacity: 0 }
            }
            transition={
              isReveal
                ? {
                    opacity: { duration: INTRO_CONFIG.revealMs / 1000, ease: REVEAL_EASE },
                    scale: { duration: INTRO_CONFIG.revealMs / 1000, ease: REVEAL_EASE },
                  }
                : {
                    scale: { duration: INTRO_CONFIG.portalMs / 1000, ease: PORTAL_EASE },
                    opacity: { duration: 0.14, ease: "easeOut" },
                  }
            }
            style={{ willChange: "transform, opacity" }}
            className="absolute inset-0 bg-[#0A0B0E] pointer-events-none"
          />

          {/* 4 Slender Rotating Corner '+' Registration Marks */}
          <motion.div
            aria-hidden="true"
            animate={isExiting ? { x: -56, y: -56, opacity: 0 } : { x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.52, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -top-7 -left-7 pointer-events-none"
          >
            <CadCross innerRef={activeRefs.crosses[0]} angle={0} />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={isExiting ? { x: 56, y: -56, opacity: 0 } : { x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.52, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -top-7 -right-7 pointer-events-none"
          >
            <CadCross innerRef={activeRefs.crosses[1]} angle={45} />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={isExiting ? { x: -56, y: 56, opacity: 0 } : { x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.52, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -bottom-7 -left-7 pointer-events-none"
          >
            <CadCross innerRef={activeRefs.crosses[2]} angle={0} />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={isExiting ? { x: 56, y: 56, opacity: 0 } : { x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.52, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -bottom-7 -right-7 pointer-events-none"
          >
            <CadCross innerRef={activeRefs.crosses[3]} angle={0} />
          </motion.div>

          {/* 252x252 Precision Drafting Square & Dual-Blade Italic S Monogram */}
          <motion.div
            animate={
              isExiting
                ? { scale: 1.18, opacity: 0 }
                : isLock
                ? { scale: 1.032, opacity: 1 }
                : { scale: 1, opacity: 1 }
            }
            transition={{
              duration: isExiting ? 0.34 : 0.24,
              ease: isExiting ? [0.4, 0, 0.2, 1] : REVEAL_EASE,
            }}
            style={{ willChange: "transform, opacity" }}
            className="relative w-[min(64vw,244px)] h-[min(64vw,244px)] sm:w-[258px] sm:h-[258px]"
          >
            {/* Outer subtle architectural frame + clockwise trace + midpoint ticks + crimson spark */}
            <svg
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {/* Whisper inner drafting guide */}
              <rect
                x="11"
                y="11"
                width="218"
                height="218"
                fill="none"
                stroke="#C0BFB9"
                strokeWidth="0.7"
              />
              {/* Base square border */}
              <rect
                x="0.75"
                y="0.75"
                width="238.5"
                height="238.5"
                fill="none"
                stroke="#AFAEA8"
                strokeWidth="1"
              />
              {/* Micro midpoint calibration ticks */}
              <line x1="120" y1="0.75" x2="120" y2="6.5" stroke="#8C8B86" strokeWidth="1" />
              <line x1="120" y1="233.5" x2="120" y2="239.25" stroke="#8C8B86" strokeWidth="1" />
              <line x1="0.75" y1="120" x2="6.5" y2="120" stroke="#8C8B86" strokeWidth="1" />
              <line x1="233.5" y1="120" x2="239.25" y2="120" stroke="#8C8B86" strokeWidth="1" />

              {/* Clockwise dark ink trace */}
              <rect
                ref={activeRefs.frameTrace}
                x="0.75"
                y="0.75"
                width="238.5"
                height="238.5"
                fill="none"
                stroke="#1B1B1D"
                strokeWidth="1.35"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
              />

              {/* Leading crimson beacon spark gliding clockwise */}
              <circle
                ref={activeRefs.traceDot}
                cx="0.75"
                cy="0.75"
                r="2.4"
                fill="#E12D39"
                style={{ opacity: 0 }}
              />
            </svg>

            {/* Razor-Sharp Dual-Blade Italic "S" Monogram with Opposing CNC Scanline Blinds */}
            <svg
              viewBox="0 0 240 240"
              className="relative w-full h-full"
              aria-hidden="true"
              style={{ transform: "translateZ(24px)" }}
            >
              <defs>
                {MONOGRAM_PATHS.map((d, idx) => (
                  <clipPath key={`clip-${idx}`} id={`${idPrefix}-blade-${idx}`}>
                    <path d={d} />
                  </clipPath>
                ))}
              </defs>

              {/* Ghost wireframe outline */}
              {MONOGRAM_PATHS.map((d, idx) => (
                <path
                  key={`outline-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#9B9A94"
                  strokeWidth="1.05"
                />
              ))}

              {/* Staggered opposing scanline shutter blinds inside each blade */}
              {MONOGRAM_PATHS.map((d, bIdx) => (
                <g key={`bars-${bIdx}`} clipPath={`url(#${idPrefix}-blade-${bIdx})`}>
                  {Array.from({ length: BAR_COUNT }).map((_, i) => (
                    <rect
                      key={i}
                      ref={(el) => {
                        activeRefs.bars[bIdx][i] = el;
                      }}
                      x="54"
                      y={BAR_Y_START + i * BAR_STEP}
                      width="132"
                      height="0"
                      fill="#1B1B1D"
                      style={{ opacity: 0 }}
                    />
                  ))}
                </g>
              ))}
            </svg>

            {/* Specular Diagonal Light Flash across completed S at lock beat (clipped neatly inside frame) */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
              <div
                className={`absolute inset-y-0 left-0 w-1/2 ss-preloader-sheen ${
                  isLock ? "ss-preloader-sheen-active" : ""
                }`}
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.62) 50%, transparent 100%)",
                }}
              />
            </div>
          </motion.div>
        </div>

        {/* Center-Out Precision Hairline Rule + Editorial Brand Lockup */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: isExiting ? 0 : 1, y: isExiting ? 10 : 0 }}
          transition={{ duration: 0.3, ease: REVEAL_EASE }}
          className="mt-9 flex flex-col items-center"
        >
          <div className="w-[152px] sm:w-[178px] h-px bg-[#B7B6B0] overflow-hidden mb-4">
            <div
              ref={activeRefs.hairline}
              className="w-full h-full bg-[#1B1B1D] origin-center"
              style={{ transform: "scaleX(0)", willChange: "transform" }}
            />
          </div>
          <p className="m-0 font-display text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.34em] text-[#1A1A1C] pl-[0.34em] whitespace-nowrap">
            STYLESTORE
          </p>
          <p className="mt-1.5 m-0 font-mono text-[9.5px] sm:text-[10px] font-medium uppercase tracking-[0.22em] text-[#5C5B56] pl-[0.22em] whitespace-nowrap">
            SPEED &nbsp;·&nbsp; PRECISION &nbsp;·&nbsp; STYLE
          </p>

          {label && (
            <p className="mt-2.5 m-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#4E4D49] text-center">
              {label}
            </p>
          )}
          {subtitle && (
            <p className="mt-1 m-0 text-[11px] text-[#5C5B56] text-center max-w-xs leading-relaxed">
              {subtitle}
            </p>
          )}
        </motion.div>
      </div>

      {/* Silky 120fps Continuous Mechanical Drum Odometer (000 -> 100, zero clipped peeking digits) */}
      <motion.div
        aria-hidden="true"
        animate={
          isExiting
            ? { opacity: 0, y: 12 }
            : isLock
            ? { opacity: 1, scale: 1.06 }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={{ duration: 0.28, ease: REVEAL_EASE }}
        className="fixed bottom-8 sm:bottom-10 inset-x-0 flex items-center justify-center font-mono text-[15px] sm:text-[16px] font-medium tracking-[0.06em] text-[#2A2A2C] tabular-nums pointer-events-none"
      >
        <OdometerDrum innerRef={activeRefs.digits[0]} />
        <OdometerDrum innerRef={activeRefs.digits[1]} />
        <OdometerDrum innerRef={activeRefs.digits[2]} />
      </motion.div>
    </div>
  );

  // Portal to document.body so ancestor transforms (e.g. .ss-page-enter) never clip fixed inset-0
  if (typeof document !== "undefined" && document.body) {
    return createPortal(content, document.body);
  }
  return content;
};

/**
 * Global zero-re-render intro preloader mounted once in App.jsx.
 * Plays smoothly on fresh open / F5 reload, never replays on SPA navigation,
 * marks handled on /oauth2/redirect so Google login never triggers a double loader,
 * and supports ?intro=1 replay, Esc / "Bỏ qua", and hold mouse/Space 2.3x boost.
 */
export const BrandPreloader = () => {
  const { pathname, search } = useLocation();
  const [phase, setPhase] = useState("idle"); // "idle" | "loading" | "lock" | "portal" | "reveal" | "done"

  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const frameTraceRef = useRef(null);
  const traceDotRef = useRef(null);
  const hairlineRef = useRef(null);
  const cross0Ref = useRef(null);
  const cross1Ref = useRef(null);
  const cross2Ref = useRef(null);
  const cross3Ref = useRef(null);
  const digit0Ref = useRef(null);
  const digit1Ref = useRef(null);
  const digit2Ref = useRef(null);
  const barsRef = useRef([[], []]);

  const visualRefs = useRef({
    root: rootRef,
    frameTrace: frameTraceRef,
    traceDot: traceDotRef,
    hairline: hairlineRef,
    crosses: [cross0Ref, cross1Ref, cross2Ref, cross3Ref],
    digits: [digit0Ref, digit1Ref, digit2Ref],
    bars: barsRef.current,
    lastAriaPct: -1,
    baseLabel: "",
  });

  const phaseRef = useRef("idle");
  const hasPlayedRef = useRef(false);
  const tiltRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const boostRef = useRef(false);
  const exitingRef = useRef(false);
  const timersRef = useRef({ raf: null, lock: null, reveal: null, done: null });

  const setPhaseSafe = useCallback((next) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const triggerPortalExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    boostRef.current = false;
    tiltRef.current.tx = 0;
    tiltRef.current.ty = 0;
    applyVisualProgress(visualRefs.current, 1);
    setPhaseSafe("portal");

    timersRef.current.reveal = window.setTimeout(() => {
      setPhaseSafe("reveal");
      timersRef.current.done = window.setTimeout(() => {
        setPhaseSafe("done");
      }, INTRO_CONFIG.revealMs);
    }, INTRO_CONFIG.portalMs);
  }, [setPhaseSafe]);

  const handleSkip = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (timersRef.current.raf) cancelAnimationFrame(timersRef.current.raf);
      if (timersRef.current.lock) window.clearTimeout(timersRef.current.lock);
      triggerPortalExit();
    },
    [triggerPortalExit]
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const params = new URLSearchParams(search);
    const forceReplay = params.get("intro") === "1";
    const shouldSkip = SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix));

    const currentPhase = phaseRef.current;
    if (
      currentPhase === "loading" ||
      currentPhase === "lock" ||
      currentPhase === "portal" ||
      currentPhase === "reveal"
    ) {
      return undefined;
    }

    if (prefersReduced || shouldSkip || (hasPlayedRef.current && !forceReplay)) {
      if (shouldSkip) {
        hasPlayedRef.current = true;
      }
      setPhaseSafe("done");
      return undefined;
    }

    hasPlayedRef.current = true;
    exitingRef.current = false;
    tiltRef.current = { x: 0, y: 0, tx: 0, ty: 0 };
    visualRefs.current.lastAriaPct = -1;
    setPhaseSafe("loading");

    // Kick off rAF on next frame after refs mount — ZERO React state updates during 000 -> 100
    let lastNow = performance.now();
    let virtualElapsed = 0;

    const tick = (now) => {
      const dt = Math.min(64, Math.max(0, now - lastNow));
      lastNow = now;
      if (exitingRef.current) return;

      // Damped silky GPU 3D tilt inertia
      const tObj = tiltRef.current;
      const lerp = 1 - Math.exp(-(dt / 1000) * 8.5);
      tObj.x += (tObj.tx - tObj.x) * lerp;
      tObj.y += (tObj.ty - tObj.y) * lerp;
      if (stageRef.current) {
        stageRef.current.style.transform = `rotateX(${tObj.x.toFixed(2)}deg) rotateY(${tObj.y.toFixed(2)}deg)`;
      }

      virtualElapsed += dt * (boostRef.current ? INTRO_CONFIG.boostFactor : 1);
      const rawT = Math.min(1, virtualElapsed / INTRO_CONFIG.loadMs);

      // Architectural luxury motion curve: crisp launch, smooth poise, magnetic lock-in
      const eased =
        rawT < 0.16
          ? Math.pow(rawT / 0.16, 1.45) * 0.16
          : rawT < 0.84
          ? 0.16 + ((rawT - 0.16) / 0.68) * 0.72
          : 0.88 + (1 - Math.pow(1 - (rawT - 0.84) / 0.16, 2.8)) * 0.12;

      applyVisualProgress(visualRefs.current, rawT >= 1 ? 1 : eased);

      if (rawT < 1) {
        timersRef.current.raf = requestAnimationFrame(tick);
      } else {
        // Lock beat: specular sheen flash across finished S while stage glides dead-level
        tObj.tx = 0;
        tObj.ty = 0;
        if (stageRef.current) {
          stageRef.current.style.transition = `transform ${INTRO_CONFIG.lockMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
          stageRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
        }
        setPhaseSafe("lock");
        timersRef.current.lock = window.setTimeout(() => {
          triggerPortalExit();
        }, INTRO_CONFIG.lockMs);
      }
    };

    timersRef.current.raf = requestAnimationFrame(() => {
      if (stageRef.current) {
        stageRef.current.style.transition = "";
        stageRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
      }
      applyVisualProgress(visualRefs.current, 0);
      lastNow = performance.now();
      timersRef.current.raf = requestAnimationFrame(tick);
    });

    return undefined;
  }, [pathname, search, triggerPortalExit, setPhaseSafe]);

  // Cleanup on unmount (resets refs so React 18 StrictMode remount runs cleanly)
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      if (timers.raf) cancelAnimationFrame(timers.raf);
      if (timers.lock) window.clearTimeout(timers.lock);
      if (timers.reveal) window.clearTimeout(timers.reveal);
      if (timers.done) window.clearTimeout(timers.done);
      hasPlayedRef.current = false;
      phaseRef.current = "idle";
      exitingRef.current = false;
    };
  }, []);

  // Hide outer page scrollbar cleanly during full-screen gallery intro
  useEffect(() => {
    if (phase === "done" || phase === "idle" || typeof document === "undefined") {
      return undefined;
    }
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Esc to skip, hold Space to boost smoothly, silky zero-re-render pointer parallax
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
      tiltRef.current.tx = -ny * 6.5;
      tiltRef.current.ty = nx * 8;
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

  if (phase === "done" || phase === "idle") {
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
