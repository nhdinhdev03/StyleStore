import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  useShop,
  compareByStockFirst,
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
    const withRealImage = activeProducts.filter((p) => {
      const src = String(p?.thumbnail || p?.images?.[0] || "").trim();
      return src.length > 4 && !src.includes("logo") && !src.includes("placeholder");
    });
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

    if (categories.length > 0) {
      const populated = categories
        .map((cat) => {
          const sample =
            activeProducts.find(
              (p) => p.category === cat.name && isProductAvailable(p),
            ) || activeProducts.find((p) => p.category === cat.name);
          return {
            id: cat.id,
            name: cat.name,
            description: cat.description,
            count: counts[cat.name] || 0,
            image: sample?.thumbnail || null,
          };
        })
        .sort((a, b) => b.count - a.count || Number(b.id) - Number(a.id));
      const withProducts = populated.filter((c) => c.count > 0);
      return (withProducts.length > 0 ? withProducts : populated).slice(0, 4);
    }

    return Object.entries(counts)
      .slice(0, 4)
      .map(([name, count], idx) => ({
        id: idx + 1,
        name,
        description: "",
        count,
        image:
          activeProducts.find(
            (p) => p.category === name && isProductAvailable(p),
          )?.thumbnail ||
          activeProducts.find((p) => p.category === name)?.thumbnail ||
          null,
      }));
  }, [categories, activeProducts]);

  const tabOptions = useMemo(() => {
    const names = Array.from(
      new Set(activeProducts.map((p) => p.category)),
    ).slice(0, 4);
    return ["ALL", "NEWEST", ...names];
  }, [activeProducts]);

  const showcaseProducts = useMemo(() => {
    if (selectedCategoryTab === "ALL") {
      return [...activeProducts].sort(compareByStockFirst).slice(0, 8);
    }
    if (selectedCategoryTab === "NEWEST") {
      return [...activeProducts]
        .sort(
          (a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id),
        )
        .slice(0, 8);
    }
    return activeProducts
      .filter((p) => p.category === selectedCategoryTab)
      .sort(compareByStockFirst)
      .slice(0, 8);
  }, [activeProducts, selectedCategoryTab]);

  const displayBrands = useMemo(() => {
    if (brands.length > 0) return brands.map((b) => b.name).filter(Boolean);
    return Array.from(
      new Set(
        activeProducts
          .map((p) => p.brand)
          .filter((b) => b && b !== "StyleStore"),
      ),
    );
  }, [brands, activeProducts]);

  const brandShowcaseProducts = useMemo(() => {
    if (selectedBrandTab === "ALL") return activeProducts.slice(0, 4);
    return activeProducts
      .filter(
        (p) => (p.brand || "").toLowerCase() === selectedBrandTab.toLowerCase(),
      )
      .slice(0, 4);
  }, [activeProducts, selectedBrandTab]);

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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 mb-7 border-b border-[#0C0D10]/10">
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
              className="flex items-center gap-5 sm:gap-7 overflow-x-auto ss-no-scrollbar -mb-[17px] pr-2"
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
            colsClass="grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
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
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {showcaseProducts.slice(0, 8).map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={idx < 4}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>

            <div className="mt-10 sm:mt-12 flex justify-center">
              <Link
                to="/products"
                className="group inline-flex items-center gap-2.5 min-h-[48px] px-9 rounded-full border border-[#0C0D10] bg-[#0C0D10] text-white text-[12.5px] font-bold uppercase tracking-[0.1em] hover:bg-[#E07A2F] hover:border-[#E07A2F] transition-colors no-underline"
              >
                <span>Xem tất cả {activeProducts.length} sản phẩm</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </>
        )}
        </div>
      </section>

      {/* ================================================================
          7. GALLERY LIGHT (#F4F4F6) — LOOKBOOK DANH MỤC & THƯƠNG HIỆU
         ================================================================ */}
      {categoryCards.length > 0 && (
        <section
          id="categories-section"
          className="bg-[#F4F4F6] border-b border-[#0C0D10]/[0.08]"
        >
          <div className="ss-container py-12 sm:py-16 lg:py-20">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#666A73] m-0">
                  Lookbook Danh Mục
                </p>
                <h2 className="font-display font-extrabold text-[1.9rem] sm:text-[2.6rem] text-[#0C0D10] mt-1.5 m-0 leading-[1.05] tracking-[-0.03em]">
                  Mua theo danh mục
                </h2>
              </div>
              <Link
                to="/products"
                className="ss-trionn-cta-link text-[#0C0D10] no-underline whitespace-nowrap"
              >
                <span>Tất cả</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {categoryCards.slice(0, 4).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${encodeURIComponent(cat.name)}`}
                  className="group flex flex-col no-underline text-[#0C0D10]"
                >
                  <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-white ring-1 ring-inset ring-[#0C0D10]/[0.07]">
                    {cat.image ? (
                      <ProductImage
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-slow ease-editorial"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#E2E3E8]" />
                    )}
                    {cat.count > 0 && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#0C0D10] text-[11px] font-mono font-bold tabular-nums shadow-sm">
                        {cat.count} SP
                      </span>
                    )}
                  </div>
                  <div className="pt-3 flex flex-col gap-0.5">
                    <h3 className="text-[15px] font-bold text-[#0C0D10] group-hover:text-[#E07A2F] transition-colors m-0">
                      {cat.name}
                    </h3>
                    <p className="text-[13px] text-[#4A4D55] line-clamp-1 m-0">
                      {cat.description || "Khám phá bộ sưu tập mới nhất"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {displayBrands.length > 0 && activeProducts.length > 0 && (
        <section className="bg-white" aria-label="Thương hiệu phân phối">
          <div className="ss-container py-12 sm:py-16 lg:py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-7 border-b border-[#0C0D10]/10">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#666A73] m-0">
                  Đối Tác Chính Hãng
                </p>
                <h2 className="font-display font-extrabold text-[1.9rem] sm:text-[2.6rem] text-[#0C0D10] mt-1.5 m-0 leading-[1.05] tracking-[-0.03em]">
                  Khám phá theo thương hiệu
                </h2>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto ss-no-scrollbar pb-0.5">
                {["ALL", ...displayBrands.slice(0, 6)].map((brandName) => {
                  const active = selectedBrandTab === brandName;
                  return (
                    <button
                      key={brandName}
                      type="button"
                      onClick={() => setSelectedBrandTab(brandName)}
                      className={`px-4 min-h-[38px] rounded-full text-[12px] font-bold uppercase tracking-[0.06em] whitespace-nowrap border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0C0D10] text-white border-[#0C0D10]"
                          : "bg-white text-[#4A4D55] border-[#0C0D10]/15 hover:border-[#0C0D10] hover:text-[#0C0D10]"
                      }`}
                    >
                      {brandName === "ALL" ? "Tất cả" : brandName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {brandShowcaseProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          9. RECENTLY VIEWED
         ================================================================ */}
      {recentlyViewedProducts.length > 0 && (
        <section className="ss-container pb-16 pt-12 border-t border-[#0C0D10]/10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#666A73] m-0">
                Tiếp Tục Xem
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#0C0D10] mt-1 m-0 tracking-[-0.02em]">
                Sản phẩm bạn vừa xem
              </h2>
            </div>
            <Link
              to="/products"
              className="ss-trionn-cta-link text-[#0C0D10] no-underline"
            >
              <span>Xem thêm</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex overflow-x-auto snap-x snap-proximity ss-no-scrollbar gap-3 pb-2 md:grid md:grid-cols-4 md:overflow-visible sm:gap-4">
            {recentlyViewedProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
                className="w-[74vw] shrink-0 snap-start md:w-auto"
              />
            ))}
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
