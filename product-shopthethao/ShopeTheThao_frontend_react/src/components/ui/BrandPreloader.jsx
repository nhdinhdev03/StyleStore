import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useShop } from "context/ShopContext";
import { lockScroll, unlockScroll } from "utils/scrollLock";

/**
 * Single configuration source for all BrandPreloader timings, delays, staggers, and easings.
 * Tune values here without touching animation or state-machine code.
 */
export const PRELOADER_CONFIG = {
  storageKey: "ss_preloader_seen_v1",
  queryParam: "preloader",
  skipPrefixes: ["/oauth2/redirect"],

  // Motion curves
  easeEnter: "cubic-bezier(0.16, 1, 0.3, 1)",
  easeExit: "cubic-bezier(0.76, 0, 0.24, 1)",

  // Overlapping scene timings (ms)
  bgDelayMs: 0,
  markDelayMs: 180,
  markDurationMs: 640,
  letterStartMs: 320,
  letterStaggerMs: 35,
  letterDurationMs: 480,
  taglineStartMs: 640,
  taglineDurationMs: 460,
  introEndMs: 1100,

  // Readiness bounds (ms from page load start)
  minDurationMs: 1200,
  maxDurationMs: 5000,
  finishSweepMs: 180, // Final smooth glide to 100% once ready

  // Exit handoff & hero choreography
  exitDurationMs: 820,
  copyExitMs: 240,
  heroRevealAt: 0.4, // Trigger staggered hero reveal at ~40% curtain open
  quickMaxWaitMs: 600,
  quickFadeMs: 240,
  reducedFadeMs: 180, // <= 200ms fade only

  // Brand copy
  wordmark: "STYLESTORE",
  tagline: "SPEED · PRECISION · STYLE",
  markSrc: "/images/logo-s-mark.png",
  headerLogoSrc: "/logo.png",
};

// Backwards-compatible export name for any existing imports
export const INTRO_CONFIG = PRELOADER_CONFIG;

const WORDMARK_CHARS = Array.from(PRELOADER_CONFIG.wordmark);

function readInitialMode(pathname, search) {
  if (typeof window === "undefined") return "skip";
  try {
    const htmlMode = document.documentElement.getAttribute("data-ss-preloader");
    if (htmlMode === "full" || htmlMode === "quick" || htmlMode === "reduced" || htmlMode === "skip") {
      return htmlMode;
    }
    if (htmlMode === "done") {
      const params = new URLSearchParams(search || "");
      if (params.get(PRELOADER_CONFIG.queryParam) === "1") {
        return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
          ? "reduced"
          : "full";
      }
      return "skip";
    }
  } catch {
    // Ignore DOM read errors
  }

  if (PRELOADER_CONFIG.skipPrefixes.some((p) => (pathname || "").startsWith(p))) {
    return "skip";
  }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    return "reduced";
  }
  const params = new URLSearchParams(search || "");
  if (params.get(PRELOADER_CONFIG.queryParam) === "1") {
    return "full";
  }
  try {
    if (window.sessionStorage.getItem(PRELOADER_CONFIG.storageKey) === "1") {
      return "quick";
    }
  } catch {
    // Ignore storage restrictions
  }
  return "full";
}

function getNavigationStartMs() {
  if (typeof window === "undefined") return 0;
  if (typeof window.__ssPreloaderStart === "number" && Number.isFinite(window.__ssPreloaderStart)) {
    return window.__ssPreloaderStart;
  }
  return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
}

function markSessionSeen() {
  try {
    window.sessionStorage.setItem(PRELOADER_CONFIG.storageKey, "1");
  } catch {
    // Ignore quota / private browsing errors
  }
}

function removeBootShell() {
  if (typeof document === "undefined") return;
  const boot = document.getElementById("ss-preloader-boot");
  if (boot && boot.parentNode) {
    boot.parentNode.removeChild(boot);
  }
}

function findVisibleHeaderLogo() {
  if (typeof document === "undefined") return null;
  const el =
    document.querySelector('[data-preloader-header-logo="true"] [data-brand-logo-mark]') ||
    document.querySelector('header [data-brand-logo-mark]');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 8 || rect.height < 8) return null;
  if (rect.bottom <= 0 || rect.top >= window.innerHeight) return null;
  if (rect.right <= 0 || rect.left >= window.innerWidth) return null;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
    return null;
  }
  return { el, rect };
}

function waitForHeroImageDecode() {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      resolve();
      return;
    }
    const candidates = Array.from(
      document.querySelectorAll(
        'main img[fetchpriority="high"], main img[fetchPriority="high"], main section:first-of-type img'
      )
    );
    const heroImg = candidates.find((img) => {
      const rect = img.getBoundingClientRect();
      return rect.width >= 120 && rect.height >= 120;
    });

    if (!heroImg) {
      resolve();
      return;
    }

    const decodeSafe = () => {
      if (typeof heroImg.decode === "function") {
        heroImg.decode().then(resolve, resolve);
      } else {
        resolve();
      }
    };

    if (heroImg.complete) {
      if (heroImg.naturalWidth > 0) {
        decodeSafe();
      } else {
        resolve();
      }
      return;
    }

    const done = () => {
      heroImg.removeEventListener("load", onLoad);
      heroImg.removeEventListener("error", onError);
      resolve();
    };
    const onLoad = () => {
      heroImg.removeEventListener("load", onLoad);
      heroImg.removeEventListener("error", onError);
      decodeSafe();
    };
    const onError = done;

    heroImg.addEventListener("load", onLoad, { once: true });
    heroImg.addEventListener("error", onError, { once: true });
  });
}

function waitForFonts() {
  if (typeof document === "undefined" || !document.fonts?.ready) {
    return Promise.resolve();
  }
  return document.fonts.ready.then(
    () => undefined,
    () => undefined
  );
}

/**
 * Minimal full-page fallback loader (used by OAuth2RedirectHandler / LoadingState fullPage).
 * Shares exact StyleStore brand mark, obsidian ground, and hairline progress bar.
 */
export const FullPageBrandLoader = ({
  label = "Đang tải StyleStore...",
  subtitle = "",
  progress = 0,
  zIndexClass = "z-[9990]",
}) => {
  const clamped = Math.max(0, Math.min(1, Number(progress) / 100));
  const content = (
    <div
      data-theme="store"
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`fixed inset-0 ${zIndexClass} bg-[#0C0D10] text-white flex flex-col items-center justify-center px-6 select-none`}
    >
      <span className="sr-only">Đang tải</span>
      <img
        src={PRELOADER_CONFIG.markSrc}
        alt=""
        width={88}
        height={88}
        decoding="async"
        className="w-[72px] h-[72px] sm:w-[88px] sm:h-[88px] object-contain ss-preloader-breath"
      />
      <p className="mt-5 m-0 font-display text-[17px] sm:text-[20px] font-extrabold uppercase tracking-[0.34em] pl-[0.34em] text-white whitespace-nowrap">
        {PRELOADER_CONFIG.wordmark}
      </p>
      {label && (
        <p className="mt-3 m-0 text-xs font-mono uppercase tracking-[0.14em] text-white/75 text-center">
          {label}
        </p>
      )}
      {subtitle && (
        <p className="mt-1 m-0 text-xs text-white/55 text-center max-w-xs leading-relaxed">
          {subtitle}
        </p>
      )}
      <div
        aria-hidden="true"
        className="mt-6 w-44 sm:w-52 h-[1px] bg-white/15 overflow-hidden relative"
      >
        <div
          className="h-full w-full origin-left bg-white transition-transform duration-200"
          style={{ transform: `scaleX(${clamped.toFixed(4)})` }}
        />
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(content, document.body);
  }
  return content;
};

/**
 * Luxury minimal BrandPreloader with overlapping scenes, real readiness gates,
 * monotonic progress, FLIP header-logo handoff, clip-path wipe, sessionStorage
 * gating, bfcache recovery, inert background lock, and StrictMode-safe cleanup.
 */
export const BrandPreloader = () => {
  const { pathname, search } = useLocation();
  const { catalogLoading } = useShop();

  const [mode, setMode] = useState(() => readInitialMode(pathname, search));
  const [phase, setPhase] = useState(() => {
    const initial = readInitialMode(pathname, search);
    if (initial === "skip") return "done";
    if (initial === "full") return "intro";
    return "loading";
  });
  const [runId, setRunId] = useState(0);

  const curtainRef = useRef(null);
  const copyGroupRef = useRef(null);
  const markWrapRef = useRef(null);
  const markMainImgRef = useRef(null);
  const markLandingImgRef = useRef(null);
  const progressFillRef = useRef(null);

  const catalogLoadingRef = useRef(catalogLoading);
  const startMsRef = useRef(getNavigationStartMs());
  const progressValRef = useRef(0);
  const isFirstMountRef = useRef(true);
  const activeAnimationsRef = useRef([]);
  const headerLogoElRef = useRef(null);
  const headerPrevStyleRef = useRef(null);
  const heroRevealedRef = useRef(false);
  const fontsReadyRef = useRef(false);
  const heroReadyRef = useRef(false);
  const readyAtMsRef = useRef(null);
  const finishStartMsRef = useRef(null);
  const finishStartProgressRef = useRef(0);

  useEffect(() => {
    catalogLoadingRef.current = catalogLoading;
  }, [catalogLoading]);

  const restoreHeaderLogo = () => {
    const el = headerLogoElRef.current;
    const prev = headerPrevStyleRef.current;
    if (el && prev) {
      el.style.transition = prev.transition;
      el.style.opacity = prev.opacity;
    }
    headerLogoElRef.current = null;
    headerPrevStyleRef.current = null;
  };

  const cancelAllAnimations = () => {
    activeAnimationsRef.current.forEach((anim) => {
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animations
      }
    });
    activeAnimationsRef.current = [];
  };

  const setRootInert = (active) => {
    if (typeof document === "undefined") return;
    const root = document.getElementById("root");
    if (!root) return;
    if (active) {
      root.setAttribute("inert", "");
    } else {
      root.removeAttribute("inert");
    }
  };

  const triggerHeroReveal = () => {
    if (heroRevealedRef.current || typeof document === "undefined") return;
    heroRevealedRef.current = true;
    document.documentElement.setAttribute("data-ss-hero-reveal", "enter");
    try {
      window.dispatchEvent(new CustomEvent("ss:preloader-reveal"));
    } catch {
      // Ignore event dispatch errors
    }
  };

  // Clear pre-paint boot shell synchronously once React mounts the identical #0C0D10 portal
  useLayoutEffect(() => {
    if (typeof document === "undefined") return;
    if (mode === "skip") {
      document.documentElement.setAttribute("data-ss-preloader", "done");
      removeBootShell();
      return;
    }
    document.documentElement.setAttribute("data-ss-preloader", mode);
    removeBootShell();
  }, [mode, runId]);

  // Lock body/html scroll through exiting so scrollbar never shifts the FLIP header target mid-flight
  useEffect(() => {
    if (phase === "done") {
      setRootInert(false);
      return undefined;
    }
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [phase, runId]);

  // Keep `#root` inert strictly while overlay obscures clicks & focus (released once exiting begins)
  useEffect(() => {
    if (phase === "intro" || phase === "loading") {
      setRootInert(true);
      return () => setRootInert(false);
    }
    setRootInert(false);
    return undefined;
  }, [phase, runId]);

  // Keep hero pre-staged (hidden) only while the full preloader is actively covering it
  useEffect(() => {
    if (mode !== "full" || typeof document === "undefined") return undefined;
    if (phase === "intro" || phase === "loading") {
      heroRevealedRef.current = false;
      document.documentElement.setAttribute("data-ss-hero-reveal", "pending");
    }
    return undefined;
  }, [mode, phase, runId]);

  // Allow explicit ?preloader=1 replay during SPA tuning (never replays on normal route change)
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    const params = new URLSearchParams(search || "");
    if (params.get(PRELOADER_CONFIG.queryParam) !== "1") return;
    if (PRELOADER_CONFIG.skipPrefixes.some((p) => (pathname || "").startsWith(p))) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    cancelAllAnimations();
    restoreHeaderLogo();
    startMsRef.current = performance.now();
    progressValRef.current = 0;
    heroRevealedRef.current = false;
    fontsReadyRef.current = false;
    heroReadyRef.current = false;
    readyAtMsRef.current = null;
    finishStartMsRef.current = null;
    finishStartProgressRef.current = 0;
    setMode(reduced ? "reduced" : "full");
    setPhase(reduced ? "loading" : "intro");
    setRunId((n) => n + 1);
  }, [pathname, search]);

  // bfcache & Back/Forward safety — never leave a stale overlay stuck
  useEffect(() => {
    const forceComplete = () => {
      cancelAllAnimations();
      restoreHeaderLogo();
      setRootInert(false);
      removeBootShell();
      document.documentElement.setAttribute("data-ss-preloader", "done");
      document.documentElement.removeAttribute("data-ss-hero-reveal");
      setPhase("done");
    };

    const onPageShow = (event) => {
      if (event.persisted) {
        forceComplete();
      }
    };

    const onPopState = () => {
      const params = new URLSearchParams(window.location.search || "");
      if (params.get(PRELOADER_CONFIG.queryParam) === "1") return;
      if (phase !== "done") {
        forceComplete();
      }
    };

    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("popstate", onPopState);
    };
  }, [phase]);

  // Start real readiness gates ONCE per run (fonts + hero image decode)
  useEffect(() => {
    if (mode === "skip") return undefined;
    let cancelled = false;
    fontsReadyRef.current = mode === "reduced";
    heroReadyRef.current = mode === "reduced";
    readyAtMsRef.current = null;
    finishStartMsRef.current = null;
    finishStartProgressRef.current = 0;

    if (mode !== "reduced") {
      waitForFonts().then(() => {
        if (!cancelled) fontsReadyRef.current = true;
      });
      waitForHeroImageDecode().then(() => {
        if (!cancelled) heroReadyRef.current = true;
      });
    }

    return () => {
      cancelled = true;
    };
  }, [mode, runId]);

  // Core State Machine: intro -> loading -> exiting (driven by single rAF loop + real readiness signals)
  useEffect(() => {
    if (phase !== "intro" && phase !== "loading") return undefined;

    let cancelled = false;
    let rafId = null;

    const startTime = startMsRef.current;
    const isFull = mode === "full";
    const isReduced = mode === "reduced";

    const maxWait = isReduced
      ? PRELOADER_CONFIG.reducedFadeMs
      : isFull
      ? PRELOADER_CONFIG.maxDurationMs
      : PRELOADER_CONFIG.quickMaxWaitMs;

    const minWait = isReduced ? 0 : isFull ? PRELOADER_CONFIG.minDurationMs : 0;

    const isStorefrontCatalogRoute =
      pathname === "/" ||
      pathname.startsWith("/products") ||
      pathname.startsWith("/product/") ||
      pathname.startsWith("/category") ||
      pathname.startsWith("/search") ||
      pathname.startsWith("/brands");

    const tick = (now) => {
      if (cancelled) return;

      const elapsed = Math.max(0, now - startTime);

      // Instant reduced-motion handoff (pure <= 200ms fade only)
      if (isReduced) {
        markSessionSeen();
        setPhase("exiting");
        return;
      }

      // Transition intro -> loading seamlessly without replaying intro choreography
      if (isFull && phase === "intro" && elapsed >= PRELOADER_CONFIG.introEndMs) {
        setPhase("loading");
      }

      const dataReady = !isStorefrontCatalogRoute || !catalogLoadingRef.current;
      const allReady = fontsReadyRef.current && heroReadyRef.current && dataReady;
      const timedOut = elapsed >= maxWait;

      if ((allReady || timedOut) && readyAtMsRef.current === null) {
        readyAtMsRef.current = elapsed;
      }

      const canFinish = readyAtMsRef.current !== null && elapsed >= minWait;

      let nextProgress = progressValRef.current;
      if (canFinish) {
        if (finishStartMsRef.current === null) {
          finishStartMsRef.current = elapsed;
          finishStartProgressRef.current = nextProgress;
        }
        const sweepT = Math.min(
          1,
          (elapsed - finishStartMsRef.current) /
            Math.max(1, isFull ? PRELOADER_CONFIG.finishSweepMs : 60)
        );
        const easedSweep = 1 - Math.pow(1 - sweepT, 3);
        nextProgress = Math.max(
          nextProgress,
          finishStartProgressRef.current + (1 - finishStartProgressRef.current) * easedSweep
        );
      } else {
        // Real weighted readiness contribution + smooth asymptotic crawl approaching 90%
        const timeTarget = Math.min(0.9, (1 - Math.exp(-elapsed / 950)) * 0.9);
        const readyBonus =
          (fontsReadyRef.current ? 0.14 : 0) +
          (heroReadyRef.current ? 0.14 : 0) +
          (dataReady ? 0.16 : 0);
        const target = Math.min(
          0.9,
          Math.max(timeTarget, Math.min(0.88, timeTarget * 0.58 + readyBonus))
        );
        nextProgress = Math.max(
          nextProgress,
          Math.min(0.9, nextProgress + (target - nextProgress) * 0.12)
        );
      }

      progressValRef.current = nextProgress;
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${nextProgress.toFixed(4)})`;
      }

      if (canFinish && (nextProgress >= 0.996 || timedOut)) {
        progressValRef.current = 1;
        if (progressFillRef.current) {
          progressFillRef.current.style.transform = "scaleX(1)";
        }
        markSessionSeen();
        setPhase("exiting");
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [phase, mode, pathname, runId]);

  // Scene 4: Exiting — FLIP mark flight + clip-path curtain wipe + staggered hero reveal at ~40%
  useEffect(() => {
    if (phase !== "exiting") return undefined;

    let cancelled = false;
    let heroTimerId = null;
    let doneTimerId = null;
    let headerSwapTimerId = null;
    cancelAllAnimations();

    const finishToDone = () => {
      if (cancelled) return;
      cancelAllAnimations();
      restoreHeaderLogo();
      setRootInert(false);
      removeBootShell();
      document.documentElement.setAttribute("data-ss-preloader", "done");
      setPhase("done");
    };

    const curtain = curtainRef.current;
    const copyGroup = copyGroupRef.current;
    const markWrap = markWrapRef.current;
    const markMainImg = markMainImgRef.current;
    const markLandingImg = markLandingImgRef.current;

    if (mode === "reduced") {
      triggerHeroReveal();
      const dur = PRELOADER_CONFIG.reducedFadeMs;
      if (curtain?.animate) {
        const anim = curtain.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: dur,
          easing: "ease-out",
          fill: "forwards",
        });
        activeAnimationsRef.current.push(anim);
      }
      doneTimerId = window.setTimeout(finishToDone, dur + 20);
      return () => {
        cancelled = true;
        window.clearTimeout(doneTimerId);
        cancelAllAnimations();
      };
    }

    if (mode === "quick") {
      triggerHeroReveal();
      const dur = PRELOADER_CONFIG.quickFadeMs;
      if (curtain?.animate) {
        const anim = curtain.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: dur,
          easing: PRELOADER_CONFIG.easeExit,
          fill: "forwards",
        });
        activeAnimationsRef.current.push(anim);
      }
      doneTimerId = window.setTimeout(finishToDone, dur + 24);
      return () => {
        cancelled = true;
        window.clearTimeout(doneTimerId);
        cancelAllAnimations();
      };
    }

    // FULL mode handoff: 820ms overlapping FLIP flight + clip-path wipe + ~40% hero reveal
    const exitMs = PRELOADER_CONFIG.exitDurationMs;
    const easing = PRELOADER_CONFIG.easeExit;

    // 1. Dissolve wordmark, tagline & progress bar softly upward
    if (copyGroup?.animate) {
      const anim = copyGroup.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
          { opacity: 0, transform: "translate3d(0, -10px, 0)" },
        ],
        {
          duration: PRELOADER_CONFIG.copyExitMs,
          easing: PRELOADER_CONFIG.easeEnter,
          fill: "forwards",
        }
      );
      activeAnimationsRef.current.push(anim);
    }

    // 2. Architectural clip-path wipe revealing the storefront underneath
    if (curtain?.animate) {
      const anim = curtain.animate(
        [
          { clipPath: "inset(0% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 100% 0%)" },
        ],
        {
          duration: exitMs,
          easing,
          fill: "forwards",
        }
      );
      activeAnimationsRef.current.push(anim);
    }

    // 3. Real FLIP flight of brand mark into Header logo (or fade in place when header logo unavailable)
    const headerTarget = findVisibleHeaderLogo();
    if (headerTarget && markWrap?.animate) {
      const fromRect = markWrap.getBoundingClientRect();
      const toRect = headerTarget.rect;

      const fromCx = fromRect.left + fromRect.width / 2;
      const fromCy = fromRect.top + fromRect.height / 2;
      const toCx = toRect.left + toRect.width / 2;
      const toCy = toRect.top + toRect.height / 2;

      const dx = toCx - fromCx;
      const dy = toCy - fromCy;
      const sx = toRect.width / Math.max(1, fromRect.width);
      const sy = toRect.height / Math.max(1, fromRect.height);

      // Temporarily conceal the stationary header mark so there is zero double-logo ghosting
      headerLogoElRef.current = headerTarget.el;
      headerPrevStyleRef.current = {
        transition: headerTarget.el.style.transition,
        opacity: headerTarget.el.style.opacity,
      };
      headerTarget.el.style.transition = "none";
      headerTarget.el.style.opacity = "0";

      const flyAnim = markWrap.animate(
        [
          { transform: "translate3d(0, 0, 0) scale(1, 1)", opacity: 1, offset: 0 },
          {
            transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
            opacity: 1,
            offset: 0.88,
          },
          {
            transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
            opacity: 0,
            offset: 1,
          },
        ],
        {
          duration: exitMs,
          easing,
          fill: "forwards",
        }
      );
      activeAnimationsRef.current.push(flyAnim);

      // Seamlessly crossfade transparent S-mark -> square /logo.png header icon mid-flight
      if (markMainImg?.animate && markLandingImg?.animate) {
        activeAnimationsRef.current.push(
          markMainImg.animate(
            [
              { opacity: 1, offset: 0 },
              { opacity: 1, offset: 0.35 },
              { opacity: 0, offset: 0.72 },
              { opacity: 0, offset: 1 },
            ],
            { duration: exitMs, easing: "linear", fill: "forwards" }
          )
        );
        activeAnimationsRef.current.push(
          markLandingImg.animate(
            [
              { opacity: 0, offset: 0 },
              { opacity: 0, offset: 0.28 },
              { opacity: 1, offset: 0.7 },
              { opacity: 1, offset: 1 },
            ],
            { duration: exitMs, easing: "linear", fill: "forwards" }
          )
        );
      }

      // Reveal exact real header logo right as the flying mark lands (~82%)
      headerSwapTimerId = window.setTimeout(() => {
        if (!cancelled && headerLogoElRef.current) {
          headerLogoElRef.current.style.transition = "opacity 120ms ease-out";
          headerLogoElRef.current.style.opacity = "1";
        }
      }, Math.round(exitMs * 0.8));
    } else if (markWrap?.animate) {
      // Graceful fallback when header logo isn't mounted/visible (Admin, Auth, scrolled)
      const fadeAnim = markWrap.animate(
        [
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
          { transform: "translate3d(0, -6px, 0) scale(0.92)", opacity: 0 },
        ],
        {
          duration: Math.round(exitMs * 0.55),
          easing: PRELOADER_CONFIG.easeEnter,
          fill: "forwards",
        }
      );
      activeAnimationsRef.current.push(fadeAnim);
    }

    // 4. Trigger staggered hero reveal right at ~40% curtain open
    heroTimerId = window.setTimeout(() => {
      if (!cancelled) triggerHeroReveal();
    }, Math.round(exitMs * PRELOADER_CONFIG.heroRevealAt));

    doneTimerId = window.setTimeout(finishToDone, exitMs + 30);

    return () => {
      cancelled = true;
      if (heroTimerId !== null) window.clearTimeout(heroTimerId);
      if (headerSwapTimerId !== null) window.clearTimeout(headerSwapTimerId);
      if (doneTimerId !== null) window.clearTimeout(doneTimerId);
      cancelAllAnimations();
      restoreHeaderLogo();
    };
  }, [phase, mode, runId]);

  if (phase === "done") return null;

  const isReduced = mode === "reduced";
  const isQuick = mode === "quick";
  const isExiting = phase === "exiting";

  const overlay = (
    <div
      key={runId}
      data-theme="store"
      data-preloader-phase={phase}
      data-preloader-mode={mode}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`ss-preloader-root fixed inset-0 z-[9999] select-none ${
        isExiting ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <span className="sr-only">Đang tải</span>

      {/* Obsidian Curtain Layer (animated via clip-path on exit) */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="ss-preloader-curtain absolute inset-0 bg-[#0C0D10]"
        style={{ clipPath: "inset(0% 0% 0% 0%)" }}
      />

      {/* Brand Mark FLIP Layer (sits above the wiping curtain so mark flies unimpeded) */}
      {!isQuick && (
        <div
          className="fixed inset-0 z-10 flex flex-col items-center justify-center px-6 pointer-events-none"
          aria-hidden="true"
        >
          {/* Logo Mark */}
          <div
            ref={markWrapRef}
            className={`ss-preloader-mark-wrap relative w-[88px] h-[88px] sm:w-[108px] sm:h-[108px] flex items-center justify-center ${
              !isReduced && phase === "loading" ? "ss-preloader-breath" : ""
            }`}
          >
            <img
              ref={markMainImgRef}
              src={PRELOADER_CONFIG.markSrc}
              alt=""
              width={108}
              height={108}
              decoding="sync"
              className={`absolute inset-0 w-full h-full object-contain ${
                isReduced ? "opacity-100" : "ss-preloader-mark-reveal"
              }`}
              style={
                isReduced
                  ? undefined
                  : {
                      "--ss-p-delay": `${PRELOADER_CONFIG.markDelayMs}ms`,
                      "--ss-p-dur": `${PRELOADER_CONFIG.markDurationMs}ms`,
                      "--ss-p-ease": PRELOADER_CONFIG.easeEnter,
                    }
              }
            />
            {/* Exact Header Square Mark pre-stacked for zero-jump crossfade during FLIP flight */}
            <img
              ref={markLandingImgRef}
              src={PRELOADER_CONFIG.headerLogoSrc}
              alt=""
              width={108}
              height={108}
              decoding="sync"
              className="absolute inset-0 w-full h-full object-cover opacity-0"
            />
          </div>

          {/* Wordmark + Tagline + Minimal Progress Hairline */}
          <div
            ref={copyGroupRef}
            className="mt-6 flex flex-col items-center"
          >
            {/* Character-by-character masked wordmark reveal */}
            <p className="m-0 font-display text-[18px] sm:text-[22px] font-extrabold uppercase tracking-[0.34em] pl-[0.34em] text-white whitespace-nowrap flex items-center overflow-hidden">
              {WORDMARK_CHARS.map((ch, idx) => (
                <span
                  key={`${ch}-${idx}`}
                  className={isReduced ? "inline-block" : "ss-preloader-char inline-block"}
                  style={
                    isReduced
                      ? undefined
                      : {
                          "--ss-p-delay": `${
                            PRELOADER_CONFIG.letterStartMs +
                            idx * PRELOADER_CONFIG.letterStaggerMs
                          }ms`,
                          "--ss-p-dur": `${PRELOADER_CONFIG.letterDurationMs}ms`,
                          "--ss-p-ease": PRELOADER_CONFIG.easeEnter,
                        }
                  }
                >
                  {ch}
                </span>
              ))}
            </p>

            {/* Tagline */}
            <p
              className={`mt-2.5 m-0 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] pl-[0.26em] text-white/55 whitespace-nowrap ${
                isReduced ? "" : "ss-preloader-tagline"
              }`}
              style={
                isReduced
                  ? undefined
                  : {
                      "--ss-p-delay": `${PRELOADER_CONFIG.taglineStartMs}ms`,
                      "--ss-p-dur": `${PRELOADER_CONFIG.taglineDurationMs}ms`,
                      "--ss-p-ease": PRELOADER_CONFIG.easeEnter,
                    }
              }
            >
              {PRELOADER_CONFIG.tagline}
            </p>

            {/* Minimal hairline progress indicator (scaleX only — zero width layout thrashing) */}
            {!isReduced && (
              <div className="mt-7 w-40 sm:w-48 h-[1px] bg-white/[0.14] overflow-hidden relative">
                <div
                  ref={progressFillRef}
                  className="h-full w-full origin-left"
                  style={{
                    transform: "scaleX(0)",
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0.45) 0%, #FFFFFF 84%, #C8102E 100%)",
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(overlay, document.body);
  }
  return overlay;
};

export default BrandPreloader;
