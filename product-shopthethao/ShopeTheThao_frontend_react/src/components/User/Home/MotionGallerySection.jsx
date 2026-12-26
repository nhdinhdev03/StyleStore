import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  formatVND,
  getDiscountedPrice,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import motionShowcaseApi from "api/Admin/MotionShowcase/motionShowcaseApi";
import { ProductImage } from "components/ui";
import { subscribeLiveSync } from "utils/liveSync";

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "RUNNING", label: "Chạy bộ & Giày" },
  { key: "APPAREL", label: "Trang phục" },
  { key: "DEALS", label: "Ưu đãi" },
];

// Accent/case-insensitive keyword matching (Vietnamese + English). Text is normalized to unaccented lowercase
// ASCII so "Giày Bóng Đá" and "giay bong da" both match; keywords match on whole-word boundaries.
const normalizeSearchText = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

const buildKeywordRegex = (keywords) =>
  new RegExp(`(?:^|[^a-z0-9])(?:${keywords.join("|")})(?=$|[^a-z0-9])`);

// Footwear + running + football boots + socks/gloves/bags/accessories
const RUNNING_REGEX = buildKeywordRegex([
  "chay bo", "chay", "run", "runs", "running", "runner", "jogging", "marathon", "trail",
  "giay", "giay bong da", "giay da banh", "giay chay", "giay the thao", "giay tap",
  "shoe", "shoes", "footwear", "sneaker", "sneakers", "boot", "boots", "cleat", "cleats",
  "football boot", "football boots", "soccer boot", "soccer boots", "futsal", "turf",
  "dep", "sandal", "sandals", "slide", "slides", "dinh",
  "vo", "tat", "sock", "socks", "non", "mu", "cap", "hat",
  "gang", "gang tay", "glove", "gloves", "phu kien", "accessory", "accessories",
  "balo", "backpack", "tui", "bag", "binh nuoc", "bottle", "bang tran", "headband",
]);

const NON_APPAREL_FOOTBALL_REGEX = buildKeywordRegex(["da banh", "bong da"]);

// Jerseys, kits, tees, hoodies, shorts, leggings, jackets, training wear
const APPAREL_REGEX = buildKeywordRegex([
  "ao", "quan", "khoac", "ao khoac", "ao thun", "ao phong", "ao dau", "ao bong da", "ao da banh",
  "do bong da", "do da banh", "quan bong da", "quan da banh", "bo quan ao", "bo do", "set do",
  "do the thao", "bo the thao", "do tap", "ao tap", "quan tap", "tap", "tap luyen", "training",
  "jersey", "jerseys", "kit", "kits", "shirt", "shirts", "tee", "tees", "polo", "tank", "top", "tops",
  "hoodie", "hoodies", "sweater", "sweatshirt", "pullover", "gile", "vest", "tracksuit",
  "short", "shorts", "quan short", "legging", "leggings", "quan legging", "jogger", "joggers",
  "quan jogger", "pant", "pants", "sweatpants", "quan dai", "tight", "tights",
  "jacket", "jackets", "windbreaker", "bra", "bra the thao", "vay", "skirt", "dress",
]);

const isProductDiscounted = (p) => {
  const sale = getDiscountedPrice(p);
  const compare = Number(p.compareAtPrice ?? 0);
  const pct = Number(p.discountPercentage ?? p.discount ?? 0);
  return compare > sale || pct > 0;
};

const getDiscountPct = (p) => {
  const sale = getDiscountedPrice(p);
  const compare = Number(p.compareAtPrice ?? 0);
  if (compare > sale && compare > 0) {
    return Math.round(((compare - sale) / compare) * 100);
  }
  return Math.round(Number(p.discountPercentage ?? p.discount ?? 0));
};

const matchesFilterHeuristic = (p, filterKey, entry = null) => {
  if (!p) return false;
  if (filterKey === "DEALS") {
    return isProductDiscounted(p);
  }
  const text = normalizeSearchText(
    `${p.name || ""} ${p.category || ""} ${entry?.title || ""} ${entry?.tag || ""}`
  );
  if (filterKey === "RUNNING") {
    return (
      RUNNING_REGEX.test(text) ||
      (NON_APPAREL_FOOTBALL_REGEX.test(text) && !APPAREL_REGEX.test(text))
    );
  }
  if (filterKey === "APPAREL") {
    return APPAREL_REGEX.test(text);
  }
  return true;
};

const wrapOffset = (val, total) => {
  const half = total / 2;
  let wrapped = ((val % total) + total) % total;
  if (wrapped > half) wrapped -= total;
  return wrapped;
};

/**
 * Architectural 3D Motion Studio ("SPORT IN MOTION")
 * - Sculpted obsidian-carbon stage with reactive ambient aura per centered card
 * - 12-col Swiss editorial header with interactive collection filter lens
 * - Portrait 3:4 3D cylindrical cover-flow deck (60fps direct DOM rAF, 0 React re-renders/frame)
 * - Frosted-glass bottom command dock synced to centered card (clear of fixed corner FABs)
 */
const noopPinnedIdsChange = () => {};

const MotionGallerySection = ({
  products = [],
  catalogLoading = false,
  onPinnedIdsChange = noopPinnedIdsChange,
}) => {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const phaseRef = useRef(0);
  const targetShiftRef = useRef(0);
  const isHoveredRef = useRef(false);
  const pointerDownRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const dragStartPhaseRef = useRef(0);
  const dragMovedRef = useRef(false);
  const touchHoldRef = useRef(false);
  const touchResumeTimerRef = useRef(null);
  const lastRenderedPhaseRef = useRef(null);
  const lastStageWidthRef = useRef(0);
  const inViewRef = useRef(true);
  const lastActiveIdxRef = useRef(0);
  const wakeLoopRef = useRef(null);
  const emittedPinnedKeyRef = useRef("");
  const onPinnedIdsChangeRef = useRef(onPinnedIdsChange);
  onPinnedIdsChangeRef.current =
    typeof onPinnedIdsChange === "function" ? onPinnedIdsChange : noopPinnedIdsChange;
  useEffect(() => {
    return () => {
      if (touchResumeTimerRef.current) clearTimeout(touchResumeTimerRef.current);
    };
  }, []);

  const [activeFilter, setActiveFilter] = useState("ALL");
  const [activeIndex, setActiveIndex] = useState(0);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [pinnedConfigs, setPinnedConfigs] = useState([]);
  const [showcaseStatus, setShowcaseStatus] = useState("loading"); // "loading" | "ready" | "error"

  const loadPinnedConfigs = useCallback(async (signal) => {
    try {
      const list = await motionShowcaseApi.getActive(signal ? { signal } : {});
      if (Array.isArray(list)) {
        setPinnedConfigs(list);
        setShowcaseStatus("ready");
      }
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setPinnedConfigs([]);
        setShowcaseStatus("error");
      }
    }
  }, []);

  // Live Admin-to-Storefront sync: mount + cooldown-throttled focus/visibility + instant BE reconnect & cross-tab updates
  useEffect(() => {
    return subscribeLiveSync({
      onLoad: loadPinnedConfigs,
      storageKey: "stylestore_motion_showcase_updated",
      channelName: "stylestore_motion_showcase",
      cooldownMs: 10_000,
    });
  }, [loadPinnedConfigs]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    const onChange = (e) => setPrefersReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Strict 1:1 DB sync: display only Admin-enabled pinned products (zero phantom cards or clones)
  const resolvedPinnedEntries = useMemo(() => {
    if (showcaseStatus !== "ready" || pinnedConfigs.length === 0) return [];
    const productById = new Map();
    products.forEach((p) => {
      if (p && p.status !== false) productById.set(Number(p.id), p);
    });

    const resolveAura = (override, p, idx) => {
      const upper = String(override || "AUTO").toUpperCase();
      if (upper === "AMBER") return "amber";
      if (upper === "CRIMSON") return "crimson";
      if (upper === "SLATE") return "slate";
      return isProductDiscounted(p) ? "crimson" : idx % 2 === 0 ? "amber" : "slate";
    };

    return pinnedConfigs
      .filter((cfg) => cfg && cfg.isActive !== false && productById.has(Number(cfg.productId)))
      .map((cfg, idx) => {
        const p = productById.get(Number(cfg.productId));
        return {
          id: `pin-${cfg.id}`,
          kind: "product",
          tabGroup: String(cfg.tabGroup || "ALL").toUpperCase(),
          aura: resolveAura(cfg.auraTheme, p, idx),
          product: p,
          tag: cfg.customTag || p.brand || p.category || "StyleStore",
          title: cfg.customTitle || p.name,
          subtitle: p.category || p.brand || "Chính hãng 100%",
          priceText: p.hasPriceRange
            ? `Từ ${formatVND(getDiscountedPrice(p))}`
            : formatVND(getDiscountedPrice(p)),
          discountPct: getDiscountPct(p),
          to: ROUTES.SHOP.DETAILS(p.id),
        };
      });
  }, [showcaseStatus, pinnedConfigs, products]);

  // Emit the set of pinned PRODUCT ids actually rendered as product cards (only when the id-set changes)
  const pinnedProductIds = useMemo(
    () =>
      resolvedPinnedEntries
        .filter((entry) => entry.kind === "product" && entry.product)
        .map((entry) => Number(entry.product.id))
        .filter((id) => Number.isFinite(id)),
    [resolvedPinnedEntries]
  );

  useEffect(() => {
    const uniqueIds = [...new Set(pinnedProductIds)];
    const key = [...uniqueIds].sort((a, b) => a - b).join(",");
    if (key === emittedPinnedKeyRef.current) return;
    emittedPinnedKeyRef.current = key;
    onPinnedIdsChangeRef.current(uniqueIds);
  }, [pinnedProductIds]);

  const matchesTabEntry = useCallback((entry, filterKey) => {
    if (filterKey === "ALL") return true;
    return (
      entry.tabGroup === filterKey ||
      (entry.tabGroup === "ALL" && matchesFilterHeuristic(entry.product, filterKey, entry))
    );
  }, []);

  const visibleFilterTabs = useMemo(() => {
    if (resolvedPinnedEntries.length === 0) return [];
    const tabs = FILTER_TABS.filter(
      (t) => t.key === "ALL" || resolvedPinnedEntries.some((e) => matchesTabEntry(e, t.key))
    );
    return tabs.length > 1 ? tabs : [];
  }, [resolvedPinnedEntries, matchesTabEntry]);

  useEffect(() => {
    if (
      activeFilter !== "ALL" &&
      !visibleFilterTabs.some((t) => t.key === activeFilter)
    ) {
      setActiveFilter("ALL");
    }
  }, [activeFilter, visibleFilterTabs]);

  const galleryItems = useMemo(() => {
    if (activeFilter === "ALL") return resolvedPinnedEntries;
    return resolvedPinnedEntries.filter((entry) => matchesTabEntry(entry, activeFilter));
  }, [resolvedPinnedEntries, activeFilter, matchesTabEntry]);

  // Reset phase smoothly when filter lens switches
  useEffect(() => {
    phaseRef.current = 0;
    targetShiftRef.current = 0;
    lastActiveIdxRef.current = 0;
    setActiveIndex(0);
    wakeLoopRef.current?.();
  }, [activeFilter]);

  const layoutCards = useCallback((phase, stageWidth, total) => {
    if (total === 0) return;

    const isMobile = stageWidth < 640;
    const isTablet = stageWidth >= 640 && stageWidth < 1024;
    // Sculpted convex-to-concave architectural arc: center card hero-forward, sides sweep smoothly back
    const radiusX = isMobile ? 520 : isTablet ? 860 : 1240;
    const radiusZ = isMobile ? 150 : isTablet ? 220 : 290;
    const stepRad = isMobile ? 0.42 : isTablet ? 0.305 : 0.245;
    const arcDropY = isMobile ? 64 : isTablet ? 90 : 120;
    const visibleSpan = isMobile ? 2.2 : isTablet ? 2.9 : 3.6;

    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < total; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;

      const t = wrapOffset(i - phase, total);
      const absT = Math.abs(t);
      if (absT < closestDist) {
        closestDist = absT;
        closestIdx = i;
      }

      if (absT > visibleSpan + 0.55) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        el.style.visibility = "hidden";
        continue;
      }

      const angle = t * stepRad;
      const x = Math.sin(angle) * radiusX;
      // Gentle arched bridge: center card sits highest & closest; flanking cards fan smoothly outward & back
      const y = (1 - Math.cos(angle)) * arcDropY - 10;
      const z = -(1 - Math.cos(angle)) * radiusZ;
      // Fold perspective depth into scale and keep z=0 on a flat 2D z-index hit-test plane
      const depthScale = 1350 / (1350 + Math.abs(z));
      const scale = Math.max(0.76, (1.04 - absT * 0.03) * depthScale);
      const rotateY = -((angle * 180) / Math.PI) * (isMobile ? 0.65 : 0.72);
      const rotateZ = Math.max(-5, Math.min(5, t * 1.45));

      let opacity = Math.max(0.42, 1 - absT * 0.16);
      if (absT > visibleSpan - 0.65) {
        opacity *= Math.max(0, 1 - (absT - (visibleSpan - 0.65)) / 0.85);
      }

      el.style.visibility = "visible";
      el.style.opacity = opacity.toFixed(3);
      el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      el.style.zIndex = String(Math.round(140 - absT * 20));
      const nextActive = absT < 0.42 ? "true" : "false";
      if (el.dataset.active !== nextActive) el.dataset.active = nextActive;
      el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(1350px) rotateY(${rotateY.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    }

    if (closestIdx !== lastActiveIdxRef.current) {
      lastActiveIdxRef.current = closestIdx;
      setActiveIndex(closestIdx);
    }
  }, []);

  // Demand-driven render loop: rAF runs only while something is animating (drag, glide to target, or
  // auto-rotate while visible/idle). It stops when off-screen, tab hidden, hovered/held, or settled under
  // reduced motion, and is re-armed through wakeLoopRef (IntersectionObserver, visibilitychange, resize,
  // pointer/jump interactions, filter or items change).
  useEffect(() => {
    const total = galleryItems.length;
    cardRefs.current = cardRefs.current.slice(0, total);
    const stageEl = stageRef.current;
    if (!stageEl || total === 0) return undefined;

    let rafId = null;
    let disposed = false;
    let lastTime = performance.now();
    let stageWidth = stageEl.clientWidth || window.innerWidth;

    const tick = (now) => {
      rafId = null;
      if (disposed || document.hidden || !inViewRef.current) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let keepRunning = false;
      if (isDraggingRef.current || pointerDownRef.current) {
        keepRunning = true;
      } else if (Math.abs(targetShiftRef.current) > 0.002) {
        const step = targetShiftRef.current * Math.min(1, dt * 8.5);
        phaseRef.current += step;
        targetShiftRef.current -= step;
        keepRunning = true;
      } else {
        if (targetShiftRef.current !== 0) {
          phaseRef.current += targetShiftRef.current;
          targetShiftRef.current = 0;
        }
        if (!prefersReduced && !isHoveredRef.current && !touchHoldRef.current) {
          phaseRef.current += dt * 0.145;
          keepRunning = true;
        }
      }

      // Skip DOM transform writes when stationary to prevent Chromium 3D hit-test invalidation on clicks
      const phaseChanged =
        lastRenderedPhaseRef.current === null ||
        Math.abs(phaseRef.current - lastRenderedPhaseRef.current) > 0.0001;
      const widthChanged = stageWidth !== lastStageWidthRef.current;
      if (phaseChanged || widthChanged) {
        lastRenderedPhaseRef.current = phaseRef.current;
        lastStageWidthRef.current = stageWidth;
        layoutCards(phaseRef.current, stageWidth, total);
      }

      if (keepRunning) rafId = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (disposed || rafId !== null || document.hidden || !inViewRef.current) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    wakeLoopRef.current = wake;

    const handleResize = () => {
      stageWidth = stageEl.clientWidth || window.innerWidth;
      lastRenderedPhaseRef.current = phaseRef.current;
      lastStageWidthRef.current = stageWidth;
      layoutCards(phaseRef.current, stageWidth, total);
      wake();
    };

    const handleVisibility = () => {
      if (!document.hidden) wake();
    };

    let observer = null;
    const sectionNode = sectionRef.current;
    if (sectionNode && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          inViewRef.current = Boolean(entry?.isIntersecting);
          if (inViewRef.current) wake();
        },
        { threshold: 0.08 }
      );
      observer.observe(sectionNode);
    }

    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibility);

    // Initial paint (forced layout so remounted/changed cards always get transforms), then arm the loop
    lastRenderedPhaseRef.current = phaseRef.current;
    lastStageWidthRef.current = stageWidth;
    layoutCards(phaseRef.current, stageWidth, total);
    wake();

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      if (wakeLoopRef.current === wake) wakeLoopRef.current = null;
      observer?.disconnect();
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [galleryItems, layoutCards, prefersReduced]);

  const jumpToIndex = useCallback(
    (targetIdx) => {
      const total = galleryItems.length;
      if (total === 0) return;
      const diff = wrapOffset(targetIdx - phaseRef.current, total);
      targetShiftRef.current = diff;
      wakeLoopRef.current?.();
    },
    [galleryItems.length]
  );

  const setCardsWillChange = useCallback((value) => {
    cardRefs.current.forEach((node) => {
      if (node) node.style.willChange = value;
    });
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (touchResumeTimerRef.current) clearTimeout(touchResumeTimerRef.current);
    pointerDownRef.current = true;
    touchHoldRef.current = true;
    isDraggingRef.current = false;
    dragMovedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartPhaseRef.current = phaseRef.current;
    targetShiftRef.current = 0;
    wakeLoopRef.current?.();
  };

  const handlePointerMove = (e) => {
    if (!pointerDownRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;
    if (!isDraggingRef.current) {
      // Forgiving 14px horizontal threshold so micro-jitter never swallows normal clicks/taps
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        isDraggingRef.current = true;
        dragMovedRef.current = true;
        setCardsWillChange("transform");
      } else {
        return;
      }
    }
    const stageWidth = stageRef.current?.clientWidth || window.innerWidth;
    const sensitivity = stageWidth < 640 ? 210 : 300;
    phaseRef.current = dragStartPhaseRef.current - dx / sensitivity;
    wakeLoopRef.current?.();
  };

  const endDrag = () => {
    if (!pointerDownRef.current && !isDraggingRef.current) return;
    pointerDownRef.current = false;
    isDraggingRef.current = false;
    setCardsWillChange("auto");
    if (touchResumeTimerRef.current) clearTimeout(touchResumeTimerRef.current);
    touchResumeTimerRef.current = setTimeout(() => {
      touchHoldRef.current = false;
      wakeLoopRef.current?.();
    }, 2000);
  };

  const handleCardClickCapture = (e) => {
    if (dragMovedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      dragMovedRef.current = false;
    }
  };

  const activeItem = galleryItems[activeIndex % Math.max(1, galleryItems.length)] || galleryItems[0];
  const auraColor =
    activeItem?.aura === "crimson"
      ? "rgba(200, 16, 46, 0.22)"
      : activeItem?.aura === "slate"
      ? "rgba(148, 163, 184, 0.18)"
      : "rgba(224, 122, 47, 0.22)";

  // Hide section strictly when BE has 0 enabled Showcase 3D items (exact 1:1 sync with Admin)
  if (showcaseStatus !== "ready" || resolvedPinnedEntries.length === 0) {
    return null;
  }

  return (
    <section
      id="flagship-hub"
      ref={sectionRef}
      aria-label="Không gian chuyển động StyleStore"
      className="relative overflow-hidden select-none bg-[#0D0F14] text-[#F5F5F7] py-12 sm:py-16 lg:py-20"
    >
      {/* Dynamic Studio Ambient Spotlight synced to the centered card */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(ellipse 56% 52% at 50% 52%, ${auraColor} 0%, rgba(13,15,20,0) 70%), linear-gradient(180deg, #0B0D12 0%, #11141C 52%, #0B0D12 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Giant Architectural Ghost Watermark behind the 3D Stage */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[48%] -translate-y-1/2 flex justify-center overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="font-display font-extrabold uppercase whitespace-nowrap leading-none tracking-[-0.05em] text-[clamp(5.5rem,18vw,17rem)]"
          style={{
            color: "transparent",
            WebkitTextStroke: "1px rgba(255,255,255,0.06)",
          }}
        >
          IN MOTION
        </span>
      </div>

      {/* 1. COMPACT 12-COL SWISS EDITORIAL HEADER + FILTER LENS */}
      <div className="relative z-20 ss-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end pb-6 sm:pb-8 border-b border-white/10">
          <div className="lg:col-span-7 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/15 text-[10.5px] font-mono font-bold uppercase tracking-[0.16em] text-[#E07A2F]">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Lookbook 3D · SS26
              </span>
              <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-white/50 tabular-nums">
                {resolvedPinnedEntries.length} sản phẩm đang trưng bày
              </span>
            </div>

            <h2 className="font-display font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[clamp(2.35rem,5.2vw,4.5rem)] m-0">
              <span className="text-white">SPORT IN </span>
              <span
                style={{
                  color: "transparent",
                  WebkitTextStroke: "1.5px rgba(255,255,255,0.72)",
                }}
              >
                MOTION
              </span>
            </h2>
          </div>

          <div className="lg:col-span-5 flex flex-col lg:items-end gap-3.5">
            <p className="text-[13.5px] sm:text-[14.5px] text-white/70 leading-relaxed max-w-md lg:text-right m-0">
              Kéo hoặc xoay dải trưng bày 3D để khám phá các thiết kế nổi bật — chạm trực tiếp vào thẻ để xem chi tiết &amp; đặt nhanh.
            </p>

            {/* Interactive Collection Filter Lens (only renders tabs that have items) */}
            {visibleFilterTabs.length > 0 && (
              <div
                role="tablist"
                aria-label="Lọc bộ sưu tập trưng bày 3D"
                className="inline-flex items-center gap-0.5 sm:gap-1 p-1 pr-3 sm:pr-1 rounded-full bg-white/[0.06] border border-white/15 overflow-x-auto max-w-full ss-no-scrollbar"
              >
                {visibleFilterTabs.map(({ key, label }) => {
                  const active = activeFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveFilter(key)}
                      className={`shrink-0 px-2 sm:px-3.5 min-h-[34px] rounded-full text-[10px] sm:text-[11.5px] font-bold uppercase tracking-[0.03em] sm:tracking-[0.06em] whitespace-nowrap border-0 cursor-pointer transition-all ${
                        active
                          ? "bg-white text-[#0C0D10] shadow-sm"
                          : "bg-transparent text-white/70 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. SCULPTED PORTRAIT 3:4 KINETIC 3D PERSPECTIVE DECK */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
          wakeLoopRef.current?.();
        }}
        className="relative z-20 w-full h-[360px] sm:h-[420px] lg:h-[465px] mt-4 sm:mt-6 cursor-grab active:cursor-grabbing"
        style={{
          touchAction: "pan-y",
        }}
      >
        {catalogLoading && galleryItems.length === 0 ? null : (
          <div className="pointer-events-none relative w-full h-full">
            {galleryItems.map((item, idx) => (
              <div
                key={item.id}
                ref={(node) => {
                  cardRefs.current[idx] = node;
                }}
                data-active={idx === activeIndex ? "true" : "false"}
                className="group/card absolute top-1/2 left-1/2 w-[196px] sm:w-[238px] lg:w-[272px] aspect-[3/4]"
              >
                {item.kind === "editorial-photo" ? (
                  <Link
                    to={item.to}
                    draggable={false}
                    onClickCapture={handleCardClickCapture}
                    className="group relative flex flex-col justify-between w-full h-full rounded-[22px] overflow-hidden bg-[#141720] text-white shadow-[0_32px_64px_-22px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/20 no-underline cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      width={272}
                      height={363}
                      decoding="async"
                      draggable={false}
                      loading="lazy"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-90 group-hover:scale-[1.06] transition-transform duration-700"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B10]/95 via-[#090B10]/30 to-[#090B10]/20"
                      aria-hidden="true"
                    />
                    <div className="pointer-events-none relative z-10 p-4 sm:p-5 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#0C0D10]/85 border border-white/15 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#E07A2F]">
                        {item.tag}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-white text-[#0C0D10] inline-flex items-center justify-center group-hover:bg-[#E07A2F] group-hover:text-white transition-colors">
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="relative z-10 p-4 sm:p-5">
                      <p className="font-display font-extrabold text-[22px] sm:text-[26px] leading-[1.06] tracking-[-0.03em] m-0">
                        {item.title}
                      </p>
                      <p className="text-[12px] sm:text-[13px] text-white/80 mt-1.5 m-0">
                        {item.subtitle}
                      </p>
                    </div>
                  </Link>
                ) : item.kind === "crimson" ? (
                  <Link
                    to={item.to}
                    draggable={false}
                    onClickCapture={handleCardClickCapture}
                    className="group relative flex flex-col justify-between w-full h-full rounded-[22px] overflow-hidden bg-gradient-to-br from-[#D41434] via-[#C8102E] to-[#910B21] text-white p-4 sm:p-5 shadow-[0_32px_64px_-22px_rgba(140,12,32,0.7)] ring-1 ring-inset ring-white/25 no-underline cursor-pointer"
                  >
                    <div
                      className="pointer-events-none absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-white/10"
                      aria-hidden="true"
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-black/35 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-white">
                        {item.tag}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-white text-[#C8102E] inline-flex items-center justify-center group-hover:scale-105 transition-transform">
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="relative z-10">
                      <p className="font-display font-extrabold text-[2.6rem] sm:text-[3.3rem] leading-[0.95] tracking-[-0.05em] m-0">
                        {item.title}
                      </p>
                      <p className="text-[12.5px] sm:text-[13.5px] text-white/90 mt-2.5 m-0">
                        {item.subtitle}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-white border-b border-white/60 pb-0.5">
                        Săn ngay
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ) : (
                  <Link
                    to={item.to}
                    draggable={false}
                    onClickCapture={handleCardClickCapture}
                    className="group relative flex flex-col w-full h-full rounded-[22px] overflow-hidden bg-white text-[#0C0D10] shadow-[0_32px_64px_-24px_rgba(0,0,0,0.78)] ring-1 ring-inset ring-white/30 no-underline cursor-pointer"
                  >
                    {/* Full-bleed Portrait Studio Image Surface (Zero Gray Sidebars) */}
                    <div className="pointer-events-none relative flex-1 min-h-0 bg-[#F4F5F7] overflow-hidden">
                      <ProductImage
                        src={item.product.thumbnail || item.product.images?.[0]}
                        alt={item.title}
                        draggable={false}
                        className="w-full h-full object-cover object-top group-hover:scale-[1.05] transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#0C0D10]/90 text-white text-[10px] font-mono font-bold uppercase tracking-[0.1em] truncate max-w-[68%]">
                          {item.tag}
                        </span>
                        {item.discountPct > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#C8102E] text-white text-[10px] font-mono font-bold tabular-nums shrink-0">
                            -{item.discountPct}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Sculpted Editorial Caption Footer */}
                    <div className="pointer-events-none px-3.5 sm:px-4 py-3 bg-white border-t border-[#0C0D10]/[0.06] flex flex-col gap-1 shrink-0">
                      <p className="text-[12.5px] sm:text-[13.5px] font-bold text-[#0C0D10] leading-snug truncate m-0">
                        {item.title}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] sm:text-[13.5px] font-mono font-extrabold text-[#0C0D10] tabular-nums">
                          {item.priceText}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#E07A2F] group-hover:translate-x-0.5 transition-transform">
                          Xem
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. FROSTED-GLASS LIVE COMMAND DOCK (Safe horizontal clearance from fixed corner FABs) */}
      <div className="relative z-30 ss-container pt-6 sm:pt-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 lg:gap-6 md:pl-24 md:pr-14">
          {/* Interactive Centered-Card Live Readout */}
          {activeItem ? (
            <Link
              to={activeItem.to}
              className="group w-full lg:w-auto inline-flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3 min-w-0 max-w-full sm:max-w-[440px] px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-full bg-white/[0.08] md:backdrop-blur-xl border border-white/15 hover:border-[#E07A2F]/60 no-underline text-white transition-colors"
            >
              <span className="text-[12px] font-mono font-bold tracking-[0.04em] text-[#E07A2F] tabular-nums shrink-0">
                {String((activeIndex % galleryItems.length) + 1).padStart(2, "0")} /{" "}
                {String(galleryItems.length).padStart(2, "0")}
              </span>
              <span className="text-[12.5px] sm:text-[13px] font-semibold truncate flex-1 sm:flex-none min-w-0 group-hover:text-[#E07A2F] transition-colors">
                {activeItem.title}
              </span>
              <span className="text-[11.5px] sm:text-[12px] font-mono font-bold text-white/85 tabular-nums shrink-0">
                {activeItem.priceText}
              </span>
              <ArrowUpRight
                className="w-4 h-4 text-white/60 group-hover:text-[#E07A2F] shrink-0 transition-colors"
                aria-hidden="true"
              />
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}

          {/* Mobile Prev/Next + Desktop Progress Dots + Primary Catalog CTA */}
          <div className="flex flex-wrap items-center justify-between md:justify-center gap-3 sm:gap-6 w-full md:w-auto">
            {galleryItems.length > 1 && (
              <div className="flex md:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => jumpToIndex(activeIndex - 1)}
                  aria-label="Sản phẩm trưng bày trước"
                  data-keep-round="true"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/[0.08] border border-white/15 text-white hover:border-[#E07A2F] hover:text-[#E07A2F] active:scale-95 transition-colors cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="px-1.5 text-[12.5px] font-mono font-bold tracking-[0.06em] text-white/85 tabular-nums">
                  <span className="text-[#E07A2F]">
                    {String((activeIndex % galleryItems.length) + 1).padStart(2, "0")}
                  </span>
                  <span className="text-white/40 mx-1">/</span>
                  <span>{String(galleryItems.length).padStart(2, "0")}</span>
                </span>
                <button
                  type="button"
                  onClick={() => jumpToIndex(activeIndex + 1)}
                  aria-label="Sản phẩm trưng bày tiếp theo"
                  data-keep-round="true"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/[0.08] border border-white/15 text-white hover:border-[#E07A2F] hover:text-[#E07A2F] active:scale-95 transition-colors cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="hidden md:flex items-center gap-1.5" aria-label="Vị trí thẻ trưng bày">
              {galleryItems.map((item, idx) => {
                const isCurrent = idx === activeIndex % galleryItems.length;
                return (
                  <button
                    key={`dot-${item.id}`}
                    type="button"
                    onClick={() => jumpToIndex(idx)}
                    aria-label={`Chuyển đến ${item.title}`}
                    aria-current={isCurrent ? "true" : undefined}
                    data-keep-round="true"
                    className={`h-1.5 rounded-full border-0 p-0 cursor-pointer transition-all duration-300 ${
                      isCurrent
                        ? "w-7 bg-[#E07A2F]"
                        : "w-1.5 bg-white/25 hover:bg-white/60"
                    }`}
                  />
                );
              })}
            </div>

            <Link
              to="/products"
              className="ss-trionn-cta-link text-white hover:text-[#E07A2F] no-underline whitespace-nowrap"
            >
              <span>Xem tất cả sản phẩm</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MotionGallerySection;
