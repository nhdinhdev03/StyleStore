import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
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
import { DEFAULT_HERO_SLIDES } from "constants/heroSlidePresets";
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

const POSTER_IMG = "/images/auth-editorial.jpg";
const CAMPAIGN_BANNER_IMG =
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=1600&q=85";

const TRUST_HIGHLIGHTS = [
  { icon: Truck, label: "Freeship đơn từ 500K", to: "/policy/shipping" },
  { icon: RotateCcw, label: "Đổi size tận nhà 30 ngày", to: "/policy/returns" },
  { icon: ShieldCheck, label: "Chính hãng 100%", to: "/about" },
  { icon: Headphones, label: "Tư vấn 1900 6868", to: "/contact" },
];

const DISCIPLINE_STACK = [
  {
    index: "01",
    label: "CHẠY BỘ",
    sub: "Siêu nhẹ · Hoàn trả năng lượng",
    image:
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=800&q=80",
    to: "/products?q=ch%E1%BA%A1y",
  },
  {
    index: "02",
    label: "TẬP LUYỆN",
    sub: "Co giãn 4 chiều · Phom chuẩn",
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=800&q=80",
    to: "/products?sort=bestseller",
  },
  {
    index: "03",
    label: "BÓNG ĐÁ",
    sub: "Đội tuyển · Câu lạc bộ",
    image:
      "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=800&q=80",
    to: "/products?q=b%C3%B3ng",
  },
  {
    index: "04",
    label: "PHỤ KIỆN",
    sub: "Túi, vớ, nón & kính thể thao",
    image: "/images/auth-editorial.jpg",
    to: "/products?sort=newest",
  },
];

const TRAINING_MODALITIES = {
  ALL: [
    {
      title: "Chạy bộ & tốc độ",
      subtitle: "Siêu nhẹ, thoáng khí, hoàn trả năng lượng",
      image:
        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?q=ch%E1%BA%A1y",
    },
    {
      title: "Tập tạ & sức mạnh",
      subtitle: "Phom gọn linh hoạt, bền bỉ từng hiệp tập",
      image:
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?sort=bestseller",
    },
    {
      title: "Phụ kiện hiệu suất",
      subtitle: "Vớ, nón, kính & túi tập chuẩn gu",
      image:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?sort=newest",
    },
    {
      title: "Outlet · Ưu đãi",
      subtitle: "Săn giá tốt cho trang bị chính hãng",
      image: "/images/auth-editorial.jpg",
      to: "/products?sort=price-asc",
    },
  ],
  PERFORMANCE: [
    {
      title: "Chạy đường dài",
      subtitle: "Đệm êm, kiểm soát mồ hôi suốt hành trình",
      image:
        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?q=ch%E1%BA%A1y",
    },
    {
      title: "Cường độ cao (HIIT)",
      subtitle: "Co giãn 4 chiều, bám sát chuyển động",
      image:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?sort=bestseller",
    },
    {
      title: "Phòng gym chuyên sâu",
      subtitle: "Thiết kế tối giản, tôn dáng vận động viên",
      image:
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products",
    },
    {
      title: "Phục hồi & hằng ngày",
      subtitle: "Chất liệu mềm thoáng mặc từ sáng tới tối",
      image: "/images/auth-editorial.jpg",
      to: "/products?sort=newest",
    },
  ],
};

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
  const [activeHeroSlide, setActiveHeroSlide] = useState(null);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState("ALL");
  const [selectedBrandTab, setSelectedBrandTab] = useState("ALL");
  const [trainingMode, setTrainingMode] = useState("ALL");
  const [activeDiscipline, setActiveDiscipline] = useState(0);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const prefersReducedMotion = useReducedMotion();
  const [newDropAutoPlay, setNewDropAutoPlay] = useState(true);
  const [newDropPaused, setNewDropPaused] = useState(false);
  const [newDropInView, setNewDropInView] = useState(false);
  const [newDropScroll, setNewDropScroll] = useState({
    progress: 0.25,
    canPrev: false,
    canNext: true,
  });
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
      }
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setHeroSlides((prev) => (prev.length > 0 ? prev : DEFAULT_HERO_SLIDES));
        setActiveHeroSlide((prev) => prev || DEFAULT_HERO_SLIDES[0]);
      }
    } finally {
      setHeroLoading(false);
    }
  }, []);

  // Live Admin-to-Home DB sync: mount + tab focus + cross-tab BroadcastChannel/storage
  useEffect(() => {
    const controller = new AbortController();
    loadHeroSlides(controller.signal);

    const handleFocus = () => loadHeroSlides();
    window.addEventListener("focus", handleFocus);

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

  const newestProducts = useMemo(
    () =>
      [...activeProducts]
        .sort(
          (a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id),
        )
        .slice(0, 10),
    [activeProducts],
  );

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
      setNewDropScroll({ progress: 1, canPrev: false, canNext: false });
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    const visibleShare = el.clientWidth / el.scrollWidth;
    setNewDropScroll({
      progress: Math.min(
        1,
        Math.max(visibleShare, visibleShare + ratio * (1 - visibleShare)),
      ),
      canPrev: el.scrollLeft > 4,
      canNext: el.scrollLeft < maxScroll - 4,
    });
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
    newDropAutoPlay &&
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
    }, 3800);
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
      3500,
    );
  }, []);

  const scrollCarousel = (dir) => {
    const el = newDropRef.current;
    if (!el) return;
    const distance = Math.max(300, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  const modalityItems =
    TRAINING_MODALITIES[trainingMode] || TRAINING_MODALITIES.ALL;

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
      ) : null}

      {/* ================================================================
          2. SLIM ARCHITECTURAL TRUST BAR (Single-line, zero repetition)
         ================================================================ */}
      <div
        className={`bg-white border-b border-[#0C0D10]/10 ${
          heroSlides.length === 0 && !heroLoading ? "pt-16 sm:pt-20" : ""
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
        className="relative bg-white border-t border-[#0C0D10]/[0.08] overflow-hidden py-14 sm:py-20"
        aria-labelledby="new-arrivals-heading"
      >
        <div className="relative z-10 ss-container">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
            <div className="flex flex-col gap-3">
              <h2
                id="new-arrivals-heading"
                className="font-display font-extrabold text-[clamp(2.2rem,4.6vw,3.6rem)] text-[#0C0D10] m-0 leading-[1.02] tracking-[-0.04em]"
              >
                Hàng Mới Về
              </h2>
              <p className="text-[14.5px] sm:text-[15.5px] text-[#4A4D55] m-0 max-w-xl leading-relaxed">
                Các thiết kế vừa cập kho — ưu tiên sẵn size, đặt nhanh giao
                trong 1–4 ngày toàn quốc.
              </p>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <Link
                to="/products?sort=newest"
                className="group inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-[#0C0D10] text-white text-[12px] font-bold uppercase tracking-[0.1em] hover:bg-[#C8102E] transition-colors no-underline whitespace-nowrap"
              >
                <span>Xem tất cả</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              {!prefersReducedMotion && newestProducts.length > 1 && (
                <button
                  type="button"
                  onClick={() => setNewDropAutoPlay((prev) => !prev)}
                  aria-pressed={!newDropAutoPlay}
                  aria-label={
                    newDropAutoPlay
                      ? "Tạm dừng tự động trượt"
                      : "Bật tự động trượt"
                  }
                  title={newDropAutoPlay ? "Tạm dừng tự trượt" : "Bật tự trượt"}
                  className={`w-11 h-11 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    newDropAutoPlay
                      ? "border-[#0C0D10]/20 bg-white text-[#0C0D10] hover:bg-[#0C0D10] hover:text-white"
                      : "border-[#0C0D10] bg-[#0C0D10] text-white hover:bg-[#23262E]"
                  }`}
                >
                  {newDropAutoPlay ? (
                    <Pause className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                  )}
                </button>
              )}
              <div className="hidden sm:inline-flex items-center border border-[#0C0D10]/20 rounded-full overflow-hidden bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => scrollCarousel(-1)}
                  disabled={!newDropScroll.canPrev}
                  aria-label="Trượt sang trái"
                  className="w-11 h-11 text-[#0C0D10] inline-flex items-center justify-center border-0 border-r border-[#0C0D10]/15 bg-transparent hover:bg-[#0C0D10] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#0C0D10] disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel(1)}
                  disabled={!newDropScroll.canNext}
                  aria-label="Trượt sang phải"
                  className="w-11 h-11 text-[#0C0D10] inline-flex items-center justify-center border-0 bg-transparent hover:bg-[#0C0D10] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#0C0D10] disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {catalogLoading ? (
            <ProductGridSkeleton
              count={4}
              colsClass="grid-cols-2 lg:grid-cols-4"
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
                className="flex overflow-x-auto snap-x snap-mandatory ss-no-scrollbar gap-3.5 sm:gap-4 pb-3 pt-1"
              >
                {newestProducts.map((product, idx) => {
                  const available = isProductAvailable(product);
                  const isTopDrop = idx < 3;
                  return (
                    <div
                      key={`new-${product.id}`}
                      className="w-[76vw] sm:w-[44vw] md:w-[31vw] lg:w-[23.8%] shrink-0 snap-start flex flex-col rounded-2xl bg-white p-2.5 sm:p-3 border border-[#0C0D10]/10 shadow-[0_14px_30px_-22px_rgba(12,13,16,0.22)] hover:border-[#C8102E]/45 hover:shadow-[0_22px_40px_-22px_rgba(200,16,46,0.26)] hover:-translate-y-0.5 transition-all duration-300"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#0C0D10]/[0.06]">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-[0.12em] tabular-nums ${
                            isTopDrop
                              ? "px-2 py-0.5 rounded-full bg-[#C8102E] text-white"
                              : "text-[#C8102E]"
                          }`}
                        >
                          {!isTopDrop && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#C8102E]"
                              aria-hidden="true"
                            />
                          )}
                          Mới #{String(idx + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10.5px] font-medium whitespace-nowrap ${
                            available ? "text-[#047857]" : "text-[#666A73]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              available ? "bg-[#047857]" : "bg-[#9CA3AF]"
                            }`}
                            aria-hidden="true"
                          />
                          {available ? "Sẵn size" : "Hết hàng"}
                        </span>
                      </div>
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

              {/* Interactive Horizontal Progress Rail */}
              <div className="mt-5 flex items-center gap-4" aria-hidden="true">
                <div className="flex-1 h-[2px] rounded-full bg-[#0C0D10]/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C8102E] to-[#E07A2F] transition-[width] duration-200 ease-out"
                    style={{
                      width: `${Math.round(newDropScroll.progress * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono font-bold text-[#4A4D55] tabular-nums shrink-0">
                  {String(newestProducts.length).padStart(2, "0")} MẪU
                </span>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* ================================================================
          6. INTERACTIVE STACKED DISCIPLINE SHOWCASE (Unified Surface)
         ================================================================ */}
      <section
        className="relative bg-[#F4F4F6] border-y border-[#0C0D10]/[0.08] overflow-hidden"
        aria-label="Khám phá theo bộ môn"
      >
        <div className="relative z-10 ss-container py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 flex flex-col divide-y divide-[#0C0D10]/10 border-y border-[#0C0D10]/10">
              {DISCIPLINE_STACK.map((item, idx) => {
                const isActive = activeDiscipline === idx;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onMouseEnter={() => setActiveDiscipline(idx)}
                    onFocus={() => setActiveDiscipline(idx)}
                    className="group flex items-center justify-between gap-4 py-4 sm:py-5 no-underline"
                  >
                    <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                      <span
                        className={`text-[12px] font-mono font-bold shrink-0 transition-colors ${
                          isActive ? "text-[#E07A2F]" : "text-[#666A73]"
                        }`}
                      >
                        {item.index}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block ss-trionn-stack-item font-display font-extrabold text-[clamp(2.1rem,5.8vw,4.6rem)] leading-[1.12] tracking-[-0.035em] ${
                            isActive
                              ? "text-[#0C0D10]"
                              : "text-[#0C0D10] ss-trionn-outline-desktop"
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="block text-[12.5px] sm:text-[13.5px] text-[#4A4D55] mt-0.5">
                          {item.sub}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border inline-flex items-center justify-center shrink-0 transition-all duration-200 ${
                        isActive
                          ? "bg-[#0C0D10] border-[#0C0D10] text-white"
                          : "bg-white border-[#0C0D10]/15 text-[#0C0D10] group-hover:bg-[#0C0D10] group-hover:text-white"
                      }`}
                      aria-hidden="true"
                    >
                      <ArrowUpRight className="w-5 h-5" />
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Live Hover-Synced Rounded Editorial Preview Card */}
            <div className="hidden lg:block lg:col-span-5">
              <Link
                to={DISCIPLINE_STACK[activeDiscipline].to}
                className="group relative block aspect-[4/5] w-full max-w-[420px] ml-auto rounded-3xl overflow-hidden bg-[#0C0D10] ring-1 ring-inset ring-black/10 shadow-[0_28px_64px_-24px_rgba(12,13,16,0.35)] no-underline"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={DISCIPLINE_STACK[activeDiscipline].label}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0"
                  >
                    <ProductImage
                      src={DISCIPLINE_STACK[activeDiscipline].image}
                      alt={DISCIPLINE_STACK[activeDiscipline].label}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/90 via-[#0C0D10]/20 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-7 flex items-end justify-between gap-4 text-white">
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#E07A2F]">
                      {DISCIPLINE_STACK[activeDiscipline].index} / 04
                    </span>
                    <p className="font-display font-extrabold text-3xl leading-[1.1] mt-1 m-0">
                      {DISCIPLINE_STACK[activeDiscipline].label}
                    </p>
                    <p className="text-[13.5px] text-white/80 mt-1 m-0">
                      {DISCIPLINE_STACK[activeDiscipline].sub}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-full bg-white text-[#0C0D10] inline-flex items-center justify-center shrink-0 group-hover:bg-[#E07A2F] group-hover:text-white transition-colors">
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          6. PURE WHITE GALLERY — SẢN PHẨM NỔI BẬT
         ================================================================ */}
      <section className="ss-container py-12 sm:py-16 lg:py-20 bg-white">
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
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {/* Desktop Vertical Rounded Editorial Poster */}
              <Link
                to={
                  selectedCategoryTab === "ALL" ||
                  selectedCategoryTab === "NEWEST"
                    ? "/products?sort=newest"
                    : `/products?category=${encodeURIComponent(selectedCategoryTab)}`
                }
                className="hidden xl:flex group relative rounded-2xl overflow-hidden bg-[#0C0D10] text-white flex-col justify-end p-6 min-h-[380px] no-underline ring-1 ring-inset ring-white/10"
              >
                <ProductImage
                  src={POSTER_IMG}
                  alt="Bộ sưu tập thể thao StyleStore"
                  className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-slow ease-editorial"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/90 via-[#0C0D10]/30 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex flex-col gap-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#E07A2F]">
                    StyleStore Edit
                  </span>
                  <h3 className="font-display text-2xl font-extrabold text-white leading-[1.12] tracking-[-0.02em] m-0">
                    {selectedCategoryTab === "ALL"
                      ? "Hiệu suất đỉnh cao"
                      : selectedCategoryTab === "NEWEST"
                        ? "Hàng mới lên kệ"
                        : selectedCategoryTab}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-white mt-2">
                    <span>Khám phá</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>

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
      </section>

      {/* ================================================================
          7. DARK OBSIDIAN PERFORMANCE LAB & TRAINING MODALITIES
         ================================================================ */}
      <section
        className="ss-obsidian-ambient text-white py-12 sm:py-16 lg:py-20"
        aria-label="Chọn theo bộ môn"
      >
        <div className="ss-container flex flex-col gap-10 sm:gap-14">
          {/* Rounded Editorial Campaign Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-[#14161B] border border-white/10 min-h-[340px] sm:min-h-[420px] flex items-end">
            <ProductImage
              src={CAMPAIGN_BANNER_IMG}
              alt="StyleStore Performance Training Campaign"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-65"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/95 via-[#0C0D10]/45 to-transparent"
              aria-hidden="true"
            />
            <div className="relative z-10 p-6 sm:p-10 lg:p-14 max-w-2xl flex flex-col gap-4">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#E07A2F]">
                <span className="w-4 h-[1px] bg-[#E07A2F]" aria-hidden="true" />
                StyleStore Performance Lab
              </span>
              <h2 className="font-display font-extrabold text-[1.95rem] sm:text-[2.8rem] lg:text-[3.3rem] text-white leading-[1.06] tracking-[-0.03em] m-0">
                Chọn lọc cho mọi buổi tập.
              </h2>
              <p className="text-[14px] sm:text-[15px] text-white/80 leading-relaxed m-0 max-w-lg">
                Chất liệu thoáng khí, phom dáng chuẩn thể hình người Việt — sẵn
                sàng đồng hành từ phòng tập, đường chạy đến nhịp sống đô thị.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 min-h-[46px] px-7 rounded-full bg-white text-[#0C0D10] text-[12px] font-extrabold uppercase tracking-[0.1em] hover:bg-[#E07A2F] hover:text-white transition-colors no-underline"
                >
                  <span>Mua sắm ngay</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/products?sort=price-asc"
                  className="ss-trionn-cta-link text-white no-underline"
                >
                  <span>Xem Outlet</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="ss-trionn-divider is-dark" aria-hidden="true">
            <span className="ss-trionn-divider-tick">+</span>
          </div>

          {/* Modality Cards Grid */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-white/55 m-0">
                  Train Your Way
                </p>
                <h2 className="font-display font-extrabold text-[1.9rem] sm:text-[2.6rem] text-white mt-1.5 m-0 leading-[1.05] tracking-[-0.03em]">
                  Bạn tập luyện thế nào?
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Chế độ xem bộ môn"
                className="inline-flex p-1 rounded-full bg-white/[0.08] border border-white/15 w-fit"
              >
                {[
                  { key: "ALL", label: "Nhu cầu chính" },
                  { key: "PERFORMANCE", label: "Cường độ tập" },
                ].map(({ key, label }) => {
                  const active = trainingMode === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTrainingMode(key)}
                      className={`px-4 min-h-[38px] rounded-full text-[12px] font-bold uppercase tracking-[0.06em] border-0 cursor-pointer transition-colors ${
                        active
                          ? "bg-white text-[#0C0D10]"
                          : "bg-transparent text-white/75 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {modalityItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.to}
                  className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#14161B] ring-1 ring-inset ring-white/15 flex flex-col justify-end p-4 sm:p-5 no-underline"
                >
                  <ProductImage
                    src={item.image}
                    alt={item.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-[1.05] transition-transform duration-slow ease-editorial"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/90 via-[#0C0D10]/30 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="relative z-10 flex flex-col gap-1.5">
                    <h3 className="font-display text-[17px] sm:text-[20px] font-extrabold text-white leading-[1.15] tracking-[-0.02em] m-0">
                      {item.title}
                    </h3>
                    <p className="text-[12.5px] sm:text-[13px] text-white/75 line-clamp-2 m-0">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          8. GALLERY LIGHT (#F4F4F6) — LOOKBOOK DANH MỤC & THƯƠNG HIỆU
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
