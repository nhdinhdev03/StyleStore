import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "constants/routeConstants";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  useShop,
  compareByStockFirst,
  formatVND,
  getDiscountedPrice,
  isProductAvailable,
} from "context/ShopContext";
import heroSlidesApi from "api/Admin/HeroSlides/heroSlidesApi";
import HeroSlideshow from "components/common/HeroSlideshow";
import MotionGallerySection from "components/User/Home/MotionGallerySection";
import {
  ProductCard,
  ProductGridSkeleton,
  ProductImage,
  ErrorState,
  EmptyState,
  Button,
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

const hasRealProductPhoto = (p) => {
  const src = String(p?.thumbnail || p?.images?.[0] || "").trim().toLowerCase();
  return src.length > 4 && !src.includes("logo") && !src.includes("placeholder");
};

const getProductDiscountPct = (p) => {
  const sale = getDiscountedPrice(p);
  const compare = Number(p?.compareAtPrice ?? 0);
  if (compare > sale && compare > 0) {
    return Math.round(((compare - sale) / compare) * 100);
  }
  return Math.round(Number(p?.discountPercentage ?? p?.discount ?? 0));
};

const TRUST_HIGHLIGHTS = [
  { icon: Truck, label: "Freeship đơn từ 500K", to: "/policy/shipping" },
  { icon: RotateCcw, label: "Đổi size tận nhà 30 ngày", to: "/policy/returns" },
  { icon: ShieldCheck, label: "Chính hãng 100%", to: "/about" },
  { icon: Headphones, label: "Tư vấn 1900 6868", to: "/contact" },
];

const HomeIndex = () => {
  const {
    products,
    categories,
    brands,
    catalogLoading,
    catalogError,
    refreshCatalog,
    recentlyViewedProducts,
  } = useShop();

  const [heroSlides, setHeroSlides] = useState([]);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroError, setHeroError] = useState(null);
  const [activeHeroSlide, setActiveHeroSlide] = useState(null);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState("ALL");
  const [selectedBrandTab, setSelectedBrandTab] = useState("ALL");
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const prefersReducedMotion = useReducedMotion();
  const [newDropPaused, setNewDropPaused] = useState(false);
  const [newDropInView, setNewDropInView] = useState(false);
  const [newDropProgress, setNewDropProgress] = useState(0.25);
  const newDropSectionRef = useRef(null);
  const newDropRef = useRef(null);
  const newDropTouchTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (newDropTouchTimerRef.current)
        clearTimeout(newDropTouchTimerRef.current);
    };
  }, []);

  const loadHeroSlides = useCallback(async (signal) => {
    try {
      const list = await heroSlidesApi.getActive(signal ? { signal } : {});
      if (Array.isArray(list)) {
        setHeroSlides(list);
        setActiveHeroSlide(list[0] || null);
        setHeroError(null);
      }
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setHeroSlides([]);
        setActiveHeroSlide(null);
        setHeroError(err);
      }
    } finally {
      setHeroLoading(false);
    }
  }, []);

  // Live Admin-to-Home DB sync: mount + tab focus + visibility + BE reconnect + cross-tab BroadcastChannel/storage
  useEffect(() => {
    const controller = new AbortController();
    loadHeroSlides(controller.signal);

    const handleFocus = () => loadHeroSlides();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadHeroSlides();
      }
    };
    const handleReconnect = () => loadHeroSlides();

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("ss:be-reconnected", handleReconnect);

    const handleStorage = (e) => {
      if (e.key === "stylestore_hero_slides_updated") {
        loadHeroSlides();
      }
    };
    window.addEventListener("storage", handleStorage);

    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel("stylestore_hero_slides");
        channel.onmessage = () => loadHeroSlides();
      } catch {
        channel = null;
      }
    }

    return () => {
      controller.abort();
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("ss:be-reconnected", handleReconnect);
      window.removeEventListener("storage", handleStorage);
      if (channel) channel.close();
    };
  }, [loadHeroSlides]);

  // Sync transparent-over-hero Header contrast state
  useEffect(() => {
    if (heroLoading) {
      document.documentElement.dataset.storeHero = "dark";
    } else if (heroSlides.length > 0) {
      const current = activeHeroSlide || heroSlides[0];
      const theme = String(current?.textTheme || "LIGHT").toUpperCase();
      document.documentElement.dataset.storeHero =
        theme === "DARK" ? "light" : "dark";
    } else {
      document.documentElement.dataset.storeHero = "none";
    }
  }, [heroLoading, heroSlides, activeHeroSlide]);

  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.storeHero;
    };
  }, []);

  const handleActiveSlideChange = useCallback((slide) => {
    setActiveHeroSlide(slide);
  }, []);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== false),
    [products],
  );

  const newestProducts = useMemo(() => {
    const withRealImage = activeProducts.filter(hasRealProductPhoto);
    const source = withRealImage.length >= 4 ? withRealImage : activeProducts;
    return [...source]
      .sort(
        (a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id),
      )
      .slice(0, 10);
  }, [activeProducts]);

  const categoryCards = useMemo(() => {
    const counts = activeProducts.reduce((acc, p) => {
      const key = p.category || "Khác";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const pickCategoryImage = (catName) =>
      activeProducts.find(
        (p) =>
          p.category === catName &&
          isProductAvailable(p) &&
          hasRealProductPhoto(p),
      )?.thumbnail ||
      activeProducts.find(
        (p) => p.category === catName && hasRealProductPhoto(p),
      )?.thumbnail ||
      activeProducts.find(
        (p) => p.category === catName && isProductAvailable(p),
      )?.thumbnail ||
      activeProducts.find((p) => p.category === catName)?.thumbnail ||
      null;

    if (categories.length > 0) {
      const populated = categories
        .map((cat) => ({
          id: cat.id,
          name: cat.name,
          description: cat.description,
          count: counts[cat.name] || 0,
          image: pickCategoryImage(cat.name),
        }))
        .sort((a, b) => b.count - a.count || Number(b.id) - Number(a.id));
      const withProducts = populated.filter((c) => c.count > 0);
      return withProducts.length > 0 ? withProducts : populated;
    }

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count], idx) => ({
        id: idx + 1,
        name,
        description: "",
        count,
        image: pickCategoryImage(name),
      }));
  }, [categories, activeProducts]);

  const tabOptions = useMemo(() => {
    const names = Array.from(
      new Set(activeProducts.map((p) => p.category).filter(Boolean)),
    ).slice(0, 4);
    return ["ALL", "NEWEST", ...names];
  }, [activeProducts]);

  const showcaseProducts = useMemo(() => {
    let pool = activeProducts;
    if (selectedCategoryTab !== "ALL" && selectedCategoryTab !== "NEWEST") {
      pool = activeProducts.filter((p) => p.category === selectedCategoryTab);
    }
    const richnessScore = (p) => {
      let score = 0;
      if (hasRealProductPhoto(p)) score += 8;
      if (isProductAvailable(p)) score += 4;
      if (String(p?.description || "").trim().length >= 20) score += 2;
      if (getProductDiscountPct(p) > 0) score += 1;
      if (Array.isArray(p?.sizeVariants) && p.sizeVariants.length > 1) score += 1;
      return score;
    };
    const sorter = (a, b) => {
      if (selectedCategoryTab === "NEWEST") {
        const photoDiff = Number(hasRealProductPhoto(b)) - Number(hasRealProductPhoto(a));
        if (photoDiff !== 0) return photoDiff;
        const stockDiff = compareByStockFirst(a, b);
        if (stockDiff !== 0) return stockDiff;
        return Number(b.id) - Number(a.id);
      }
      const richDiff = richnessScore(b) - richnessScore(a);
      if (richDiff !== 0) return richDiff;
      const stockDiff = compareByStockFirst(a, b);
      if (stockDiff !== 0) return stockDiff;
      return Number(b.id) - Number(a.id);
    };
    return [...pool].sort(sorter).slice(0, 9);
  }, [activeProducts, selectedCategoryTab]);

  const featuredLead = showcaseProducts[0] || null;
  const featuredRest = showcaseProducts.slice(1, 9);
  const featuredIds = useMemo(
    () => new Set(showcaseProducts.map((p) => String(p.id))),
    [showcaseProducts],
  );

  const brandStats = useMemo(() => {
    const counts = new Map();
    activeProducts.forEach((p) => {
      const key = String(p.brand || "").trim();
      if (!key) return;
      counts.set(key.toLowerCase(), {
        name: key,
        count: (counts.get(key.toLowerCase())?.count || 0) + 1,
      });
    });

    const list =
      brands.length > 0
        ? brands
            .map((b) => {
              const name = String(b?.name || "").trim();
              if (!name) return null;
              return {
                name,
                count: counts.get(name.toLowerCase())?.count || 0,
              };
            })
            .filter((b) => b && b.count > 0)
        : Array.from(counts.values()).filter((b) => b.name !== "StyleStore");

    return list.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"));
  }, [brands, activeProducts]);

  const brandScopedProducts = useMemo(() => {
    if (selectedBrandTab === "ALL") return activeProducts;
    return activeProducts.filter(
      (p) => (p.brand || "").toLowerCase() === selectedBrandTab.toLowerCase(),
    );
  }, [activeProducts, selectedBrandTab]);

  const brandShowcaseProducts = useMemo(() => {
    const sorted = [...brandScopedProducts].sort((a, b) => {
      const photoDiff = Number(hasRealProductPhoto(b)) - Number(hasRealProductPhoto(a));
      if (photoDiff !== 0) return photoDiff;
      if (selectedBrandTab === "ALL") {
        const dupDiff =
          Number(featuredIds.has(String(a.id))) - Number(featuredIds.has(String(b.id)));
        if (dupDiff !== 0) return dupDiff;
      }
      return compareByStockFirst(a, b);
    });
    return sorted.slice(0, 4);
  }, [brandScopedProducts, selectedBrandTab, featuredIds]);

  const brandMetrics = useMemo(() => {
    const total = brandScopedProducts.length;
    const inStock = brandScopedProducts.filter(isProductAvailable).length;
    const onSale = brandScopedProducts.filter((p) => getProductDiscountPct(p) > 0).length;
    const lead = brandShowcaseProducts[0] || null;
    return { total, inStock, onSale, lead };
  }, [brandScopedProducts, brandShowcaseProducts]);

  const updateNewDropScroll = useCallback(() => {
    const el = newDropRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maxScroll <= 2) {
      setNewDropProgress(1);
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    const visibleShare = el.clientWidth / el.scrollWidth;
    setNewDropProgress(
      Math.min(
        1,
        Math.max(visibleShare, visibleShare + ratio * (1 - visibleShare)),
      ),
    );
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateNewDropScroll);
    window.addEventListener("resize", updateNewDropScroll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateNewDropScroll);
    };
  }, [updateNewDropScroll, newestProducts.length]);

  useEffect(() => {
    const section = newDropSectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") {
      setNewDropInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setNewDropInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.2 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const isNewDropAutoActive =
    !prefersReducedMotion &&
    !newDropPaused &&
    newDropInView &&
    !quickViewProduct &&
    !catalogLoading &&
    newestProducts.length > 1;

  useEffect(() => {
    if (!isNewDropAutoActive) return undefined;
    const intervalId = setInterval(() => {
      if (document.hidden) return;
      const el = newDropRef.current;
      if (!el) return;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (maxScroll <= 8) return;
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      const firstCard = el.firstElementChild;
      const gap =
        parseFloat(
          window.getComputedStyle(el).columnGap ||
            window.getComputedStyle(el).gap ||
            "16",
        ) || 16;
      const step = firstCard
        ? Math.round(firstCard.getBoundingClientRect().width + gap)
        : Math.max(280, Math.round(el.clientWidth * 0.5));
      el.scrollTo({
        left: Math.min(maxScroll, el.scrollLeft + step),
        behavior: "smooth",
      });
    }, 2500);
    return () => clearInterval(intervalId);
  }, [isNewDropAutoActive]);

  const handleNewDropTouchStart = useCallback(() => {
    if (newDropTouchTimerRef.current)
      clearTimeout(newDropTouchTimerRef.current);
    setNewDropPaused(true);
  }, []);

  const handleNewDropTouchEnd = useCallback(() => {
    if (newDropTouchTimerRef.current)
      clearTimeout(newDropTouchTimerRef.current);
    newDropTouchTimerRef.current = setTimeout(
      () => setNewDropPaused(false),
      2500,
    );
  }, []);

  return (
    <div className="bg-white text-[#0C0D10]">
      {/* ================================================================
          1. FULL-BLEED OBSIDIAN HERO SLIDESHOW (DB-Driven from Admin)
         ================================================================ */}
      {heroLoading ? (
        <div
          className="relative w-full bg-[#0C0D10] overflow-hidden"
          style={{
            height: "calc(100dvh - var(--ss-topbar-height, 0px))",
            minHeight: "520px",
            maxHeight: "1080px",
          }}
          aria-busy="true"
          aria-label="Đang tải banner trang chủ"
        >
          <div className="absolute inset-0 ss-skeleton opacity-15" />
        </div>
      ) : heroSlides.length > 0 ? (
        <HeroSlideshow
          slides={heroSlides}
          products={activeProducts}
          onActiveSlideChange={handleActiveSlideChange}
        />
      ) : heroError ? (
        <div className="ss-container pt-20 sm:pt-24 pb-6">
          <ErrorState
            error={heroError}
            onRetry={() => loadHeroSlides()}
            className="!py-10"
          />
        </div>
      ) : null}

      {/* ================================================================
          2. SLIM ARCHITECTURAL TRUST BAR (Single-line, zero repetition)
         ================================================================ */}
      <div
        className={`bg-white border-b border-[#0C0D10]/10 ${
          heroSlides.length === 0 && !heroLoading && !heroError
            ? "pt-16 sm:pt-20"
            : ""
        }`}
        aria-label="Cam kết dịch vụ StyleStore"
      >
        <div className="ss-container">
          <div className="flex items-center lg:justify-between gap-6 sm:gap-8 overflow-x-auto ss-no-scrollbar py-3.5">
            {TRUST_HIGHLIGHTS.map(({ icon: Icon, label, to }) => (
              <Link
                key={label}
                to={to}
                className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#23262E] hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0 no-underline"
              >
                <Icon
                  className="w-4 h-4 text-[#E07A2F] shrink-0"
                  aria-hidden="true"
                />
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================
          3. TRIONN "SPORT IN MOTION" — 3D CURVED CYLINDRICAL GALLERY
         ================================================================ */}
      <MotionGallerySection
        products={activeProducts}
        catalogLoading={catalogLoading}
      />

      {/* ================================================================
          5. SPOTLIGHT DROP — HÀNG MỚI VỀ
         ================================================================ */}
      <section
        id="new-arrivals"
        ref={newDropSectionRef}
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
              <Link
                to="/products?sort=newest"
                className="group inline-flex items-center gap-2 min-h-[40px] sm:min-h-[42px] px-4 sm:px-5 rounded-full bg-[#0C0D10] text-white text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.08em] hover:bg-[#C8102E] transition-colors no-underline whitespace-nowrap"
              >
                <span>Xem tất cả</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {catalogLoading ? (
            <ProductGridSkeleton
              count={5}
              colsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            />
          ) : newestProducts.length > 0 ? (
            <>
              <div
                ref={newDropRef}
                onScroll={updateNewDropScroll}
                onMouseEnter={() => setNewDropPaused(true)}
                onMouseLeave={() => setNewDropPaused(false)}
                onFocusCapture={() => setNewDropPaused(true)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setNewDropPaused(false);
                  }
                }}
                onTouchStart={handleNewDropTouchStart}
                onTouchEnd={handleNewDropTouchEnd}
                className="flex overflow-x-auto snap-x snap-mandatory ss-no-scrollbar gap-3 sm:gap-4 pb-2 pt-0.5"
              >
                {newestProducts.map((product, idx) => {
                  const isTopDrop = idx < 3;
                  return (
                    <div
                      key={`new-${product.id}`}
                      className="relative flex flex-col self-stretch w-[54%] min-[375px]:w-[43.5%] sm:w-[31%] lg:w-[23.5%] xl:w-[18.8%] shrink-0 snap-start"
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-[0.06em] tabular-nums ${
                          isTopDrop
                            ? "bg-[#0C0D10]/90 text-white shadow-sm"
                            : "bg-white/95 text-[#0C0D10] ring-1 ring-inset ring-black/10"
                        }`}
                      >
                        {isTopDrop && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D5E]" />
                        )}
                        {isTopDrop
                          ? `Mới · ${String(idx + 1).padStart(2, "0")}`
                          : String(idx + 1).padStart(2, "0")}
                      </span>
                      <ProductCard
                        product={product}
                        priority={idx < 4}
                        onQuickView={setQuickViewProduct}
                        className="flex-1"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Minimal Architectural Progress Rail (GPU scaleX transform) */}
              <div className="mt-4 sm:mt-6 flex items-center gap-3.5">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#666A73] shrink-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isNewDropAutoActive
                        ? "bg-[#047857] animate-pulse motion-reduce:animate-none"
                        : "bg-[#A1A6B3]"
                    }`}
                    aria-hidden="true"
                  />
                  {prefersReducedMotion
                    ? "Vuốt xem"
                    : newDropPaused
                      ? "Tạm dừng"
                      : "Tự trượt"}
                </span>
                <div
                  className="flex-1 h-[2px] rounded-full bg-[#0C0D10]/10 overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="h-full w-full origin-left rounded-full bg-[#0C0D10] transition-transform duration-200 ease-out"
                    style={{
                      transform: `scaleX(${Math.max(0.05, Math.min(1, newDropProgress)).toFixed(4)})`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono font-bold text-[#0C0D10] tabular-nums shrink-0">
                  {String(
                    Math.min(
                      newestProducts.length,
                      Math.max(1, Math.round(newDropProgress * newestProducts.length))
                    )
                  ).padStart(2, "0")}{" "}
                  <span className="text-[#8B8F99]">
                    / {String(newestProducts.length).padStart(2, "0")}
                  </span>
                </span>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* ================================================================
          5. PURE WHITE GALLERY — SẢN PHẨM NỔI BẬT
         ================================================================ */}
      <section className="bg-white border-t border-[#0C0D10]/[0.08]">
        <div className="ss-container py-12 sm:py-16 lg:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 mb-7 border-b border-[#0C0D10]/10">
          <div>
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#666A73] m-0">
              Flagship Selection
            </p>
            <h2 className="font-display font-extrabold text-[1.9rem] sm:text-[2.6rem] text-[#0C0D10] mt-1.5 m-0 leading-[1.05] tracking-[-0.03em]">
              Sản Phẩm Nổi Bật
            </h2>
          </div>

          {tabOptions.length > 1 && (
            <div
              role="tablist"
              aria-label="Lọc nhanh sản phẩm theo danh mục"
              className="flex items-center gap-5 sm:gap-7 overflow-x-auto ss-no-scrollbar ss-scroll-fade-r -mb-[17px] pr-8"
            >
              {tabOptions.map((tab) => {
                const active = selectedCategoryTab === tab;
                const label =
                  tab === "ALL"
                    ? "Tất cả"
                    : tab === "NEWEST"
                      ? "Hàng mới"
                      : tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategoryTab(tab)}
                    className={`relative pb-4 text-[13px] font-bold uppercase tracking-[0.06em] whitespace-nowrap bg-transparent border-0 transition-colors cursor-pointer ${
                      active
                        ? "text-[#0C0D10]"
                        : "text-[#666A73] hover:text-[#0C0D10]"
                    }`}
                  >
                    {label}
                    {active && (
                      <motion.span
                        layoutId="home-category-underline"
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 38,
                        }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0C0D10]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {catalogLoading ? (
          <ProductGridSkeleton
            count={8}
            colsClass="grid-cols-2 lg:grid-cols-4"
          />
        ) : catalogError ? (
          <ErrorState
            title="Chưa thể tải danh sách sản phẩm"
            description={catalogError}
            onRetry={refreshCatalog}
          />
        ) : showcaseProducts.length === 0 ? (
          <EmptyState
            title="Chưa có sản phẩm nào trong mục này"
            description="Hãy chọn danh mục khác hoặc xem toàn bộ cửa hàng."
            action={
              <Button
                variant="primary"
                onClick={() => setSelectedCategoryTab("ALL")}
              >
                Xem tất cả sản phẩm
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-5 sm:gap-6">
            {/* Balanced Horizontal Split Spotlight Banner (100% BE data, responsive across mobile/tablet/desktop) */}
            {featuredLead && (() => {
              const leadPrice = getDiscountedPrice(featuredLead);
              const leadCompare = Number(featuredLead.compareAtPrice ?? 0);
              const leadPct = getProductDiscountPct(featuredLead);
              const leadColors = Array.from(
                new Map(
                  (Array.isArray(featuredLead.sizeVariants) ? featuredLead.sizeVariants : [])
                    .filter((v) => v.colorId !== null && v.colorId !== undefined)
                    .map((v) => [
                      String(v.colorId),
                      {
                        colorId: v.colorId,
                        colorName: v.colorName || "Tiêu chuẩn",
                        colorHex: v.colorHex || "#171717",
                      },
                    ]),
                ).values(),
              ).slice(0, 6);

              return (
                <article className="group grid grid-cols-1 md:grid-cols-12 bg-[#F6F5F2] border border-[#0C0D10]/12 hover:border-[#0C0D10]/45 transition-colors overflow-hidden">
                  <Link
                    to={ROUTES.SHOP.DETAILS(featuredLead.id)}
                    className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[300px] lg:min-h-[340px] bg-[#F5F5F5] overflow-hidden block border-b md:border-b-0 md:border-r border-[#0C0D10]/10"
                  >
                    <ProductImage
                      src={featuredLead.thumbnail || featuredLead.images?.[0]}
                      alt={featuredLead.name}
                      loading="eager"
                      className="w-full h-full object-contain sm:object-cover object-center transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0C0D10] text-white text-[10.5px] font-mono font-bold uppercase tracking-[0.14em]">
                        <span className="w-1.5 h-1.5 bg-[#E07A2F]" />
                        Tiêu điểm · 01
                      </span>
                      {leadPct > 0 && (
                        <span className="px-2.5 py-1 bg-[#C8102E] text-white text-[11px] font-mono font-bold tabular-nums">
                          -{leadPct}%
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="md:col-span-7 p-5 sm:p-7 lg:p-10 flex flex-col justify-center gap-3 sm:gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#666A73]">
                      <span className="truncate">
                        {featuredLead.brand || "StyleStore"}
                        {featuredLead.category ? ` · ${featuredLead.category}` : ""}
                      </span>
                      <span
                        className={`px-2 py-0.5 border font-bold ${
                          isProductAvailable(featuredLead)
                            ? "border-[#047857]/30 bg-[#ECFDF5] text-[#047857]"
                            : "border-[#0C0D10]/15 bg-white text-[#666A73]"
                        }`}
                      >
                        {isProductAvailable(featuredLead) ? "Sẵn hàng" : "Tạm hết"}
                      </span>
                    </div>

                    <Link
                      to={ROUTES.SHOP.DETAILS(featuredLead.id)}
                      className="no-underline text-[#0C0D10] hover:text-[#C8102E] transition-colors"
                    >
                      <h3 className="font-display font-extrabold text-[20px] sm:text-[26px] lg:text-[30px] leading-[1.12] tracking-[-0.025em] line-clamp-2 m-0">
                        {featuredLead.name}
                      </h3>
                    </Link>

                    {featuredLead.description && (
                      <p className="text-[13px] sm:text-[14px] text-[#4A4D55] leading-relaxed line-clamp-2 m-0 max-w-[54ch]">
                        {featuredLead.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-mono font-extrabold text-[20px] sm:text-[24px] text-[#0C0D10] tabular-nums">
                          {featuredLead.hasPriceRange
                            ? `Từ ${formatVND(leadPrice)}`
                            : formatVND(leadPrice)}
                        </span>
                        {leadCompare > leadPrice && (
                          <span className="font-mono text-xs sm:text-sm text-[#C8102E] line-through tabular-nums">
                            {formatVND(leadCompare)}
                          </span>
                        )}
                      </div>

                      {leadColors.length > 0 && (
                        <div
                          className="flex items-center gap-1.5"
                          aria-label={`${leadColors.length} phiên bản màu`}
                        >
                          {leadColors.map((sw) => (
                            <span
                              key={sw.colorId}
                              title={sw.colorName}
                              className="w-4 h-4 border border-[#0C0D10]/25 inline-block"
                              style={{ backgroundColor: sw.colorHex }}
                            />
                          ))}
                          <span className="text-[11px] font-mono text-[#666A73] ml-1 tabular-nums">
                            {leadColors.length} màu
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 pt-2">
                      <Link
                        to={ROUTES.SHOP.DETAILS(featuredLead.id)}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-4 sm:px-7 bg-[#0C0D10] text-white hover:bg-[#C8102E] text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.08em] whitespace-nowrap transition-colors no-underline"
                      >
                        <span>Xem chi tiết</span>
                        <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(featuredLead)}
                        aria-label={`Xem nhanh ${featuredLead.name}`}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-5 bg-white border border-[#0C0D10]/25 hover:border-[#0C0D10] text-[#0C0D10] text-[11.5px] sm:text-[12px] font-semibold uppercase tracking-[0.05em] sm:tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer shrink-0"
                      >
                        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Xem nhanh</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })()}

            {/* Symmetrical Balanced 2-col Mobile / 4-col Desktop Matrix (8 items = zero orphan card) */}
            {featuredRest.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {featuredRest.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 4}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>
            )}

            <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#0C0D10]/10">
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#666A73] m-0 tabular-nums">
                Đang hiện {showcaseProducts.length} / {activeProducts.length} sản phẩm
                {selectedCategoryTab !== "ALL" && selectedCategoryTab !== "NEWEST"
                  ? ` trong ${selectedCategoryTab}`
                  : ""}
              </p>
              <Link
                to={
                  selectedCategoryTab === "ALL"
                    ? "/products"
                    : selectedCategoryTab === "NEWEST"
                      ? "/products?sort=newest"
                      : `/products?category=${encodeURIComponent(selectedCategoryTab)}`
                }
                className="group inline-flex items-center gap-2.5 min-h-[46px] px-8 bg-[#0C0D10] text-white text-[12px] font-bold uppercase tracking-[0.1em] hover:bg-[#C8102E] transition-colors no-underline"
              >
                <span>Xem tất cả {activeProducts.length} sản phẩm</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        )}
        </div>
      </section>

      {/* ================================================================
          7. OBSIDIAN ASYMMETRIC BENTO — MUA THEO DANH MỤC (BE DATA)
         ================================================================ */}
      {categoryCards.length > 0 && (
        <section
          id="categories-section"
          className="bg-[#0B0D12] text-white border-y border-white/10"
        >
          <div className="ss-container py-12 sm:py-16 lg:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-white/10">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#E07A2F] m-0">
                  Category Index · Live Catalog
                </p>
                <h2 className="font-display font-extrabold text-[1.9rem] sm:text-[2.6rem] text-white mt-1.5 m-0 leading-[1.05] tracking-[-0.03em]">
                  Mua theo danh mục
                </h2>
              </div>
              <Link
                to="/products"
                className="group inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-white/85 hover:text-[#E07A2F] transition-colors no-underline whitespace-nowrap"
              >
                <span>Toàn bộ {categoryCards.length} danh mục</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {/* Asymmetric Bento Mosaic: Slot 1 tall hero + Slot 2 wide split + Slots 3-4 twin tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-4">
              {categoryCards.slice(0, 4).map((cat, idx) => {
                const isLead = idx === 0;
                const isWide = idx === 1;
                const layoutCls = isLead
                  ? "col-span-2 lg:col-span-6 lg:row-span-2 min-h-[300px] sm:min-h-[360px] lg:min-h-[470px]"
                  : isWide
                    ? "col-span-2 lg:col-span-6 min-h-[210px] sm:min-h-[230px]"
                    : "col-span-1 lg:col-span-3 min-h-[210px] sm:min-h-[224px]";
                return (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    className={`group relative flex flex-col justify-between overflow-hidden bg-[#141720] border border-white/12 hover:border-[#E07A2F]/80 transition-colors no-underline text-white ${layoutCls}`}
                  >
                    {cat.image ? (
                      <ProductImage
                        src={cat.image}
                        alt={cat.name}
                        className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.06] ${
                          isWide ? "object-center" : "object-top"
                        }`}
                      />
                    ) : (
                      <div className="absolute inset-0 bg-[#1B1F2A]" aria-hidden="true" />
                    )}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: isWide
                          ? "linear-gradient(90deg, rgba(11,13,18,0.92) 0%, rgba(11,13,18,0.58) 54%, rgba(11,13,18,0.22) 100%)"
                          : "linear-gradient(180deg, rgba(11,13,18,0.34) 0%, rgba(11,13,18,0.18) 38%, rgba(11,13,18,0.92) 100%)",
                      }}
                      aria-hidden="true"
                    />

                    <div className="relative z-10 p-4 sm:p-5 flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-white/75 tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {cat.count > 0 && (
                        <span className="px-2.5 py-1 bg-[#0B0D12]/80 border border-white/20 text-white text-[10.5px] font-mono font-bold tabular-nums">
                          {cat.count} SP
                        </span>
                      )}
                    </div>

                    <div
                      className={`relative z-10 p-4 sm:p-6 flex items-end justify-between gap-3 ${
                        isWide ? "max-w-[76%]" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <h3
                          className={`font-display font-extrabold text-white m-0 leading-[1.08] tracking-[-0.025em] group-hover:text-[#E07A2F] transition-colors ${
                            isLead
                              ? "text-[26px] sm:text-[34px]"
                              : isWide
                                ? "text-[22px] sm:text-[26px]"
                                : "text-[17px] sm:text-[20px]"
                          }`}
                        >
                          {cat.name}
                        </h3>
                        {(isLead || isWide) && cat.description && (
                          <p className="text-xs sm:text-[13.5px] text-white/75 line-clamp-2 mt-1.5 m-0 max-w-[38ch]">
                            {cat.description}
                          </p>
                        )}
                      </div>
                      <span className="w-9 h-9 bg-white text-[#0B0D12] group-hover:bg-[#E07A2F] group-hover:text-white inline-flex items-center justify-center shrink-0 transition-colors">
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Extra BE categories as interactive index rail */}
            {categoryCards.length > 4 && (
              <div className="mt-5 flex items-center gap-2 overflow-x-auto ss-no-scrollbar ss-scroll-fade-r pr-8 pb-1">
                {categoryCards.slice(4, 14).map((cat, idx) => (
                  <Link
                    key={`cat-chip-${cat.id}`}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    className="inline-flex items-center gap-2 min-h-[38px] px-3.5 bg-white/[0.06] hover:bg-white text-white hover:text-[#0B0D12] border border-white/15 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors no-underline"
                  >
                    <span className="font-mono text-[10px] opacity-60 tabular-nums">
                      {String(idx + 5).padStart(2, "0")}
                    </span>
                    <span>{cat.name}</span>
                    {cat.count > 0 && (
                      <span className="font-mono text-[10.5px] opacity-70 tabular-nums">
                        ({cat.count})
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================================
          8. WARM STONE SPLIT STAGE — KHÁM PHÁ THEO THƯƠNG HIỆU (DEDUPLICATED)
         ================================================================ */}
      {brandStats.length > 0 && activeProducts.length > 0 && (
        <section className="bg-[#F6F5F2] border-b border-[#0C0D10]/10" aria-label="Thương hiệu phân phối">
          <div className="ss-container py-12 sm:py-16 lg:py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#666A73] m-0">
                  Đối Tác Chính Hãng
                </p>
                <h2 className="font-display font-extrabold text-[1.9rem] sm:text-[2.6rem] text-[#0C0D10] mt-1.5 m-0 leading-[1.05] tracking-[-0.03em]">
                  Khám phá theo thương hiệu
                </h2>
              </div>
              <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#666A73] m-0 tabular-nums whitespace-nowrap shrink-0">
                {brandStats.length} thương hiệu đang có hàng
              </p>
            </div>

            {/* Interactive Brand Count Rail */}
            <div className="flex items-center gap-2 overflow-x-auto ss-no-scrollbar ss-scroll-fade-r pr-8 pb-5 mb-6 border-b border-[#0C0D10]/12">
              {[{ name: "ALL", count: activeProducts.length }, ...brandStats.slice(0, 8)].map(
                ({ name, count }) => {
                  const active = selectedBrandTab === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedBrandTab(name)}
                      className={`inline-flex items-center gap-2 px-4 min-h-[40px] text-[12px] font-bold uppercase tracking-[0.06em] whitespace-nowrap border cursor-pointer shrink-0 ${
                        active
                          ? "bg-[#0C0D10] text-white border-[#0C0D10]"
                          : "bg-white text-[#23262E] border-[#0C0D10]/15 hover:border-[#0C0D10]"
                      }`}
                    >
                      <span>{name === "ALL" ? "Tất cả" : name}</span>
                      <span
                        className={`font-mono text-[10.5px] tabular-nums ${
                          active ? "text-white/75" : "text-[#666A73]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                },
              )}
            </div>

            {/* Split Brand Stage: Dark Brand Metrics Slab + 4 Horizontal Editorial Product Rows */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              <div className="lg:col-span-5 bg-[#0C0D10] text-white p-6 sm:p-8 flex flex-col justify-between gap-6 border border-[#0C0D10]">
                <div>
                  <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.18em] text-[#E07A2F]">
                    {selectedBrandTab === "ALL" ? "Brand Showcase" : "Thương hiệu đang chọn"}
                  </span>
                  <h3 className="font-display font-extrabold text-[clamp(2rem,4vw,3rem)] text-white leading-[1.02] tracking-[-0.03em] mt-2.5 m-0 break-words">
                    {selectedBrandTab === "ALL" ? "Đa Thương Hiệu" : selectedBrandTab}
                  </h3>
                  <p className="text-sm text-white/70 leading-relaxed mt-3 mb-0 max-w-[38ch]">
                    {selectedBrandTab === "ALL"
                      ? "Chọn từng hãng ở thanh phía trên để xem nhanh số lượng SKU, ưu đãi hiện hành và sản phẩm gợi ý."
                      : `Tổng hợp các mẫu ${selectedBrandTab} chính hãng đang kinh doanh tại StyleStore.`}
                  </p>
                </div>

                {/* Live BE metrics for selected brand */}
                <div className="grid grid-cols-3 border-y border-white/15 py-4 divide-x divide-white/15">
                  <div className="pr-3">
                    <p className="font-mono font-extrabold text-xl sm:text-2xl text-white m-0 tabular-nums leading-none">
                      {brandMetrics.total}
                    </p>
                    <p className="text-[11px] text-white/60 mt-1.5 m-0">Sản phẩm</p>
                  </div>
                  <div className="px-3">
                    <p className="font-mono font-extrabold text-xl sm:text-2xl text-[#6EE7B7] m-0 tabular-nums leading-none">
                      {brandMetrics.inStock}
                    </p>
                    <p className="text-[11px] text-white/60 mt-1.5 m-0">Còn hàng</p>
                  </div>
                  <div className="pl-3">
                    <p className="font-mono font-extrabold text-xl sm:text-2xl text-[#FBBF24] m-0 tabular-nums leading-none">
                      {brandMetrics.onSale}
                    </p>
                    <p className="text-[11px] text-white/60 mt-1.5 m-0">Đang giảm</p>
                  </div>
                </div>

                <Link
                  to={
                    selectedBrandTab === "ALL"
                      ? "/products"
                      : `/products?brand=${encodeURIComponent(selectedBrandTab)}`
                  }
                  className="group inline-flex items-center justify-between gap-3 min-h-[46px] px-5 bg-white text-[#0C0D10] hover:bg-[#E07A2F] hover:text-white text-[12px] font-bold uppercase tracking-[0.08em] transition-colors no-underline"
                >
                  <span>
                    {selectedBrandTab === "ALL"
                      ? "Xem toàn bộ thương hiệu"
                      : `Khám phá ${selectedBrandTab}`}
                  </span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <div className="lg:col-span-7 flex flex-col gap-3">
                {brandShowcaseProducts.map((product, idx) => {
                  const price = getDiscountedPrice(product);
                  const compare = Number(product.compareAtPrice ?? 0);
                  const pct = getProductDiscountPct(product);
                  return (
                    <article
                      key={`brand-row-${product.id}`}
                      className="group flex items-stretch bg-white border border-[#0C0D10]/10 hover:border-[#0C0D10] transition-colors overflow-hidden"
                    >
                      <Link
                        to={ROUTES.SHOP.DETAILS(product.id)}
                        className="relative w-24 sm:w-32 shrink-0 bg-[#EFEFF2] overflow-hidden block"
                      >
                        <ProductImage
                          src={product.thumbnail || product.images?.[0]}
                          alt={product.name}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.06]"
                        />
                        {pct > 0 && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#C8102E] text-white text-[10px] font-mono font-bold tabular-nums">
                            -{pct}%
                          </span>
                        )}
                      </Link>

                      <div className="flex-1 min-w-0 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.1em] text-[#666A73]">
                            <span className="tabular-nums">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {product.brand || "StyleStore"}
                              {product.category ? ` / ${product.category}` : ""}
                            </span>
                          </div>
                          <Link
                            to={ROUTES.SHOP.DETAILS(product.id)}
                            className="no-underline text-[#0C0D10] hover:text-[#C8102E] transition-colors block mt-1"
                          >
                            <h3 className="text-[14px] sm:text-[15px] font-bold leading-snug line-clamp-1 m-0">
                              {product.name}
                            </h3>
                          </Link>
                          <div className="flex flex-wrap items-baseline gap-2 mt-1.5">
                            <span className="font-mono font-extrabold text-[14px] sm:text-[15px] text-[#0C0D10] tabular-nums">
                              {product.hasPriceRange
                                ? `Từ ${formatVND(price)}`
                                : formatVND(price)}
                            </span>
                            {compare > price && (
                              <span className="font-mono text-[11.5px] text-[#C8102E] line-through tabular-nums">
                                {formatVND(compare)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setQuickViewProduct(product)}
                            aria-label={`Xem nhanh ${product.name}`}
                            className="w-9 h-9 inline-flex items-center justify-center bg-[#F6F5F2] hover:bg-[#0C0D10] text-[#0C0D10] hover:text-white border border-[#0C0D10]/15 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <Link
                            to={ROUTES.SHOP.DETAILS(product.id)}
                            aria-label={`Mở chi tiết ${product.name}`}
                            className="w-9 h-9 inline-flex items-center justify-center bg-[#0C0D10] hover:bg-[#E07A2F] text-white transition-colors no-underline"
                          >
                            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          9. COMPACT HORIZONTAL HISTORY STRIP — SẢN PHẨM BẠN VỪA XEM
         ================================================================ */}
      {recentlyViewedProducts.length > 0 && (
        <section className="bg-white">
          <div className="ss-container py-10 sm:py-12">
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#666A73] m-0">
                  Tiếp Tục Xem
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0C0D10] mt-1 m-0 tracking-[-0.02em]">
                  Sản phẩm bạn vừa xem
                </h2>
              </div>
              <Link
                to="/products"
                className="ss-trionn-cta-link text-[#0C0D10] no-underline whitespace-nowrap"
              >
                <span>Xem thêm</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex overflow-x-auto snap-x snap-proximity ss-no-scrollbar gap-3 pb-1 md:grid md:grid-cols-2 lg:grid-cols-4 md:overflow-visible">
              {recentlyViewedProducts.slice(0, 4).map((product) => {
                const price = getDiscountedPrice(product);
                return (
                  <Link
                    key={`rv-${product.id}`}
                    to={ROUTES.SHOP.DETAILS(product.id)}
                    className="group w-[268px] shrink-0 snap-start md:w-auto flex items-center gap-3 p-2.5 bg-[#FAFAFA] hover:bg-white border border-[#0C0D10]/10 hover:border-[#0C0D10] transition-colors no-underline text-[#0C0D10]"
                  >
                    <div className="w-[72px] h-[72px] shrink-0 bg-[#EFEFF2] overflow-hidden">
                      <ProductImage
                        src={product.thumbnail || product.images?.[0]}
                        alt={product.name}
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.06]"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[#666A73] truncate m-0">
                        {product.brand || product.category || "StyleStore"}
                      </p>
                      <p className="text-[13px] font-bold text-[#0C0D10] group-hover:text-[#C8102E] transition-colors line-clamp-1 mt-0.5 m-0">
                        {product.name}
                      </p>
                      <p className="text-[12.5px] font-mono font-extrabold text-[#0C0D10] tabular-nums mt-1 m-0">
                        {product.hasPriceRange
                          ? `Từ ${formatVND(price)}`
                          : formatVND(price)}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#666A73] group-hover:text-[#0C0D10] shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <QuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};

export default HomeIndex;
