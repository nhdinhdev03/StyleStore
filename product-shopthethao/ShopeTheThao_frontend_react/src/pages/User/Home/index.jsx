import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Truck,
  RotateCcw,
  ShieldCheck,
  Headphones,
  Ticket,
  Check,
  Copy,
  Pause,
  Play,
} from "lucide-react";
import { useShop, formatVND, getDiscountedPrice } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { toast } from "components/ui/Toast";
import {
  ProductCard,
  ProductGridSkeleton,
  ProductImage,
  ErrorState,
  EmptyState,
  Button,
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

const HERO_SLIDES = [
  {
    id: "athletic-2026",
    eyebrow: "BỘ SƯU TẬP HIỆU SUẤT 2026",
    headline: "Chuyển động chuẩn xác.",
    accentLine: "Phong cách bền bỉ.",
    subtitle:
      "Trang bị chạy bộ, tập luyện và thời trang thể thao tối giản — chất liệu thoáng khí, form chuẩn, sẵn sàng giao nhanh toàn quốc.",
    primaryCta: { label: "Mua sắm bộ sưu tập", to: "/products" },
    secondaryCta: { label: "Hàng mới về", to: "/products?sort=newest" },
    image:
      "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fm=webp&fit=crop&w=1400&q=80",
    imageAlt: "Vận động viên trong bộ sưu tập thể thao StyleStore 2026",
  },
  {
    id: "urban-running",
    eyebrow: "URBAN RUNNING · STUDIO DROP",
    headline: "Tối ưu từng bước chạy.",
    accentLine: "Nhẹ nhàng & bứt tốc.",
    subtitle:
      "Tuyển chọn giày chạy bộ đệm khí, áo Dri-FIT thấm hút tức thì và phụ kiện đồng hành từ phòng tập ra đường phố.",
    primaryCta: { label: "Khám phá ngay", to: "/products?sort=newest" },
    secondaryCta: { label: "Xem ưu đãi", to: "/products?sort=price-asc" },
    image:
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=1400&q=80",
    imageAlt: "Chạy bộ đường phố cùng trang bị hiệu suất StyleStore",
  },
  {
    id: "training-essentials",
    eyebrow: "TRAINING ESSENTIALS",
    headline: "Tinh gọn trong thiết kế.",
    accentLine: "Mạnh mẽ khi vận động.",
    subtitle:
      "Phom dáng hiện đại chuẩn thể hình người Việt — dễ phối đồ hàng ngày, bền màu sau hàng trăm buổi tập.",
    primaryCta: { label: "Xem toàn bộ sản phẩm", to: "/products" },
    secondaryCta: { label: "Về StyleStore", to: "/about" },
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fm=webp&fit=crop&w=1400&q=80",
    imageAlt: "Không gian tập luyện chuyên nghiệp StyleStore Athletic",
  },
];

const POSTER_IMG =
  "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fm=webp&fit=crop&w=700&q=75";
const EDITORIAL_SPLIT_IMG =
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fm=webp&fit=crop&w=1000&q=80";

const TRUST_PILLARS = [
  {
    Icon: Truck,
    title: "Miễn phí vận chuyển",
    desc: "Đơn hàng từ 500.000₫ toàn quốc",
  },
  {
    Icon: RotateCcw,
    title: "Đổi size tận nhà 30 ngày",
    desc: "Linh hoạt đổi mẫu nếu chưa vừa",
  },
  {
    Icon: ShieldCheck,
    title: "Cam kết chính hãng 100%",
    desc: "Thanh toán COD & QR an toàn",
  },
  {
    Icon: Headphones,
    title: "Hotline 1900 6868",
    desc: "Hỗ trợ tư vấn 08:00 – 21:00",
  },
];

const HomeIndex = () => {
  const {
    products,
    categories,
    brands,
    availableCoupons,
    catalogLoading,
    catalogError,
    refreshCatalog,
    recentlyViewedProducts,
  } = useShop();

  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState("ALL");
  const [selectedBrandTab, setSelectedBrandTab] = useState("ALL");
  const [copiedCode, setCopiedCode] = useState(null);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Auto-advance hero slider (respecting pause & prefers-reduced-motion)
  useEffect(() => {
    if (sliderPaused) return undefined;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return undefined;
    }
    const id = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(id);
  }, [sliderPaused]);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== false),
    [products]
  );

  const heroSpotlightProduct = useMemo(() => {
    const inStock = activeProducts.filter((p) => p.inStock);
    if (inStock.length === 0) return activeProducts[0] || null;
    return inStock[activeSlide % inStock.length];
  }, [activeProducts, activeSlide]);

  const couponList = useMemo(() => {
    if (!availableCoupons || typeof availableCoupons !== "object") return [];
    return Object.values(availableCoupons).slice(0, 4);
  }, [availableCoupons]);

  const categoryCards = useMemo(() => {
    const counts = activeProducts.reduce((acc, p) => {
      const key = p.category || "Khác";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    if (categories.length > 0) {
      return categories.slice(0, 6).map((cat) => {
        const sample = activeProducts.find((p) => p.category === cat.name);
        return {
          id: cat.id,
          name: cat.name,
          description: cat.description,
          count: counts[cat.name] || 0,
          image: sample?.thumbnail || null,
        };
      });
    }

    return Object.entries(counts)
      .slice(0, 6)
      .map(([name, count], idx) => ({
        id: idx + 1,
        name,
        description: "",
        count,
        image: activeProducts.find((p) => p.category === name)?.thumbnail || null,
      }));
  }, [categories, activeProducts]);

  const tabOptions = useMemo(() => {
    const names = Array.from(new Set(activeProducts.map((p) => p.category))).slice(0, 4);
    return ["ALL", "NEWEST", ...names];
  }, [activeProducts]);

  const showcaseProducts = useMemo(() => {
    if (selectedCategoryTab === "ALL") return activeProducts.slice(0, 8);
    if (selectedCategoryTab === "NEWEST") {
      return [...activeProducts]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 8);
    }
    return activeProducts
      .filter((p) => p.category === selectedCategoryTab)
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

  const handleCopyCoupon = async (code) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(code);
      }
    } catch {
      // Ignore clipboard permission restrictions
    }
    setCopiedCode(code);
    toast.success(`Đã sao chép mã ${code}`, "Dán mã tại Giỏ hàng hoặc Thanh toán để nhận ưu đãi.");
    setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2500);
  };

  const slide = HERO_SLIDES[activeSlide];

  return (
    <div className="bg-canvas text-ink">
      {/* ================================================================
          1. FULL-BLEED FLAGSHIP HERO CAROUSEL (ICONDENIM Editorial Pattern)
         ================================================================ */}
      <section
        className="relative bg-surface-dark text-white overflow-hidden"
        aria-roledescription="carousel"
        aria-label="Bộ sưu tập nổi bật StyleStore"
        onMouseEnter={() => setSliderPaused(true)}
        onMouseLeave={() => setSliderPaused(false)}
      >
        <div className="relative min-h-[500px] sm:min-h-[560px] lg:min-h-[620px] flex items-center">
          {/* Background Editorial Imagery */}
          <div className="absolute inset-0">
            <ProductImage
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover object-center transition-opacity duration-slow"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#0b1324]/92 via-[#0b1324]/65 to-[#0b1324]/25"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0b1324]/75 via-transparent to-transparent"
              aria-hidden="true"
            />
          </div>

          {/* Foreground Content */}
          <div className="ss-container relative z-10 py-14 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 flex flex-col gap-5">
                <span className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-xs bg-white/10 backdrop-blur-sm border border-white/20 text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-white/95">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--ss-accent-bright)]" />
                  {slide.eyebrow}
                </span>

                <h1
                  className="font-display font-extrabold text-white tracking-[-0.035em] leading-[1.06] m-0"
                  style={{ fontSize: "var(--ss-text-hero)" }}
                >
                  {slide.headline}
                  <span className="block text-white/85 mt-1">{slide.accentLine}</span>
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-white/80 leading-relaxed max-w-xl m-0">
                  {slide.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to={slide.primaryCta.to}
                    className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-7 rounded-sm bg-white text-brand text-sm font-bold hover:bg-accent hover:text-white transition-colors duration-fast"
                  >
                    <span>{slide.primaryCta.label}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to={slide.secondaryCta.to}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-sm bg-white/10 backdrop-blur-sm text-white text-sm font-semibold border border-white/30 hover:bg-white/20 transition-colors duration-fast"
                  >
                    <span>{slide.secondaryCta.label}</span>
                  </Link>
                </div>
              </div>

              {/* Right Floating Live Product Spotlight */}
              {heroSpotlightProduct && (
                <div className="lg:col-span-5 lg:flex lg:justify-end">
                  <Link
                    to={ROUTES.SHOP.DETAILS(heroSpotlightProduct.id)}
                    className="group w-full max-w-sm bg-surface/95 backdrop-blur-md text-ink border border-white/20 rounded-md p-3.5 sm:p-4 flex items-center gap-3.5 shadow-ss-lg hover:border-white transition-all"
                  >
                    <div className="w-16 h-20 rounded-xs overflow-hidden bg-surface-subtle shrink-0">
                      <ProductImage
                        src={heroSpotlightProduct.thumbnail}
                        alt={heroSpotlightProduct.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-slow"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-accent m-0">
                        Đang sẵn kho · {heroSpotlightProduct.brand || "StyleStore"}
                      </p>
                      <p className="text-sm font-display font-bold text-ink line-clamp-1 mt-0.5 group-hover:text-accent transition-colors m-0">
                        {heroSpotlightProduct.name}
                      </p>
                      <p className="text-sm font-mono font-bold text-ink mt-1 ss-price m-0">
                        {heroSpotlightProduct.hasPriceRange
                          ? `Từ ${formatVND(getDiscountedPrice(heroSpotlightProduct))}`
                          : formatVND(getDiscountedPrice(heroSpotlightProduct))}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-brand text-white inline-flex items-center justify-center shrink-0 group-hover:bg-accent transition-colors">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Slider Prev / Next Controls */}
          <button
            type="button"
            onClick={() =>
              setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
            }
            aria-label="Banner trước"
            className="hidden sm:inline-flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-black/30 hover:bg-black/55 text-white border border-white/20 backdrop-blur-sm items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
            aria-label="Banner tiếp theo"
            className="hidden sm:inline-flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-black/30 hover:bg-black/55 text-white border border-white/20 backdrop-blur-sm items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Bottom-Center Pagination Pills + Pause Toggle (WCAG 2.2 AA auto-rotation control) */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/35 backdrop-blur-sm border border-white/15">
            {HERO_SLIDES.map((s, idx) => {
              const active = idx === activeSlide;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Chuyển đến banner ${idx + 1}`}
                  aria-current={active ? "true" : undefined}
                  className={`h-2 rounded-full border-0 transition-all cursor-pointer ${
                    active ? "w-7 bg-white" : "w-2 bg-white/45 hover:bg-white/75"
                  }`}
                />
              );
            })}
            <span className="w-px h-3 bg-white/20 mx-0.5" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setSliderPaused((p) => !p)}
              aria-label={sliderPaused ? "Tiếp tục chạy banner" : "Tạm dừng banner"}
              className="w-6 h-6 inline-flex items-center justify-center rounded-full text-white/85 hover:text-white bg-transparent border-0 cursor-pointer"
            >
              {sliderPaused ? (
                <Play className="w-3 h-3" aria-hidden="true" />
              ) : (
                <Pause className="w-3 h-3" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================
          2. 4-COLUMN TRUST & SERVICE BAR (Immediate Post-Hero — ICONDENIM Pattern)
         ================================================================ */}
      <section className="bg-surface border-b border-line" aria-label="Cam kết dịch vụ">
        <div className="ss-container py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {TRUST_PILLARS.map(({ Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-surface-subtle border border-line flex items-center justify-center text-brand shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-display font-bold text-ink leading-snug m-0">
                    {title}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-ink-secondary mt-0.5 leading-snug m-0">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          3. NOTCHED PROMO VOUCHER TICKETS (Real Coupons from Backend/Context)
         ================================================================ */}
      {couponList.length > 0 && (
        <section className="bg-[var(--bg-editorial)] border-b border-line-subtle" aria-label="Mã ưu đãi hiện có">
          <div className="ss-container py-8">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-accent" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-display font-extrabold uppercase tracking-[0.06em] text-ink m-0">
                  Ưu đãi dành riêng cho bạn
                </h2>
              </div>
              <Link
                to={ROUTES.USER.CART}
                className="text-xs font-semibold text-ink-secondary hover:text-accent transition-colors"
              >
                Dùng tại giỏ hàng →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {couponList.map((coupon) => {
                const isCopied = copiedCode === coupon.code;
                return (
                  <div
                    key={coupon.code}
                    className="ss-voucher-ticket rounded-sm p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-xs bg-brand text-white text-[11px] font-mono font-bold tracking-wider">
                          {coupon.code}
                        </span>
                        <span className="text-xs font-mono font-extrabold text-accent">
                          -{coupon.percent}%
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-ink mt-1.5 truncate m-0">
                        {coupon.label}
                      </p>
                      <p className="text-[11px] text-ink-muted mt-0.5 m-0">
                        Đơn tối thiểu {formatVND(coupon.minOrder || 0)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(coupon.code)}
                      className={`shrink-0 inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                        isCopied
                          ? "bg-[var(--ss-success)] border-[var(--ss-success)] text-white"
                          : "bg-brand border-brand text-white hover:bg-accent hover:border-accent"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          4. ASYMMETRIC POSTER + TABBED PRODUCT SHOWCASE (ICONDENIM Core Block)
         ================================================================ */}
      <section className="ss-container py-12 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 mb-8 border-b border-line">
          <div>
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-accent m-0">
              Flagship Drop
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1 tracking-tight m-0">
              Sản Phẩm Nổi Bật
            </h2>
          </div>

          {/* Right-Aligned Underline Tabs (ICONDENIM signature style) */}
          {tabOptions.length > 1 && (
            <div
              role="tablist"
              aria-label="Lọc nhanh sản phẩm theo danh mục"
              className="flex items-center gap-5 sm:gap-7 overflow-x-auto ss-no-scrollbar -mb-[17px]"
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
                    className={`relative pb-3.5 text-xs sm:text-sm font-bold uppercase tracking-[0.04em] whitespace-nowrap bg-transparent border-0 border-b-2 transition-colors cursor-pointer ${
                      active
                        ? "border-brand text-ink"
                        : "border-transparent text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {catalogLoading ? (
          <ProductGridSkeleton count={8} />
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
            {/* Asymmetric Poster Card + Responsive 4/5-Col Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {/* Left Lifestyle Collection Poster Card (Desktop) */}
              <Link
                to={
                  selectedCategoryTab === "ALL" || selectedCategoryTab === "NEWEST"
                    ? "/products?sort=newest"
                    : `/products?category=${encodeURIComponent(selectedCategoryTab)}`
                }
                className="hidden xl:flex group relative rounded-sm overflow-hidden bg-surface-dark text-white flex-col justify-end p-6 min-h-[380px]"
              >
                <ProductImage
                  src={POSTER_IMG}
                  alt="Bộ sưu tập thể thao StyleStore"
                  className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-slow ease-editorial"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0b1324]/90 via-[#0b1324]/30 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex flex-col gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-[var(--ss-accent-bright)]">
                    STYLESTORE STUDIO
                  </span>
                  <h3 className="text-xl font-display font-extrabold text-white leading-tight m-0">
                    {selectedCategoryTab === "ALL"
                      ? "Hiệu Suất Đỉnh Cao"
                      : selectedCategoryTab === "NEWEST"
                      ? "Hàng Mới Lên Kệ"
                      : selectedCategoryTab}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90 group-hover:text-white mt-2">
                    <span>Khám phá ngay</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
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
                className="inline-flex items-center gap-2 min-h-[46px] px-8 rounded-sm border border-brand bg-surface text-brand text-xs sm:text-sm font-bold uppercase tracking-[0.06em] hover:bg-brand hover:text-white transition-colors"
              >
                <span>Xem tất cả {activeProducts.length} sản phẩm</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* ================================================================
          5. 3-COLUMN EDITORIAL LOOKBOOK COLLECTIONS (Category Cards)
         ================================================================ */}
      {categoryCards.length > 0 && (
        <section
          id="categories-section"
          className="bg-[var(--bg-editorial)] border-y border-line-subtle"
        >
          <div className="ss-container py-12 lg:py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-accent m-0">
                  Lookbook Danh Mục
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1 tracking-tight m-0">
                  Trang Bị Theo Nhu Cầu Vận Động
                </h2>
              </div>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold uppercase tracking-[0.05em] text-ink hover:text-accent transition-colors w-fit"
              >
                <span>Tất cả danh mục</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categoryCards.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${encodeURIComponent(cat.name)}`}
                  className="group relative aspect-[4/3] sm:aspect-[5/4] rounded-md overflow-hidden bg-surface-dark border border-line flex flex-col justify-between p-6"
                >
                  {cat.image && (
                    <ProductImage
                      src={cat.image}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-slow ease-editorial"
                    />
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#0b1324]/90 via-[#0b1324]/35 to-[#0b1324]/15"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-xs bg-white/15 backdrop-blur-sm border border-white/20 text-[11px] font-mono font-semibold text-white tabular-nums">
                      {cat.count > 0 ? `${cat.count} sản phẩm` : "Khám phá"}
                    </span>
                    <span className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-white inline-flex items-center justify-center group-hover:bg-white group-hover:text-brand transition-colors">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="relative z-10">
                    <h3 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-tight m-0">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-xs text-white/75 mt-1 line-clamp-2 m-0">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          6. INTERACTIVE BRAND SHOWCASE (Live Brand Filter Tabs)
         ================================================================ */}
      {displayBrands.length > 0 && activeProducts.length > 0 && (
        <section className="ss-container py-12 lg:py-16" aria-label="Thương hiệu phân phối">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 mb-8 border-b border-line">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-accent m-0">
                Đối Tác Chính Hãng
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1 tracking-tight m-0">
                Khám Phá Theo Thương Hiệu
              </h2>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto ss-no-scrollbar pb-1">
              {["ALL", ...displayBrands.slice(0, 6)].map((brandName) => {
                const active = selectedBrandTab === brandName;
                return (
                  <button
                    key={brandName}
                    type="button"
                    onClick={() => setSelectedBrandTab(brandName)}
                    className={`px-4 min-h-[38px] rounded-full text-xs font-bold uppercase tracking-[0.04em] whitespace-nowrap border transition-colors cursor-pointer ${
                      active
                        ? "bg-brand text-white border-brand"
                        : "bg-surface text-ink-secondary border-line hover:border-brand hover:text-ink"
                    }`}
                  >
                    {brandName === "ALL" ? "Tất cả" : brandName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {brandShowcaseProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* ================================================================
          7. EDITORIAL BRAND STORY SPLIT (Athletic Navy Contrast)
         ================================================================ */}
      <section className="ss-container pb-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-md overflow-hidden bg-surface-dark text-ink-inverse border border-white/10">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center gap-5">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[var(--ss-accent-bright)] m-0">
              StyleStore Performance Lab
            </p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold text-white leading-[1.12] tracking-tight m-0">
              Chọn lọc chất liệu cho từng buổi tập & nhịp sống đô thị.
            </h2>
            <p className="text-sm sm:text-base text-[var(--ss-text-inverse-muted)] leading-relaxed m-0">
              Mỗi thiết kế tại StyleStore đều được kiểm định thực tế về độ thoáng khí, độ co giãn và phom dáng bền bỉ — giúp bạn tự tin từ phòng gym, đường chạy đến phong cách thường ngày.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-sm bg-white text-brand text-sm font-bold hover:bg-surface-subtle transition-colors"
              >
                <span>Khám phá cửa hàng</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-sm border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                <span>Câu chuyện thương hiệu</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[280px] lg:min-h-[420px] relative">
            <ProductImage
              src={EDITORIAL_SPLIT_IMG}
              alt="Tập luyện hiệu suất cao cùng trang bị StyleStore"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ================================================================
          8. RECENTLY VIEWED (Only when user has viewed products)
         ================================================================ */}
      {recentlyViewedProducts.length > 0 && (
        <section className="ss-container pb-16 border-t border-line-subtle pt-12">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-ink-muted m-0">
                Tiếp tục xem
              </p>
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-ink mt-1 m-0">
                Sản phẩm bạn vừa xem
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-bold uppercase tracking-[0.05em] text-ink-secondary hover:text-accent transition-colors"
            >
              Xem thêm →
            </Link>
          </div>
          <div className="flex overflow-x-auto snap-x snap-proximity ss-no-scrollbar gap-4 pb-2 md:grid md:grid-cols-4 md:overflow-visible sm:gap-6">
            {recentlyViewedProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
                className="w-[70vw] xs:w-[220px] shrink-0 snap-start md:w-auto"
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
