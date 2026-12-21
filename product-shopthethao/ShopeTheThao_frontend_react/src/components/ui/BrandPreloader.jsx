import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";

// Skip full 4.14s intro on OAuth2 callback so token exchange runs immediately
// (OAuth2RedirectHandler renders LoadingState fullPage using the exact same visual)
const SKIP_PREFIXES = ["/oauth2/redirect"];

// Centralized production intro timing — edit here to adjust global speed
export const INTRO_CONFIG = {
  loadMs: 2800,       // Active 000 -> 100 scanline & odometer sweep
  holdMs: 180,        // Brief poise at 100% while 3D tilt flattens
  portalMs: 620,      // Pure-black square portal expansion
  revealMs: 540,      // Smooth dissolve reveal into storefront hero
  boostFactor: 2.2,   // Hold mouse / Space multiplier
};

const PORTAL_EASE = [0.76, 0, 0.24, 1];
const REVEAL_EASE = [0.22, 1, 0.36, 1];
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// Original StyleStore interlocking triple kinetic wing mark (NOT TRIONN's T!)
const WING_PATHS = [
  // Wing 1 (upper-left angled athletic ribbon)
  "M 56 64 L 128 36 L 146 66 L 98 85 L 112 108 L 72 124 L 46 80 Z",
  // Wing 2 (right angled speed chevron)
  "M 150 68 L 194 112 L 172 138 L 146 112 L 126 134 L 106 114 Z",
  // Wing 3 (lower sweeping base slash)
  "M 58 148 L 146 148 L 178 184 L 136 196 L 118 176 L 44 176 Z",
];

// Progressive precision blind bars matching luxury CNC scanline fill
const BAR_COUNT = 16;

const OdometerDigit = React.memo(({ digit }) => (
  <span
    className="relative inline-block overflow-hidden h-[1.15em] leading-[1.15em] w-[0.68em]"
    aria-hidden="true"
  >
    <span
      className="ss-odometer-col"
      style={{ transform: `translate3d(0, -${digit * 10}%, 0)` }}
    >
      {DIGITS.map((d) => (
        <span key={d} className="block h-[1.15em] leading-[1.15em] text-center">
          {d}
        </span>
      ))}
    </span>
  </span>
));

const CadCross = React.memo(({ className = "", color = "#555555", angle = 0 }) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 13 13"
    fill="none"
    aria-hidden="true"
    className={className}
    style={{ transform: `rotate(${angle}deg)`, willChange: "transform" }}
  >
    <line x1="6.5" y1="0.5" x2="6.5" y2="12.5" stroke={color} strokeWidth="1.2" />
    <line x1="0.5" y1="6.5" x2="12.5" y2="6.5" stroke={color} strokeWidth="1.2" />
  </svg>
));

/**
 * Shared minimalist TRIONN-inspired StyleStore loader canvas (#D2D2D2).
 * Reused by both BrandPreloader (full intro with black portal exit) and
 * LoadingState fullPage (Suspense / Admin / OAuth2 / Profile loading).
 */
export const ArchitecturalLoaderView = ({
  progress = 0,
  label = "",
  subtitle = "",
  isPortal = false,
  isReveal = false,
  stageRef = null,
  showSkip = false,
  onSkip = null,
  onPointerDown = null,
  onPointerUp = null,
  onPointerCancel = null,
  zIndexClass = "z-[9999]",
}) => {
  const rawId = useId();
  const idPrefix = `ss-loader-${rawId.replace(/:/g, "")}`;
  const isExiting = isPortal || isReveal;
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const t = clampedProgress / 100;
  const padded3 = String(clampedProgress).padStart(3, "0");
  const d0 = Number(padded3[0]);
  const d1 = Number(padded3[1]);
  const d2 = Number(padded3[2]);

  // Staggered fill across the 3 geometric wings (all 3 lock 100% solid before exit)
  const wingFill = [
    Math.max(0, Math.min(1, t / 0.64)),
    Math.max(0, Math.min(1, (t - 0.14) / 0.64)),
    Math.max(0, Math.min(1, (t - 0.26) / 0.64)),
  ];

  // Staggered CAD corner '+' rotations (subtle architectural poise)
  const crossAngles = [
    t * 225,
    45 + t * 180,
    t * 165,
    t * 270,
  ];

  const content = (
    <div
      data-theme="store"
      role="status"
      aria-live="polite"
      aria-label={label ? `${label} ${clampedProgress}%` : `Đang tải StyleStore ${clampedProgress}%`}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={`fixed inset-0 ${zIndexClass} overflow-hidden select-none ${
        isExiting ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* Calm Matte Drafting-Grey Backdrop (#D2D2D2) — disappears once black portal covers viewport */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: isExiting ? 0 : 1 }}
        transition={{
          duration: 0.12,
          delay: isPortal ? Math.max(0.1, (INTRO_CONFIG.portalMs - 120) / 1000) : 0,
          ease: "linear",
        }}
        className="absolute inset-0 bg-[#D2D2D2]"
      />

      {/* Quiet, barely-there Skip trigger in top-right (keeps screen 99% pure) */}
      {showSkip && (
        <motion.button
          type="button"
          initial={{ opacity: 0.5 }}
          animate={{ opacity: isExiting ? 0 : 0.5 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.22 }}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onSkip}
          aria-label="Bỏ qua màn hình chờ"
          className="fixed top-6 right-7 z-30 min-h-[34px] px-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#3A3A3A] bg-transparent border-0 hover:text-[#111111] transition-opacity cursor-pointer"
        >
          Bỏ qua
        </motion.button>
      )}

      {/* Centered Minimalist Architectural Frame + Rotating '+' Crosses + 3-Wing Scanline Mark */}
      <div
        className="fixed inset-0 flex flex-col items-center justify-center px-6"
        style={{ perspective: "1100px" }}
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
          {/* Expanding Pure-Black Portal Square: crisp opacity snap, smooth GPU scale, seamless fade reveal */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.99, opacity: 0 }}
            animate={
              isReveal
                ? { scale: 12.5, opacity: 0 }
                : isPortal
                ? { scale: 12.5, opacity: 1 }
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

          {/* 4 Slender Rotating Corner '+' Registration Marks (flare outward on portal exit) */}
          <motion.div
            aria-hidden="true"
            animate={
              isExiting
                ? { x: -46, y: -46, opacity: 0 }
                : { x: 0, y: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -top-6 -left-6 pointer-events-none"
          >
            <CadCross angle={crossAngles[0]} />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={
              isExiting
                ? { x: 46, y: -46, opacity: 0 }
                : { x: 0, y: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -top-6 -right-6 pointer-events-none"
          >
            <CadCross angle={crossAngles[1]} />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={
              isExiting
                ? { x: -46, y: 46, opacity: 0 }
                : { x: 0, y: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -bottom-6 -left-6 pointer-events-none"
          >
            <CadCross angle={crossAngles[2]} />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={
              isExiting
                ? { x: 46, y: 46, opacity: 0 }
                : { x: 0, y: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: PORTAL_EASE }}
            style={{ willChange: "transform, opacity" }}
            className="absolute -bottom-6 -right-6 pointer-events-none"
          >
            <CadCross angle={crossAngles[3]} />
          </motion.div>

          {/* The 240x240 Architectural Square Frame & Clip-Path Scanline Emblem */}
          <motion.div
            animate={
              isExiting
                ? { scale: 1.16, opacity: 0 }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: 0.34, ease: [0.4, 0, 0.2, 1] }}
            style={{ willChange: "transform, opacity" }}
            className="relative w-[min(64vw,244px)] h-[min(64vw,244px)] sm:w-[252px] sm:h-[252px]"
          >
            {/* Clockwise hairline square border (faint base + dark ink trace) */}
            <svg
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <rect
                x="0.75"
                y="0.75"
                width="238.5"
                height="238.5"
                fill="none"
                stroke="#B4B4B4"
                strokeWidth="1.2"
              />
              <rect
                x="0.75"
                y="0.75"
                width="238.5"
                height="238.5"
                fill="none"
                stroke="#2C2C2C"
                strokeWidth="1.35"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset={1 - t}
              />
            </svg>

            {/* Centered StyleStore 3-Wing Kinetic Emblem with Progressive Horizontal Scanline Blinds */}
            <svg
              viewBox="0 0 240 240"
              className="relative w-full h-full"
              aria-hidden="true"
              style={{ transform: "translateZ(26px)" }}
            >
              <defs>
                {WING_PATHS.map((d, idx) => (
                  <clipPath key={`clip-${idx}`} id={`${idPrefix}-wing-${idx}`}>
                    <path d={d} />
                  </clipPath>
                ))}
              </defs>

              {/* Ghost thin outline of all 3 wings */}
              {WING_PATHS.map((d, idx) => (
                <path
                  key={`outline-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#9C9C9C"
                  strokeWidth="1.15"
                />
              ))}

              {/* Staggered scanline shutter blinds inside each wing */}
              {WING_PATHS.map((d, wIdx) => {
                const fillPct = wingFill[wIdx];
                return (
                  <g key={`bars-${wIdx}`} clipPath={`url(#${idPrefix}-wing-${wIdx})`}>
                    {Array.from({ length: BAR_COUNT }).map((_, bIdx) => {
                      const threshold = bIdx / BAR_COUNT;
                      const localP = Math.max(
                        0,
                        Math.min(1, (fillPct - threshold) * BAR_COUNT * 0.9)
                      );
                      if (localP <= 0.01) return null;
                      // Bar height grows from hairline scanline to solid fill band (zero gaps at 100%)
                      const bandH = 240 / BAR_COUNT;
                      const yBase = 24 + bIdx * (192 / BAR_COUNT);
                      const h = Math.max(1.2, (bandH + 1) * localP);
                      const isLeading = localP < 0.72 && fillPct < 0.99;
                      return (
                        <rect
                          key={bIdx}
                          x="20"
                          y={yBase}
                          width="200"
                          height={h}
                          fill={isLeading ? "#E12D39" : "#2D2D2D"}
                          fillOpacity={0.25 + localP * 0.75}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </motion.div>
        </div>

        {/* Calm Spaced Editorial Tagline directly below the square frame */}
        <motion.p
          aria-hidden="true"
          animate={{ opacity: isExiting ? 0 : 1, y: isExiting ? 8 : 0 }}
          transition={{ duration: 0.28, ease: REVEAL_EASE }}
          className="mt-9 font-sans text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.22em] text-[#222222] text-center whitespace-nowrap"
        >
          SPEED &nbsp;·&nbsp; PRECISION &nbsp;·&nbsp; STYLE
        </motion.p>

        {/* Optional subtle context caption when used as Suspense / OAuth2 / Profile loader */}
        {label && (
          <motion.p
            aria-hidden="true"
            animate={{ opacity: isExiting ? 0 : 1, y: isExiting ? 6 : 0 }}
            transition={{ duration: 0.24, ease: REVEAL_EASE }}
            className="mt-2 font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.14em] text-[#555555] text-center"
          >
            {label}
          </motion.p>
        )}
        {subtitle && (
          <motion.p
            aria-hidden="true"
            animate={{ opacity: isExiting ? 0 : 1, y: isExiting ? 6 : 0 }}
            transition={{ duration: 0.24, ease: REVEAL_EASE }}
            className="mt-1 text-[11px] text-[#5A5A5A] text-center max-w-xs leading-relaxed"
          >
            {subtitle}
          </motion.p>
        )}
      </div>

      {/* Whisper-quiet 3-digit Vertical Odometer Counter (bottom-center ONLY) */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: isExiting ? 0 : 1, y: isExiting ? 12 : 0 }}
        transition={{ duration: 0.28, ease: REVEAL_EASE }}
        className="fixed bottom-8 sm:bottom-10 inset-x-0 flex items-center justify-center font-mono text-[15px] sm:text-[16px] font-medium tracking-[0.04em] text-[#3A3A3A] tabular-nums pointer-events-none"
      >
        <OdometerDigit digit={d0} />
        <OdometerDigit digit={d1} />
        <OdometerDigit digit={d2} />
      </motion.div>
    </div>
  );

  // Always portal to document.body so ancestor transforms (e.g. .ss-page-enter)
  // can never clip or trap fixed inset-0 positioning.
  if (typeof document !== "undefined" && document.body) {
    return createPortal(content, document.body);
  }
  return content;
};

/**
 * Global intro preloader mounted once in App.jsx.
 * Plays on every fresh load / F5 reload (without requiring ?intro=1), does NOT
 * replay on in-app SPA route navigation, and always supports ?intro=1 replay.
 */
export const BrandPreloader = () => {
  const { pathname, search } = useLocation();
  const [phase, setPhase] = useState("idle"); // "idle" | "loading" | "portal" | "reveal" | "done"
  const [progress, setProgress] = useState(0);

  const stageRef = useRef(null);
  const phaseRef = useRef("idle");
  const hasPlayedRef = useRef(false);
  const tiltRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const boostRef = useRef(false);
  const splittingRef = useRef(false);
  const timersRef = useRef({ raf: null, hold: null, reveal: null, done: null });

  const setPhaseSafe = useCallback((next) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const triggerPortalExit = useCallback(() => {
    if (splittingRef.current) return;
    splittingRef.current = true;
    boostRef.current = false;
    tiltRef.current.tx = 0;
    tiltRef.current.ty = 0;
    setProgress(100);
    setPhaseSafe("portal");
    // Stage 2: once pure black portal fills the viewport, smoothly dissolve into the hero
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
      if (timersRef.current.hold) window.clearTimeout(timersRef.current.hold);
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
    if (currentPhase === "loading" || currentPhase === "portal" || currentPhase === "reveal") {
      return undefined;
    }

    if (prefersReduced || shouldSkip || (hasPlayedRef.current && !forceReplay)) {
      if (shouldSkip) {
        // Mark handled so redirecting from /oauth2/redirect to /admin or /
        // never triggers a second full-screen loader immediately after OAuth loading.
        hasPlayedRef.current = true;
      }
      setPhaseSafe("done");
      return undefined;
    }

    hasPlayedRef.current = true;
    splittingRef.current = false;
    tiltRef.current = { x: 0, y: 0, tx: 0, ty: 0 };
    if (stageRef.current) {
      stageRef.current.style.transition = "";
      stageRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
    setProgress(0);
    setPhaseSafe("loading");

    let lastNow = performance.now();
    let virtualElapsed = 0;
    let lastReportedPct = -1;

    const tick = (now) => {
      const dt = Math.min(80, Math.max(0, now - lastNow));
      lastNow = now;
      if (splittingRef.current) return;

      // Zero-re-render smooth GPU pointer tilt lerp
      const tObj = tiltRef.current;
      const lerp = Math.min(1, (dt / 1000) * 7.5);
      tObj.x += (tObj.tx - tObj.x) * lerp;
      tObj.y += (tObj.ty - tObj.y) * lerp;
      if (stageRef.current) {
        stageRef.current.style.transform = `rotateX(${tObj.x.toFixed(2)}deg) rotateY(${tObj.y.toFixed(2)}deg)`;
      }

      virtualElapsed += dt * (boostRef.current ? INTRO_CONFIG.boostFactor : 1);
      const rawT = Math.min(1, virtualElapsed / INTRO_CONFIG.loadMs);
      // Poised architectural curve — steady sweep with gentle lock-in deceleration
      const eased =
        rawT < 0.9
          ? (rawT / 0.9) * 0.92 - Math.sin((rawT / 0.9) * Math.PI * 2) * 0.015
          : 0.92 + (1 - Math.pow(1 - (rawT - 0.9) / 0.1, 2.4)) * 0.08;
      const clampedT = Math.max(0, Math.min(1, rawT >= 1 ? 1 : eased));

      const pct = Math.round(clampedT * 100);
      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        setProgress(pct);
      }

      if (rawT < 1) {
        timersRef.current.raf = requestAnimationFrame(tick);
      } else {
        // Brief poised beat at 100 while tilt flattens cleanly before portal expansion
        tObj.tx = 0;
        tObj.ty = 0;
        if (stageRef.current) {
          stageRef.current.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
          stageRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
        }
        timersRef.current.hold = window.setTimeout(() => {
          triggerPortalExit();
        }, INTRO_CONFIG.holdMs);
      }
    };

    timersRef.current.raf = requestAnimationFrame(tick);
    return undefined;
  }, [pathname, search, triggerPortalExit, setPhaseSafe]);

  // Cleanup only on full unmount (resets refs so React 18 StrictMode remount plays cleanly)
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      if (timers.raf) cancelAnimationFrame(timers.raf);
      if (timers.hold) window.clearTimeout(timers.hold);
      if (timers.reveal) window.clearTimeout(timers.reveal);
      if (timers.done) window.clearTimeout(timers.done);
      hasPlayedRef.current = false;
      phaseRef.current = "idle";
      splittingRef.current = false;
    };
  }, []);

  // Esc to skip, hold Space to accelerate smoothly, zero-re-render pointer tilt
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
      tiltRef.current.tx = -ny * 7;
      tiltRef.current.ty = nx * 8.5;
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
      progress={progress}
      isPortal={phase === "portal"}
      isReveal={phase === "reveal"}
      stageRef={stageRef}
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
