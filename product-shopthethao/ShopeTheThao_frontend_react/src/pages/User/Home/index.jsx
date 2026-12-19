import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Truck,
  RotateCcw,
  ShieldCheck,
  Headphones,
} from "lucide-react";
import { useShop } from "context/ShopContext";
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
    catalogLoading,
    catalogError,
    refreshCatalog,
    recentlyViewedProducts,
  } = useShop();

  const [heroSlides, setHeroSlides] = useState(DEFAULT_HERO_SLIDES);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState("ALL");
  const [selectedBrandTab, setSelectedBrandTab] = useState("ALL");
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Fetch dynamic active Hero Slides managed from Admin Portal (falls back cleanly if empty/unreachable)
  useEffect(() => {
    const controller = new AbortController();
    heroSlidesApi
      .getActive({ signal: controller.signal })
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setHeroSlides(list);
        }
      })
      .catch(() => {
        // Keep DEFAULT_HERO_SLIDES seamlessly on abort or temporary network issue
      });
    return () => controller.abort();
  }, []);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== false),
    [products]
  );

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

  return (
    <div className="bg-canvas text-ink">
      {/* ================================================================
          1. FULL-BLEED DB-DRIVEN FLAGSHIP HERO SLIDESHOW (Managed in Admin)
         ================================================================ */}
      <HeroSlideshow slides={heroSlides} products={activeProducts} />

      {/* ================================================================
          2. 4-COLUMN TRUST & SERVICE BAR (Elevated Architectural Bento Strip)
         ================================================================ */}
      <section className="ss-container pt-8 sm:pt-10 lg:pt-12 pb-2" aria-label="Cam kết dịch vụ">
        <div className="bg-white border border-[#0B1324]/[0.08] rounded-2xl px-5 py-6 sm:px-7 sm:py-7 shadow-[0_10px_30px_-16px_rgba(11,19,36,0.12)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            {TRUST_PILLARS.map(({ Icon, title, desc }) => (
              <div key={title} className="group flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#F4F6FA] border border-[#E2E8F0] flex items-center justify-center text-[#0B1324] group-hover:bg-[#0B1324] group-hover:text-white group-hover:border-[#0B1324] transition-all duration-fast shrink-0">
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
          3. ASYMMETRIC POSTER + TABBED PRODUCT SHOWCASE (ICONDENIM Core Block)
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
                    className={`relative pb-3.5 text-xs sm:text-sm font-bold uppercase tracking-[0.04em] whitespace-nowrap bg-transparent border-0 transition-colors cursor-pointer ${
                      active ? "text-ink" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                    {active && (
                      <motion.span
                        layoutId="home-category-underline"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#0B1324]"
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
                className="hidden xl:flex group relative rounded-2xl overflow-hidden bg-[#060B15] text-white flex-col justify-end p-6 min-h-[380px] shadow-[0_14px_34px_-16px_rgba(11,19,36,0.35)]"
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
                className="group inline-flex items-center gap-2 min-h-[48px] px-8 rounded-[12px] border border-[#0B1324] bg-white text-[#0B1324] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] shadow-[0_4px_14px_-6px_rgba(11,19,36,0.16)] hover:bg-[#0B1324] hover:text-white transition-all"
              >
                <span>Xem tất cả {activeProducts.length} sản phẩm</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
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
                  className="group relative aspect-[4/3] sm:aspect-[5/4] rounded-2xl overflow-hidden bg-[#060B15] border border-[#0B1324]/[0.08] shadow-[0_10px_28px_-14px_rgba(11,19,36,0.22)] hover:shadow-[0_20px_44px_-16px_rgba(11,19,36,0.34)] transition-all duration-base flex flex-col justify-between p-6"
                >
                  {cat.image && (
                    <ProductImage
                      src={cat.image}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-[1.07] transition-transform duration-slow ease-editorial"
                    />
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#060B15]/[0.92] via-[#060B15]/35 to-[#060B15]/15"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-[#070D19]/60 backdrop-blur-md border border-white/20 text-[11px] font-mono font-semibold text-white tabular-nums">
                      {cat.count > 0 ? `${cat.count} sản phẩm` : "Khám phá"}
                    </span>
                    <span className="w-10 h-10 rounded-full bg-[#070D19]/60 backdrop-blur-md border border-white/20 text-white inline-flex items-center justify-center group-hover:bg-white group-hover:text-[#0B1324] transition-all">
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
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#070D19] text-ink-inverse border border-white/10 shadow-[0_24px_60px_-24px_rgba(7,13,25,0.45)]">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center gap-5 relative">
            <div
              className="absolute top-0 left-0 bottom-0 w-[3px] bg-gradient-to-b from-[#E12D39] via-[#E12D39]/50 to-transparent"
              aria-hidden="true"
            />
            <p className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#FB7185] m-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E12D39]" aria-hidden="true" />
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
                className="group inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[12px] bg-white text-[#0B1324] text-sm font-bold hover:bg-[#E12D39] hover:text-white transition-all"
              >
                <span>Khám phá cửa hàng</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[12px] border border-white/20 bg-white/[0.05] text-white text-sm font-semibold hover:bg-white/15 transition-all"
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
