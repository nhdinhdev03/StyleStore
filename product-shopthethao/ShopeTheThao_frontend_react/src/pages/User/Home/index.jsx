import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Truck,
  RotateCcw,
  ShieldCheck,
  Headphones,
} from "lucide-react";
import { useShop, compareByStockFirst, isProductAvailable } from "context/ShopContext";
import heroSlidesApi from "api/Admin/HeroSlides/heroSlidesApi";
import { DEFAULT_HERO_SLIDES } from "constants/heroSlidePresets";
import HeroSlideshow from "components/common/HeroSlideshow";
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

const TRUST_PILLARS = [
  {
    Icon: Truck,
    title: "Miễn phí vận chuyển",
    desc: "Đơn từ 500.000₫ toàn quốc",
  },
  {
    Icon: RotateCcw,
    title: "Đổi size tận nhà 30 ngày",
    desc: "Linh hoạt đổi mẫu khi chưa vừa",
  },
  {
    Icon: ShieldCheck,
    title: "Chính hãng 100%",
    desc: "Thanh toán COD & QR an toàn",
  },
  {
    Icon: Headphones,
    title: "Hỗ trợ 1900 6868",
    desc: "Tư vấn 08:00 – 21:00 mỗi ngày",
  },
];

const TRAINING_MODALITIES = {
  ALL: [
    {
      title: "CHẠY BỘ & TỐC ĐỘ",
      subtitle: "Siêu nhẹ, thoáng khí, hoàn trả năng lượng",
      image:
        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?q=ch%E1%BA%A1y",
    },
    {
      title: "TẬP TẠ & SỨC MẠNH",
      subtitle: "Phom gọn linh hoạt, bền bỉ từng hiệp tập",
      image:
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?sort=bestseller",
    },
    {
      title: "PHỤ KIỆN HIỆU SUẤT",
      subtitle: "Vớ, nón, kính & đồng hồ thể thao chuẩn gu",
      image:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?sort=newest",
    },
    {
      title: "OUTLET · ƯU ĐÃI",
      subtitle: "Săn giá tốt cho trang bị chính hãng",
      image: "/images/auth-editorial.jpg",
      to: "/products?sort=price-asc",
    },
  ],
  PERFORMANCE: [
    {
      title: "CHẠY ĐƯỜNG DÀI",
      subtitle: "Đệm êm, kiểm soát mồ hôi suốt hành trình",
      image:
        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?q=ch%E1%BA%A1y",
    },
    {
      title: "CƯỜNG ĐỘ CAO (HIIT)",
      subtitle: "Co giãn 4 chiều, bám sát chuyển động",
      image:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products?sort=bestseller",
    },
    {
      title: "PHÒNG GYM CHUYÊN SÂU",
      subtitle: "Thiết kế tối giản, tôn dáng vận động viên",
      image:
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=900&q=80",
      to: "/products",
    },
    {
      title: "PHỤC HỒI & HẰNG NGÀY",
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
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const newDropRef = useRef(null);

  const loadHeroSlides = useCallback(async (signal) => {
    try {
      const list = await heroSlidesApi.getActive(signal ? { signal } : {});
      if (Array.isArray(list)) {
        setHeroSlides(list);
        setActiveHeroSlide(list[0] || null);
      }
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        // Fallback smoothly only if the backend is genuinely unreachable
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
    [products]
  );

  const newestProducts = useMemo(
    () =>
      [...activeProducts]
        .sort((a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id))
        .slice(0, 10),
    [activeProducts]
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
            activeProducts.find((p) => p.category === cat.name && isProductAvailable(p)) ||
            activeProducts.find((p) => p.category === cat.name);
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
          activeProducts.find((p) => p.category === name && isProductAvailable(p))?.thumbnail ||
          activeProducts.find((p) => p.category === name)?.thumbnail ||
          null,
      }));
  }, [categories, activeProducts]);

  const tabOptions = useMemo(() => {
    const names = Array.from(new Set(activeProducts.map((p) => p.category))).slice(0, 4);
    return ["ALL", "NEWEST", ...names];
  }, [activeProducts]);

  const showcaseProducts = useMemo(() => {
    if (selectedCategoryTab === "ALL") {
      return [...activeProducts].sort(compareByStockFirst).slice(0, 8);
    }
    if (selectedCategoryTab === "NEWEST") {
      return [...activeProducts]
        .sort((a, b) => compareByStockFirst(a, b) || Number(b.id) - Number(a.id))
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
          .filter((b) => b && b !== "StyleStore")
      )
    );
  }, [brands, activeProducts]);

  const brandShowcaseProducts = useMemo(() => {
    if (selectedBrandTab === "ALL") return activeProducts.slice(0, 4);
    return activeProducts
      .filter(
        (p) => (p.brand || "").toLowerCase() === selectedBrandTab.toLowerCase()
      )
      .slice(0, 4);
  }, [activeProducts, selectedBrandTab]);

  const scrollCarousel = (dir) => {
    const el = newDropRef.current;
    if (!el) return;
    const distance = Math.max(300, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  const modalityItems = TRAINING_MODALITIES[trainingMode] || TRAINING_MODALITIES.ALL;

  return (
    <div className="bg-white text-[#0A0A0A]">
      {/* ================================================================
          1. FULL-BLEED DB-DRIVEN HERO SLIDESHOW (Managed in Admin)
         ================================================================ */}
      {heroLoading ? (
        <div
          className="relative w-full min-h-[540px] sm:min-h-[640px] lg:min-h-[82vh] max-h-[860px] bg-[#0A0A0A] overflow-hidden"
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
          2. SLIM MONOCHROME 4-PILLAR TRUST BAR (Zero Card Box)
         ================================================================ */}
      <section
        className={`bg-[#F5F5F5] border-y border-[#E5E5E5] ${
          heroSlides.length === 0 && !heroLoading
            ? "mt-16 sm:mt-20"
            : "mt-4 sm:mt-6 lg:mt-8"
        }`}
        aria-label="Cam kết dịch vụ"
      >
        <div className="ss-container">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#E5E5E5]">
            {TRUST_PILLARS.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-center gap-3 py-3.5 sm:py-4 px-2 sm:px-5 lg:justify-center"
              >
                <Icon
                  className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#0A0A0A] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[13px] sm:text-[13.5px] font-bold uppercase tracking-[0.04em] text-[#0A0A0A] leading-tight m-0 truncate">
                    {title}
                  </p>
                  <p className="text-[12.5px] sm:text-[13px] text-[#525252] mt-0.5 leading-tight m-0 truncate">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          3. HÀNG MỚI VỀ — Horizontal Snap Carousel (Gymshark New Drop Row)
         ================================================================ */}
      <section className="ss-container py-9 sm:py-12 lg:py-16" aria-label="Hàng mới về">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.2em] text-[#C8102E] m-0">
              Drop Mới Nhất
            </p>
            <h2 className="ss-athletic-heading text-[2rem] sm:text-[2.6rem] font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
              Hàng Mới Về
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/products?sort=newest"
              className="ss-link-underline text-[13.5px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A] no-underline whitespace-nowrap"
            >
              Xem tất cả
            </Link>
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Trượt sang trái"
                className="w-9 h-9 rounded-[2px] border border-[#D4D4D4] bg-white text-[#0A0A0A] inline-flex items-center justify-center hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Trượt sang phải"
                className="w-9 h-9 rounded-[2px] border border-[#D4D4D4] bg-white text-[#0A0A0A] inline-flex items-center justify-center hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A] transition-colors cursor-pointer"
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
          <div
            ref={newDropRef}
            className="flex overflow-x-auto snap-x snap-mandatory ss-no-scrollbar gap-3 sm:gap-4 pb-2"
          >
            {newestProducts.map((product, idx) => (
              <ProductCard
                key={`new-${product.id}`}
                product={product}
                priority={idx < 4}
                onQuickView={setQuickViewProduct}
                className="w-[72vw] sm:w-[42vw] md:w-[30vw] lg:w-[23.5%] shrink-0 snap-start"
              />
            ))}
          </div>
        ) : null}
      </section>

      {/* ================================================================
          4. FULL-BLEED DARK EDITORIAL CAMPAIGN BANNER
         ================================================================ */}
      <section className="relative w-full overflow-hidden bg-[#0A0A0A] text-white">
        <div className="relative min-h-[380px] sm:min-h-[460px] lg:min-h-[520px] flex items-end">
          <ProductImage
            src={CAMPAIGN_BANNER_IMG}
            alt="StyleStore Performance Training Campaign"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-[#0A0A0A]/15"
            aria-hidden="true"
          />
          <div className="relative z-10 ss-container py-12 sm:py-16 lg:py-20">
            <div className="max-w-xl flex flex-col gap-4">
              <span className="inline-flex items-center gap-2 text-[11.5px] sm:text-[12.5px] font-mono font-bold uppercase tracking-[0.2em] text-white/85">
                <span className="w-4 h-[2px] bg-[#C8102E]" aria-hidden="true" />
                StyleStore Performance Lab
              </span>
              <h2 className="ss-athletic-heading text-[2rem] sm:text-[2.85rem] lg:text-[3.5rem] font-extrabold text-white leading-[0.95] m-0">
                Chọn Lọc Cho Mọi Buổi Tập.
              </h2>
              <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed m-0 max-w-md">
                Chất liệu thoáng khí, phom dáng chuẩn thể hình người Việt — sẵn sàng đồng hành từ phòng tập, đường chạy đến nhịp sống đô thị.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 min-h-[46px] px-7 rounded-[2px] bg-white text-[#0A0A0A] text-[13.5px] font-bold uppercase tracking-[0.08em] hover:bg-[#E5E5E5] transition-colors no-underline"
                >
                  <span>Mua sắm ngay</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/products?sort=price-asc"
                  className="inline-flex items-center gap-2 min-h-[46px] px-7 rounded-[2px] border border-white/75 text-white text-[13.5px] font-bold uppercase tracking-[0.08em] hover:bg-white hover:text-[#0A0A0A] transition-colors no-underline"
                >
                  <span>Xem OUTLET</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          5. SẢN PHẨM NỔI BẬT — Underline Tabs + Tight 4/5-Col Sharp Grid
         ================================================================ */}
      <section className="ss-container py-9 sm:py-12 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3.5 mb-6 sm:mb-7 border-b border-[#E5E5E5]">
          <div>
            <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.2em] text-[#525252] m-0">
              Flagship Selection
            </p>
            <h2 className="ss-athletic-heading text-[2rem] sm:text-[2.6rem] font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
              Sản Phẩm Nổi Bật
            </h2>
          </div>

          {tabOptions.length > 1 && (
            <div
              role="tablist"
              aria-label="Lọc nhanh sản phẩm theo danh mục"
              className="flex items-center gap-4 sm:gap-6 lg:gap-7 overflow-x-auto ss-no-scrollbar -mb-[15px] pr-2"
            >
              {tabOptions.map((tab) => {
                const active = selectedCategoryTab === tab;
                const label =
                  tab === "ALL" ? "Tất cả" : tab === "NEWEST" ? "Hàng mới" : tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategoryTab(tab)}
                    className={`relative pb-3.5 text-[13.5px] font-bold uppercase tracking-[0.06em] whitespace-nowrap bg-transparent border-0 transition-colors cursor-pointer ${
                      active
                        ? "text-[#0A0A0A]"
                        : "text-[#71717A] hover:text-[#0A0A0A]"
                    }`}
                  >
                    {label}
                    {active && (
                      <motion.span
                        layoutId="home-category-underline"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0A0A0A]"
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
              <Button variant="primary" onClick={() => setSelectedCategoryTab("ALL")}>
                Xem tất cả sản phẩm
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {/* Desktop Vertical Lookbook Poster */}
              <Link
                to={
                  selectedCategoryTab === "ALL" || selectedCategoryTab === "NEWEST"
                    ? "/products?sort=newest"
                    : `/products?category=${encodeURIComponent(selectedCategoryTab)}`
                }
                className="hidden xl:flex group relative rounded-none overflow-hidden bg-[#0A0A0A] text-white flex-col justify-end p-5 min-h-[380px] no-underline"
              >
                <ProductImage
                  src={POSTER_IMG}
                  alt="Bộ sưu tập thể thao StyleStore"
                  className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-slow ease-editorial"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/25 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex flex-col gap-1.5">
                  <span className="text-[11.5px] font-mono font-bold uppercase tracking-[0.18em] text-[#F4F2EE]/80">
                    STYLESTORE EDIT
                  </span>
                  <h3 className="ss-athletic-heading text-2xl font-extrabold text-white leading-[0.98] m-0">
                    {selectedCategoryTab === "ALL"
                      ? "Hiệu Suất Đỉnh Cao"
                      : selectedCategoryTab === "NEWEST"
                      ? "Hàng Mới Lên Kệ"
                      : selectedCategoryTab}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-white mt-2">
                    <span>Khám phá ngay</span>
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

            <div className="mt-10 flex justify-center">
              <Link
                to="/products"
                className="group inline-flex items-center gap-2 min-h-[46px] px-9 rounded-[2px] border border-[#0A0A0A] bg-white text-[#0A0A0A] text-[13.5px] font-bold uppercase tracking-[0.08em] hover:bg-[#0A0A0A] hover:text-white transition-colors no-underline"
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
          6. MUA THEO DANH MỤC — 4-Col Tall 4:5 Lookbook (Text Below Image)
         ================================================================ */}
      {categoryCards.length > 0 && (
        <section
          id="categories-section"
          className="bg-[#F5F5F5] border-y border-[#E5E5E5]"
        >
          <div className="ss-container py-9 sm:py-12 lg:py-16">
            <div className="flex items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.2em] text-[#525252] m-0">
                  Lookbook Danh Mục
                </p>
                <h2 className="ss-athletic-heading text-[2rem] sm:text-[2.6rem] font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
                  Mua Theo Danh Mục
                </h2>
              </div>
              <Link
                to="/products"
                className="ss-link-underline text-[13.5px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A] no-underline whitespace-nowrap"
              >
                Tất cả danh mục
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {categoryCards.slice(0, 4).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${encodeURIComponent(cat.name)}`}
                  className="group flex flex-col no-underline text-[#0A0A0A]"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F4F2EE]">
                    {cat.image ? (
                      <ProductImage
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-slow ease-editorial"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#E5E5E5]" />
                    )}
                    {cat.count > 0 && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-[2px] bg-white text-[#0A0A0A] text-[11.5px] font-mono font-bold tabular-nums">
                        {cat.count} SP
                      </span>
                    )}
                  </div>
                  <div className="pt-3 flex flex-col gap-0.5">
                    <h3 className="text-[14px] sm:text-[15px] font-bold uppercase tracking-[0.04em] text-[#0A0A0A] group-hover:text-[#525252] transition-colors m-0">
                      {cat.name}
                    </h3>
                    <p className="text-[13.5px] text-[#525252] line-clamp-1 m-0">
                      {cat.description || "Khám phá bộ sưu tập mới nhất"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          7. BẠN TẬP LUYỆN THẾ NÀO? — Segmented Training Modality Grid
         ================================================================ */}
      <section className="ss-container py-9 sm:py-12 lg:py-16" aria-label="Chọn theo bộ môn">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.2em] text-[#525252] m-0">
              Train Your Way
            </p>
            <h2 className="ss-athletic-heading text-[2rem] sm:text-[2.6rem] font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
              Bạn Tập Luyện Thế Nào?
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Chế độ xem bộ môn"
            className="inline-flex border border-[#0A0A0A] rounded-[2px] overflow-hidden w-fit"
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
                  className={`px-4 min-h-[38px] text-[12.5px] font-bold uppercase tracking-[0.06em] border-0 cursor-pointer transition-colors ${
                    active
                      ? "bg-[#0A0A0A] text-white"
                      : "bg-white text-[#0A0A0A] hover:bg-[#F5F5F5]"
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
              className="group relative aspect-[3/4] overflow-hidden bg-[#0A0A0A] flex flex-col justify-end p-4 sm:p-5 no-underline"
            >
              <ProductImage
                src={item.image}
                alt={item.title}
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-[1.05] transition-transform duration-slow ease-editorial"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/25 to-transparent"
                aria-hidden="true"
              />
              <div className="relative z-10 flex flex-col gap-1">
                <h3 className="ss-athletic-heading text-lg sm:text-[1.4rem] font-extrabold text-white leading-[0.98] m-0">
                  {item.title}
                </h3>
                <p className="text-[13px] sm:text-[13.5px] text-white/85 line-clamp-2 m-0">
                  {item.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ================================================================
          8. THƯƠNG HIỆU CHÍNH HÃNG — Sharp 1px Segmented Brand Tabs
         ================================================================ */}
      {displayBrands.length > 0 && activeProducts.length > 0 && (
        <section
          className="border-t border-[#E5E5E5] bg-white"
          aria-label="Thương hiệu phân phối"
        >
          <div className="ss-container py-9 sm:py-12 lg:py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 mb-7 border-b border-[#E5E5E5]">
              <div>
                <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.2em] text-[#525252] m-0">
                  Đối Tác Chính Hãng
                </p>
                <h2 className="ss-athletic-heading text-[2rem] sm:text-[2.6rem] font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
                  Khám Phá Theo Thương Hiệu
                </h2>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto ss-no-scrollbar pb-0.5">
                {["ALL", ...displayBrands.slice(0, 6)].map((brandName) => {
                  const active = selectedBrandTab === brandName;
                  return (
                    <button
                      key={brandName}
                      type="button"
                      onClick={() => setSelectedBrandTab(brandName)}
                      className={`px-3.5 min-h-[36px] rounded-[2px] text-[12.5px] font-bold uppercase tracking-[0.06em] whitespace-nowrap border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                          : "bg-white text-[#525252] border-[#D4D4D4] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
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
          9. RECENTLY VIEWED (Only when user has viewed products)
         ================================================================ */}
      {recentlyViewedProducts.length > 0 && (
        <section className="ss-container pb-16 border-t border-[#E5E5E5] pt-12">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.18em] text-[#71717A] m-0">
                Tiếp Tục Xem
              </p>
              <h2 className="ss-athletic-heading text-2xl font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
                Sản Phẩm Bạn Vừa Xem
              </h2>
            </div>
            <Link
              to="/products"
              className="ss-link-underline text-[13.5px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A] no-underline"
            >
              Xem thêm
            </Link>
          </div>
          <div className="flex overflow-x-auto snap-x snap-proximity ss-no-scrollbar gap-3 pb-2 md:grid md:grid-cols-4 md:overflow-visible sm:gap-4">
            {recentlyViewedProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
                className="w-[72vw] shrink-0 snap-start md:w-auto"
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
