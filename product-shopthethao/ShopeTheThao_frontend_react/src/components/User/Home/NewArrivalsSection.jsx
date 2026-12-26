import React, {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { compareByStockFirst } from "context/ShopContext";
import { ProductCard, ProductGridSkeleton } from "components/ui";
import {
  EMPTY_ID_SET,
  hasRealProductPhoto,
  preferUnique,
} from "./FeaturedShowcaseSection";

const NEW_ARRIVALS_LIMIT = 10;
const AUTOPLAY_MS = 2500;
const TOP_DROP_COUNT = 3;

/**
 * Pure selector: newest products (stock-first, then id desc), preferring items
 * that are NOT already pinned in the gallery above (`excludeIds`).
 */
export const selectNewArrivals = (activeProducts, excludeIds = EMPTY_ID_SET) => {
  const withRealImage = activeProducts.filter(hasRealProductPhoto);
  const source = withRealImage.length >= 4 ? withRealImage : activeProducts;
  const sorted = [...source].sort(
    (a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id),
  );
  return preferUnique(sorted, excludeIds, NEW_ARRIVALS_LIMIT);
};

const pad2 = (n) => String(n).padStart(2, "0");
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const NewArrivalCard = memo(({ product, idx, onQuickView }) => {
  const isTopDrop = idx < TOP_DROP_COUNT;
  return (
    <div className="flex flex-col self-stretch w-[54%] min-[375px]:w-[43.5%] sm:w-[31%] lg:w-[23.5%] xl:w-[18.8%] shrink-0 snap-start">
      <div className="mb-1.5 flex items-center" aria-hidden="true">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-[3px] text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-[0.06em] tabular-nums leading-none ${
            isTopDrop
              ? "bg-[#0C0D10] text-white"
              : "bg-[#F6F5F2] text-[#0C0D10] border border-[#0C0D10]/15"
          }`}
        >
          {isTopDrop && (
            <span
              data-keep-round="true"
              className="w-1.5 h-1.5 rounded-full bg-[#FF4D5E]"
            />
          )}
          {isTopDrop ? `Mới · ${pad2(idx + 1)}` : pad2(idx + 1)}
        </span>
      </div>
      <ProductCard
        product={product}
        priority={idx < 4}
        onQuickView={onQuickView}
        className="flex-1"
      />
    </div>
  );
});
NewArrivalCard.displayName = "NewArrivalCard";

/**
 * props:
 *   products     pre-selected newest list (see selectNewArrivals)
 *   loading      catalog loading flag
 *   onQuickView  stable (product) => void
 *
 * Scroll progress rail + counter + prev/next disabled state are written
 * straight to the DOM (rAF-throttled) — zero React renders per scroll frame.
 */
const NewArrivalsSection = ({ products, loading = false, onQuickView }) => {
  const prefersReducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === "undefined" ? true : !document.hidden,
  );

  const sectionRef = useRef(null);
  const railRef = useRef(null);
  const fillRef = useRef(null);
  const counterRef = useRef(null);
  const prevBtnRef = useRef(null);
  const nextBtnRef = useRef(null);
  const rafRef = useRef(0);
  const holdTimerRef = useRef(null);
  const metricsRef = useRef({ clientW: 0, scrollW: 0, max: 0, step: 280 });

  const count = products.length;
  const countRef = useRef(count);
  countRef.current = count;
  const behavior = prefersReducedMotion ? "auto" : "smooth";

  /* ---- DOM-only progress paint (no React state) ---- */
  const paint = useCallback(() => {
    rafRef.current = 0;
    const el = railRef.current;
    if (!el) return;
    const { clientW, scrollW, max } = metricsRef.current;
    const total = countRef.current;
    const left = el.scrollLeft;
    let progress = 1;
    if (max > 2 && scrollW > 0) {
      const ratio = clamp(left / max, 0, 1);
      const visibleShare = clientW / scrollW;
      progress = clamp(visibleShare + ratio * (1 - visibleShare), visibleShare, 1);
    }
    if (fillRef.current) {
      fillRef.current.style.transform = `scaleX(${clamp(progress, 0.05, 1).toFixed(4)})`;
    }
    if (counterRef.current) {
      counterRef.current.textContent = pad2(
        clamp(Math.round(progress * total), 1, Math.max(1, total)),
      );
    }
    if (prevBtnRef.current) prevBtnRef.current.disabled = max <= 2 || left <= 2;
    if (nextBtnRef.current) {
      nextBtnRef.current.disabled = max <= 2 || left >= max - 2;
    }
  }, []);

  const schedulePaint = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(paint);
  }, [paint]);

  /* ---- Cached geometry (ResizeObserver) — never measured in the interval ---- */
  const measure = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const first = el.firstElementChild;
    const cs = window.getComputedStyle(el);
    const gap = parseFloat(cs.columnGap || cs.gap || "16") || 16;
    metricsRef.current = {
      clientW: el.clientWidth,
      scrollW: el.scrollWidth,
      max: Math.max(0, el.scrollWidth - el.clientWidth),
      step: first
        ? Math.round(first.getBoundingClientRect().width + gap)
        : Math.max(280, Math.round(el.clientWidth * 0.5)),
    };
    schedulePaint();
  }, [schedulePaint]);

  const hasRail = !loading && count > 0;

  useEffect(() => {
    if (!hasRail) return undefined;
    const el = railRef.current;
    if (!el) return undefined;
    measure();
    el.addEventListener("scroll", schedulePaint, { passive: true });
    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    } else {
      window.addEventListener("resize", measure);
    }
    return () => {
      el.removeEventListener("scroll", schedulePaint);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", measure);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [hasRail, count, measure, schedulePaint]);

  useEffect(
    () => () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    },
    [],
  );

  /* ---- Off-screen & hidden-tab pause ---- */
  useEffect(() => {
    const onVisibilityChange = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const autoActive =
    !prefersReducedMotion &&
    !paused &&
    inView &&
    tabVisible &&
    hasRail &&
    count > 1;

  useEffect(() => {
    if (!autoActive) return undefined;
    const id = setInterval(() => {
      if (document.hidden) return;
      if (document.documentElement.dataset.homeQuickView) return;
      const el = railRef.current;
      if (!el) return;
      const { max, step } = metricsRef.current;
      if (max <= 8) return;
      if (el.scrollLeft >= max - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      el.scrollTo({
        left: Math.min(max, el.scrollLeft + step),
        behavior: "smooth",
      });
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [autoActive]);

  /* ---- Pause helpers ---- */
  const holdPause = useCallback((ms) => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    setPaused(true);
    holdTimerRef.current = setTimeout(() => setPaused(false), ms);
  }, []);

  const handleTouchStart = useCallback(() => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    setPaused(true);
  }, []);
  const handleTouchEnd = useCallback(() => holdPause(AUTOPLAY_MS), [holdPause]);
  const handleMouseEnter = useCallback(() => setPaused(true), []);
  const handleMouseLeave = useCallback(() => setPaused(false), []);
  const handleBlurCapture = useCallback((e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
  }, []);

  const scrollByStep = useCallback(
    (dir) => {
      const el = railRef.current;
      if (!el) return;
      const { max, step } = metricsRef.current;
      holdPause(6000);
      el.scrollTo({
        left: clamp(el.scrollLeft + dir * step, 0, max),
        behavior,
      });
    },
    [behavior, holdPause],
  );
  const handlePrev = useCallback(() => scrollByStep(-1), [scrollByStep]);
  const handleNext = useCallback(() => scrollByStep(1), [scrollByStep]);

  const navBtnCls =
    "inline-flex items-center justify-center w-10 h-10 shrink-0 bg-white text-[#0C0D10] border border-[#0C0D10]/25 hover:bg-[#0C0D10] hover:text-white hover:border-[#0C0D10] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-[#0C0D10] disabled:hover:border-[#0C0D10]/25";

  return (
    <section
      id="new-arrivals"
      ref={sectionRef}
      className="relative bg-white border-t border-[#0C0D10]/[0.08] overflow-hidden py-9 sm:py-12 lg:py-14"
      aria-labelledby="new-arrivals-heading"
    >
      <div className="relative z-10 ss-container">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4 mb-5 sm:mb-7 pb-4 border-b border-[#0C0D10]/[0.08]">
          <div className="flex flex-col gap-1.5 min-w-0">
            <h2
              id="new-arrivals-heading"
              className="font-display font-extrabold text-[clamp(1.45rem,2.6vw,2.15rem)] text-[#0C0D10] m-0 leading-[1.08] tracking-[-0.03em]"
            >
              Hàng Mới Về
            </h2>
            <p className="text-[13px] sm:text-[14px] text-[#4A4D55] m-0 leading-relaxed">
              Thiết kế vừa cập kho — ưu tiên sẵn size, giao nhanh 1–4 ngày.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasRail && count > 1 && (
              <>
                <button
                  ref={prevBtnRef}
                  type="button"
                  onClick={handlePrev}
                  aria-label="Xem sản phẩm trước"
                  className={navBtnCls}
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  ref={nextBtnRef}
                  type="button"
                  onClick={handleNext}
                  aria-label="Xem sản phẩm tiếp theo"
                  className={navBtnCls}
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}
            <Link
              to="/products?sort=newest"
              className="group inline-flex items-center gap-2 min-h-[40px] px-4 sm:px-5 bg-[#0C0D10] text-white text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.08em] hover:bg-[#C8102E] transition-colors no-underline whitespace-nowrap"
            >
              <span>Xem tất cả</span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {loading ? (
          <ProductGridSkeleton
            count={5}
            colsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
          />
        ) : count > 0 ? (
          <>
            <div
              ref={railRef}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onFocusCapture={handleMouseEnter}
              onBlurCapture={handleBlurCapture}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              className="flex overflow-x-auto snap-x snap-mandatory ss-no-scrollbar gap-3 sm:gap-4 pb-2 pt-0.5"
            >
              {products.map((product, idx) => (
                <NewArrivalCard
                  key={`new-${product.id}`}
                  product={product}
                  idx={idx}
                  onQuickView={onQuickView}
                />
              ))}
            </div>

            {/* Minimal Architectural Progress Rail (GPU scaleX transform, DOM-driven) */}
            <div className="mt-4 sm:mt-6 flex items-center gap-3.5">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#666A73] shrink-0">
                <span
                  data-keep-round="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    autoActive
                      ? "bg-[#047857] animate-pulse motion-reduce:animate-none"
                      : "bg-[#A1A6B3]"
                  }`}
                  aria-hidden="true"
                />
                {prefersReducedMotion
                  ? "Vuốt xem"
                  : paused
                    ? "Tạm dừng"
                    : "Tự trượt"}
              </span>
              <div
                className="flex-1 h-[2px] bg-[#0C0D10]/10 overflow-hidden"
                aria-hidden="true"
              >
                <div
                  ref={fillRef}
                  className="h-full w-full origin-left bg-[#0C0D10] will-change-transform"
                  style={{ transform: "scaleX(0.25)" }}
                />
              </div>
              <span
                className="text-[11px] font-mono font-bold text-[#0C0D10] tabular-nums shrink-0"
                aria-hidden="true"
              >
                <span ref={counterRef}>01</span>{" "}
                <span className="text-[#8B8F99]">/ {pad2(count)}</span>
              </span>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
};

export default memo(NewArrivalsSection);
