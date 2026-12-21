import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { formatVND, getDiscountedPrice } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { ProductImage } from "components/ui";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import {
  FOCAL_OBJECT_POSITION,
  buildOverlayBackground,
  resolveHeroImageUrl,
} from "constants/heroSlidePresets";

const SLIDE_SPRING = [0.22, 1, 0.36, 1];

const getBackgroundMotionProps = (effect, direction, durationSec, isPreview) => {
  const mode = String(effect || "KEN_BURNS").toUpperCase();
  if (mode === "SLIDE_LEFT") {
    return {
      initial: { opacity: 0.4, x: direction >= 0 ? "5%" : "-5%", scale: 1.02 },
      animate: { opacity: 1, x: "0%", scale: 1 },
      exit: { opacity: 0, x: direction >= 0 ? "-4%" : "4%" },
      transition: { duration: 0.72, ease: SLIDE_SPRING },
    };
  }
  if (mode === "ZOOM_OUT") {
    return {
      initial: { opacity: 0, scale: 1.09 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 1.02 },
      transition: { duration: isPreview ? 0.65 : 1.15, ease: SLIDE_SPRING },
    };
  }
  if (mode === "FADE") {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.75, ease: "easeInOut" },
    };
  }
  // KEN_BURNS default — cinematic crossfade + slow smooth scale settle
  return {
    initial: { opacity: 0, scale: 1.02 },
    animate: { opacity: 1, scale: isPreview ? 1.04 : 1.08 },
    exit: { opacity: 0 },
    transition: {
      opacity: { duration: 0.85, ease: SLIDE_SPRING },
      scale: { duration: Math.max(4, durationSec), ease: "linear" },
    },
  };
};

const formatCounter = (num) => String(num).padStart(2, "0");

const HeroSlideshow = ({
  slides = [],
  products = [],
  previewMode = false,
  previewDevice = "desktop", // "desktop" | "tablet" | "mobile"
  autoPlay = true,
  className = "",
  onActiveSlideChange,
}) => {
  const isBrowserMobile = useIsMobileViewport(640);
  const effectiveMobile = previewMode
    ? previewDevice === "mobile"
    : isBrowserMobile;
  const effectiveCompact = previewMode && previewDevice !== "desktop";

  const safeSlides = useMemo(
    () => (Array.isArray(slides) && slides.length > 0 ? slides : []),
    [slides]
  );

  const [[activeIndex, direction], setSlideState] = useState([0, 1]);
  const [paused, setPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState({});
  const touchStartXRef = useRef(null);

  // Keep active index strictly in bounds when slides list updates
  const safeIndex =
    safeSlides.length > 0 ? activeIndex % safeSlides.length : 0;
  const slide = safeSlides[safeIndex];
  const slideCount = safeSlides.length;

  useEffect(() => {
    if (safeSlides.length > 0 && activeIndex >= safeSlides.length) {
      setSlideState([0, 1]);
    }
  }, [safeSlides.length, activeIndex]);

  useEffect(() => {
    if (onActiveSlideChange && slide) {
      onActiveSlideChange(slide, safeIndex);
    }
  }, [onActiveSlideChange, slide, safeIndex]);

  const durationMs = Math.min(
    15000,
    Math.max(2500, Number(slide?.autoplayDurationMs) || 6500)
  );
  const durationSec = durationMs / 1000;

  // Preload next slide image for instantaneous flicker-free transitions
  useEffect(() => {
    if (slideCount <= 1 || typeof Image === "undefined") return;
    const nextSlide = safeSlides[(safeIndex + 1) % slideCount];
    const nextRaw =
      effectiveMobile && nextSlide?.mobileImageUrl
        ? nextSlide.mobileImageUrl
        : nextSlide?.imageUrl;
    const resolved = resolveHeroImageUrl(nextRaw);
    if (resolved) {
      const preloader = new Image();
      preloader.src = resolved;
    }
  }, [safeSlides, safeIndex, slideCount, effectiveMobile]);

  // Auto-advance timer (respects pause, slide count, and prefers-reduced-motion)
  useEffect(() => {
    if (!autoPlay || paused || slideCount <= 1) return undefined;
    if (
      !previewMode &&
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setSlideState(([prev]) => [(prev + 1) % slideCount, 1]);
    }, durationMs);
    return () => clearTimeout(timer);
  }, [autoPlay, paused, slideCount, safeIndex, durationMs, previewMode]);

  const goTo = (targetIdx) => {
    if (slideCount <= 1) return;
    const normalized = ((targetIdx % slideCount) + slideCount) % slideCount;
    if (normalized === safeIndex) return;
    const nextDir = normalized > safeIndex ? 1 : -1;
    setSlideState([normalized, nextDir]);
  };

  const goPrev = () => {
    if (slideCount <= 1) return;
    setSlideState(([prev]) => [(prev - 1 + slideCount) % slideCount, -1]);
  };

  const goNext = () => {
    if (slideCount <= 1) return;
    setSlideState(([prev]) => [(prev + 1) % slideCount, 1]);
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || slideCount <= 1) return;
    const delta = e.changedTouches[0].clientX - touchStartXRef.current;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goPrev();
      else goNext();
    }
    touchStartXRef.current = null;
  };

  const handleKeyDown = (e) => {
    if (slideCount <= 1) return;
    if (e.key === "ArrowLeft") goPrev();
    if (e.key === "ArrowRight") goNext();
  };

  const spotlightProduct = useMemo(() => {
    if (!slide || slide.showSpotlight === false) return null;
    const list = Array.isArray(products)
      ? products.filter((p) => p && p.status !== false)
      : [];
    if (list.length === 0) return null;
    if (slide.spotlightProductId) {
      const pinned = list.find(
        (p) => Number(p.id) === Number(slide.spotlightProductId)
      );
      if (pinned) return pinned;
    }
    const inStock = list.filter((p) => p.inStock);
    const pool = inStock.length > 0 ? inStock : list;
    return pool[safeIndex % pool.length];
  }, [slide, products, safeIndex]);

  if (!slide) {
    return null;
  }

  const rawImage =
    effectiveMobile && slide.mobileImageUrl
      ? slide.mobileImageUrl
      : slide.imageUrl;
  const resolvedImage = resolveHeroImageUrl(rawImage);
  const imageBroken = !resolvedImage || Boolean(failedUrls[resolvedImage]);

  const isLightTheme = String(slide.textTheme || "LIGHT").toUpperCase() === "LIGHT";
  const align = String(slide.textAlign || "LEFT").toUpperCase();
  const isCentered = align === "CENTER";
  const isRight = align === "RIGHT";

  const overlayCss = buildOverlayBackground(
    slide.overlayStyle,
    slide.overlayOpacity
  );
  const focalPosition =
    FOCAL_OBJECT_POSITION[String(slide.focalPoint || "CENTER").toUpperCase()] ||
    "center center";
  const accentColor = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(
    String(slide.accentColor || "").trim()
  )
    ? slide.accentColor.trim()
    : "#C8102E";

  const bgMotion = getBackgroundMotionProps(
    slide.transitionEffect,
    direction,
    durationSec,
    previewMode
  );

  const stageHeightClass = previewMode
    ? previewDevice === "mobile"
      ? "min-h-[460px]"
      : previewDevice === "tablet"
      ? "min-h-[420px]"
      : "min-h-[340px] sm:min-h-[380px]"
    : "";

  const stageHeightStyle = previewMode
    ? undefined
    : isLightTheme
    ? {
        height: "calc(100dvh - var(--ss-topbar-height, 0px))",
        minHeight: "520px",
        maxHeight: "1080px",
      }
    : {
        height:
          "calc(100dvh - var(--ss-topbar-height, 0px) - var(--ss-header-height, 64px))",
        minHeight: "500px",
        maxHeight: "1080px",
      };

  const renderCta = (label, url, isPrimary) => {
    if (!label) return null;
    const baseClasses = isPrimary
      ? isLightTheme
        ? "group inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#0C0D10] font-bold uppercase tracking-[0.1em] hover:bg-[#E6E6EA] transition-all duration-200 no-underline shadow-[0_8px_24px_-8px_rgba(255,255,255,0.35)]"
        : "group inline-flex items-center justify-center gap-2 rounded-full bg-[#0C0D10] text-white font-bold uppercase tracking-[0.1em] hover:bg-[#23262E] transition-all duration-200 no-underline"
      : isLightTheme
      ? "group inline-flex items-center justify-center gap-2 pb-1.5 bg-transparent text-white font-bold uppercase tracking-[0.12em] border-b border-white/75 hover:border-[#E07A2F] hover:text-[#F5F5F7] transition-all duration-200 no-underline"
      : "group inline-flex items-center justify-center gap-2 pb-1.5 bg-transparent text-[#0C0D10] font-bold uppercase tracking-[0.12em] border-b border-[#0C0D10]/70 hover:border-[#E07A2F] transition-all duration-200 no-underline";
    const sizeClasses = previewMode
      ? isPrimary
        ? "min-h-[38px] px-5 text-[12px]"
        : "min-h-[34px] px-1 text-[11.5px]"
      : isPrimary
      ? "min-h-[46px] sm:min-h-[50px] px-6 sm:px-8 text-[12px] sm:text-[12.5px] whitespace-nowrap"
      : "min-h-[40px] px-1 text-[12px] sm:text-[12.5px] whitespace-nowrap";

    const content = (
      <>
        <span>{label}</span>
        {isPrimary && (
          <ArrowRight
            className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        )}
      </>
    );

    if (previewMode || !url) {
      return (
        <span className={`${baseClasses} ${sizeClasses} cursor-default`}>
          {content}
        </span>
      );
    }

    if (/^https?:\/\//i.test(url)) {
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${baseClasses} ${sizeClasses}`}
        >
          {content}
        </a>
      );
    }

    return (
      <Link to={url} className={`${baseClasses} ${sizeClasses}`}>
        {content}
      </Link>
    );
  };

  const renderSpotlight = () => {
    if (!spotlightProduct) return null;
    const cardInner = (
      <>
        <div
          className={`${
            previewMode ? "w-10 h-12" : "w-16 h-20"
          } rounded-xl overflow-hidden bg-[#EFEFF2] shrink-0`}
        >
          <ProductImage
            src={spotlightProduct.thumbnail}
            alt={spotlightProduct.name}
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-slow"
          />
        </div>
        <div className="flex-1 min-w-0 text-left">
          <p
            className="text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] m-0 truncate"
            style={{ color: accentColor }}
          >
            Sẵn kho · {spotlightProduct.brand || "StyleStore"}
          </p>
          <p
            className={`${
              previewMode ? "text-xs" : "text-[14px]"
            } font-bold text-[#0A0A0A] line-clamp-1 mt-0.5 m-0`}
          >
            {spotlightProduct.name}
          </p>
          <p
            className={`${
              previewMode ? "text-xs" : "text-[14px]"
            } font-mono font-bold text-[#0A0A0A] mt-1 ss-price m-0`}
          >
            {spotlightProduct.hasPriceRange
              ? `Từ ${formatVND(getDiscountedPrice(spotlightProduct))}`
              : formatVND(getDiscountedPrice(spotlightProduct))}
          </p>
        </div>
        {!previewMode && (
          <span className="w-9 h-9 rounded-full bg-[#0C0D10] text-white inline-flex items-center justify-center shrink-0 group-hover:bg-[#E07A2F] transition-colors">
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </span>
        )}
      </>
    );

    const cardClass = previewMode
      ? "w-full max-w-[200px] bg-white/95 backdrop-blur-md text-[#0C0D10] border border-white/40 rounded-xl p-2 flex items-center gap-2 overflow-hidden no-underline"
      : "group w-full max-w-[350px] bg-white/95 backdrop-blur-xl text-[#0C0D10] border border-white/60 rounded-2xl p-2.5 sm:p-3 flex items-center gap-3.5 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.45)] hover:bg-white transition-all duration-200 no-underline";

    if (previewMode) {
      return <div className={cardClass}>{cardInner}</div>;
    }

    return (
      <Link to={ROUTES.SHOP.DETAILS(spotlightProduct.id)} className={cardClass}>
        {cardInner}
      </Link>
    );
  };

  return (
    <section
      className={`relative overflow-hidden outline-none ${
        isLightTheme ? "bg-[#0A0A0A] text-white" : "bg-[#F4F2EE] text-[#0A0A0A]"
      } ${className}`.trim()}
      aria-roledescription="carousel"
      aria-label="Bộ sưu tập nổi bật StyleStore"
      tabIndex={slideCount > 1 && !previewMode ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => {
        if (!previewMode) setPaused(true);
      }}
      onMouseLeave={() => {
        if (!previewMode) setPaused(false);
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`relative ${stageHeightClass} flex items-end`.trim()}
        style={stageHeightStyle}
      >
        {/* Background Layer with Smooth Overlapping Crossfade / Ken Burns / Slide */}
        <div className="absolute inset-0 overflow-hidden bg-[#0A0A0A]">
          <AnimatePresence initial={false}>
            <motion.div
              key={`${slide.id ?? safeIndex}-${resolvedImage}`}
              initial={bgMotion.initial}
              animate={bgMotion.animate}
              exit={bgMotion.exit}
              transition={bgMotion.transition}
              className="absolute inset-0 will-change-transform"
            >
              {!imageBroken ? (
                <img
                  src={resolvedImage}
                  alt={slide.imageAlt || slide.headline || "StyleStore Banner"}
                  loading="eager"
                  fetchpriority="high"
                  style={{ objectPosition: focalPosition }}
                  className="w-full h-full object-cover"
                  onError={() => {
                    setFailedUrls((prev) => ({
                      ...prev,
                      [resolvedImage]: true,
                    }));
                  }}
                />
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background:
                      "radial-gradient(circle at 75% 28%, rgba(225,45,57,0.28) 0%, transparent 50%), linear-gradient(135deg, #060B15 0%, #0F1A30 58%, #16223D 100%)",
                  }}
                  aria-hidden="true"
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Configurable Gradient Overlay */}
          {overlayCss !== "none" && (
            <div
              className="absolute inset-0 pointer-events-none transition-all duration-slow"
              style={{ background: overlayCss }}
              aria-hidden="true"
            />
          )}

          {/* Bottom Vignette for Crisp Gymshark Editorial Contrast */}
          <div
            className="absolute inset-x-0 bottom-0 h-60 pointer-events-none"
            style={{
              background: isLightTheme
                ? "linear-gradient(to top, rgba(10,10,10,0.82) 0%, rgba(10,10,10,0.34) 55%, transparent 100%)"
                : "linear-gradient(to top, rgba(244,242,238,0.88) 0%, rgba(244,242,238,0.28) 55%, transparent 100%)",
            }}
            aria-hidden="true"
          />
          {/* Top Scrim for Transparent Fixed Header Readability */}
          {!previewMode && isLightTheme && (
            <div
              className="absolute inset-x-0 top-0 h-28 pointer-events-none"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(10,10,10,0.52) 0%, transparent 100%)",
              }}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Foreground Message & Spotlight (Bottom-Anchored Editorial Composition) */}
        <div
          className={`relative z-10 w-full ${
            previewMode
              ? effectiveCompact
                ? "px-5 pt-16 pb-20"
                : "px-8 sm:px-12 pt-16 pb-20"
              : "ss-container pt-20 sm:pt-24 lg:pt-28 pb-20 sm:pb-24"
          }`}
        >
          <div
            className={`grid grid-cols-1 gap-6 sm:gap-8 items-end ${
              !effectiveCompact && !isCentered && spotlightProduct
                ? "lg:grid-cols-12"
                : ""
            }`}
          >
            <div
              className={`${
                !effectiveCompact && !isCentered && spotlightProduct
                  ? "lg:col-span-7"
                  : ""
              } ${
                isCentered
                  ? "text-center mx-auto max-w-3xl"
                  : isRight
                  ? "text-right ml-auto max-w-2xl"
                  : "text-left max-w-2xl"
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={slide.id ?? safeIndex}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.34, ease: SLIDE_SPRING }}
                  className={`flex flex-col ${
                    previewMode ? "gap-3" : "gap-4 sm:gap-5"
                  } ${
                    isCentered
                      ? "items-center"
                      : isRight
                      ? "items-end"
                      : "items-start"
                  }`}
                >
                  {slide.eyebrow && (
                    <span
                      className={`inline-flex items-center gap-2 w-fit text-[11.5px] sm:text-[12.5px] font-mono font-bold uppercase tracking-[0.2em] ${
                        isLightTheme ? "text-white/90" : "text-[#0A0A0A]/80"
                      }`}
                    >
                      <span
                        className="w-4 h-[2px] shrink-0"
                        style={{ backgroundColor: accentColor }}
                      />
                      <span>{slide.eyebrow}</span>
                    </span>
                  )}

                  <h1
                    className={`ss-athletic-heading font-extrabold leading-[1.02] tracking-[-0.035em] m-0 max-w-full break-words [overflow-wrap:anywhere] ${
                      isLightTheme ? "text-white" : "text-[#0C0D10]"
                    }`}
                    style={{
                      fontSize: previewMode
                        ? effectiveMobile
                          ? "1.75rem"
                          : "2.35rem"
                        : "clamp(2.25rem, 5.4vw, 4.65rem)",
                    }}
                  >
                    {slide.headline || "Tiêu đề banner"}
                    {slide.accentLine && (
                      <span
                        className={`block mt-1 ${
                          isLightTheme ? "text-white/85" : "text-[#0A0A0A]/75"
                        }`}
                      >
                        {slide.accentLine}
                      </span>
                    )}
                  </h1>

                  {slide.subtitle && (
                    <p
                      className={`${
                        previewMode
                          ? "text-xs sm:text-[14px] max-w-lg"
                          : "text-sm sm:text-[15px] max-w-lg"
                      } leading-relaxed m-0 ${
                        isLightTheme ? "text-white/85" : "text-[#3F3F46]"
                      }`}
                    >
                      {slide.subtitle}
                    </p>
                  )}

                  {(slide.primaryCtaLabel || slide.secondaryCtaLabel) && (
                    <div
                      className={`flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 ${
                        isCentered
                          ? "justify-center"
                          : isRight
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      {renderCta(
                        slide.primaryCtaLabel,
                        slide.primaryCtaUrl,
                        true
                      )}
                      {renderCta(
                        slide.secondaryCtaLabel,
                        slide.secondaryCtaUrl,
                        false
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Floating Product Spotlight Card */}
            {spotlightProduct && !isCentered && !effectiveMobile && (
              <div
                className={
                  !effectiveCompact
                    ? "lg:col-span-5 lg:flex lg:justify-end lg:pb-8"
                    : "flex justify-start"
                }
              >
                {renderSpotlight()}
              </div>
            )}
          </div>
        </div>

        {/* TRIONN-Signature Circular Scroll Cue (Centered so it never collides with bottom-left Feedback FAB) */}
        {!previewMode && (
          <a
            href="#flagship-hub"
            aria-label="Cuộn xuống khám phá StyleStore"
            className={`hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full border backdrop-blur-md absolute bottom-6 left-1/2 -translate-x-1/2 z-20 transition-all hover:translate-y-0.5 ${
              isLightTheme
                ? "border-white/30 bg-[#0C0D10]/35 text-white hover:bg-white hover:text-[#0C0D10]"
                : "border-[#0C0D10]/25 bg-white/60 text-[#0C0D10] hover:bg-[#0C0D10] hover:text-white"
            }`}
          >
            <ArrowDown className="w-4 h-4" aria-hidden="true" />
          </a>
        )}

        {/* Bottom-Right Minimal Glass Pill Control Dock (Prev/Next + Counter + Segments + Pause) */}
        {slideCount > 1 && (
          <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 lg:right-10 z-20 flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 rounded-full bg-[#0C0D10]/70 backdrop-blur-md border border-white/15 whitespace-nowrap">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Banner trước"
              className="hidden sm:inline-flex w-7 h-7 rounded-full text-white/85 hover:text-white hover:bg-white/15 bg-transparent border-0 items-center justify-center transition-colors cursor-pointer p-0 shrink-0"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-[11px] sm:text-[11.5px] font-mono font-bold text-white/95 tabular-nums tracking-[0.06em] whitespace-nowrap shrink-0">
              {formatCounter(safeIndex + 1)}/{formatCounter(slideCount)}
            </span>
            <div className="flex items-center gap-1.5">
              {safeSlides.map((s, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={s.id ?? idx}
                    type="button"
                    onClick={() => goTo(idx)}
                    aria-label={`Chuyển đến banner ${idx + 1}`}
                    aria-current={active ? "true" : undefined}
                    className={`relative h-[2px] border-0 overflow-hidden transition-all cursor-pointer p-0 ${
                      active
                        ? "w-10 bg-white/30"
                        : "w-4 bg-white/35 hover:bg-white/75"
                    }`}
                  >
                    {active && (
                      <motion.span
                        key={`${safeIndex}-${paused}-${autoPlay}`}
                        initial={{ scaleX: autoPlay && !paused ? 0 : 1 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: autoPlay && !paused ? durationSec : 0.2,
                          ease: "linear",
                        }}
                        style={{
                          transformOrigin: "left center",
                          backgroundColor: "#FFFFFF",
                        }}
                        className="absolute inset-0 block"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={goNext}
              aria-label="Banner tiếp theo"
              className="hidden sm:inline-flex w-7 h-7 rounded-full text-white/85 hover:text-white hover:bg-white/15 bg-transparent border-0 items-center justify-center transition-colors cursor-pointer p-0 shrink-0"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Tiếp tục chạy banner" : "Tạm dừng banner"}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 bg-transparent border-0 cursor-pointer p-0 shrink-0"
            >
              {paused ? (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroSlideshow;
