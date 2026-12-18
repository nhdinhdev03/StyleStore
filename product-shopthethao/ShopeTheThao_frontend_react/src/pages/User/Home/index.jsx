import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Truck,
  RotateCcw,
  ShieldCheck,
  Headphones,
  Sparkles,
} from "lucide-react";
import { useShop, formatVND, getDiscountedPrice } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import {
  ProductCard,
  ProductGridSkeleton,
  ProductImage,
  ErrorState,
  EmptyState,
  Button,
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

const HERO_EDITORIAL_IMG =
  "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fm=webp&fit=crop&w=960&q=75";
const HERO_EDITORIAL_SRCSET = [
  "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fm=webp&fit=crop&w=480&q=70 480w",
  "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fm=webp&fit=crop&w=768&q=75 768w",
  "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fm=webp&fit=crop&w=960&q=75 960w",
  "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fm=webp&fit=crop&w=1200&q=80 1200w",
].join(", ");
const EDITORIAL_SPLIT_IMG =
  "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fm=webp&fit=crop&w=900&q=75";

const TRUST_PILLARS = [
  {
    Icon: Truck,
    title: "Miễn phí vận chuyển",
    desc: "Cho mọi đơn hàng từ 500.000₫ trên toàn quốc",
  },
  {
    Icon: RotateCcw,
    title: "Đổi trả linh hoạt 30 ngày",
    desc: "Hỗ trợ đổi size nhanh chóng nếu chưa vừa vặn",
  },
  {
    Icon: ShieldCheck,
    title: "Chính hãng 100%",
    desc: "Kiểm định nguồn gốc minh bạch từng sản phẩm",
  },
  {
    Icon: Headphones,
    title: "Tư vấn chọn size 1–1",
    desc: "Đội ngũ am hiểu thể thao hỗ trợ 08:00 – 21:00",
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

  const [selectedCategoryTab, setSelectedCategoryTab] = useState("ALL");
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== false),
    [products]
  );

  const heroSpotlightProduct = useMemo(
    () => activeProducts.find((p) => p.inStock) || activeProducts[0] || null,
    [activeProducts]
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
    const names = Array.from(new Set(activeProducts.map((p) => p.category))).slice(0, 5);
    return ["ALL", ...names];
  }, [activeProducts]);

  const showcaseProducts = useMemo(() => {
    if (selectedCategoryTab === "ALL") return activeProducts.slice(0, 8);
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

  return (
    <div className="bg-canvas text-ink">
      {/* ================================================================
          1. EDITORIAL ASYMMETRIC SPLIT HERO
         ================================================================ */}
      <section className="relative border-b border-line bg-surface overflow-hidden">
        <div className="ss-container py-10 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Column — immediate first-frame paint for optimal LCP */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-xs bg-surface-subtle border border-line text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Bộ sưu tập hiệu suất 2026</span>
              </div>

              <h1
                className="font-display font-extrabold text-ink tracking-[-0.035em] leading-[1.06]"
                style={{ fontSize: "var(--ss-text-hero)" }}
              >
                Chuyển động chuẩn xác.
                <span className="block text-accent mt-1">
                  Phong cách bền bỉ.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl">
                Trang bị thể thao tối giản được tuyển chọn cho chạy bộ, tập luyện cường độ cao và nhịp sống đô thị hiện đại — chất liệu thoáng khí, form chuẩn, sẵn sàng giao nhanh toàn quốc.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-7 rounded-sm bg-brand text-ink-inverse text-sm font-semibold hover:bg-accent transition-colors duration-fast"
                >
                  <span>Khám phá bộ sưu tập</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#categories-section"
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-sm bg-surface text-ink text-sm font-semibold border border-line-strong hover:border-brand hover:bg-surface-subtle transition-colors duration-fast"
                >
                  <span>Xem theo danh mục</span>
                </a>
              </div>

              {/* Minimal Real Catalog Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-6 mt-2 border-t border-line-subtle max-w-md">
                <div>
                  <div className="text-xl sm:text-2xl font-mono font-bold text-ink tabular-nums">
                    {activeProducts.length > 0 ? `${activeProducts.length}+` : "—"}
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">Sản phẩm sẵn kho</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-mono font-bold text-ink tabular-nums">
                    {categories.length > 0 ? categories.length : "—"}
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">Danh mục chuyên biệt</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-mono font-bold text-ink tabular-nums">
                    30 ngày
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">Đổi size linh hoạt</div>
                </div>
              </div>
            </div>

            {/* Right Asymmetric Visual Stage — immediate paint for hero LCP image */}
            <div className="lg:col-span-6 relative">
              <div className="relative aspect-[4/4.6] sm:aspect-[16/13] lg:aspect-[4/4.5] rounded-md overflow-hidden bg-surface-dark border border-line">
                <ProductImage
                  src={HERO_EDITORIAL_IMG}
                  srcSet={HERO_EDITORIAL_SRCSET}
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  width={960}
                  height={1080}
                  alt="Vận động viên với trang phục thể thao StyleStore"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-brand/70 via-brand/15 to-transparent"
                  aria-hidden="true"
                />

                {/* Real Featured Product Spotlight Overlay */}
                {heroSpotlightProduct && (
                  <Link
                    to={ROUTES.SHOP.DETAILS(heroSpotlightProduct.id)}
                    className="group absolute bottom-4 left-4 right-4 sm:left-6 sm:right-6 bg-surface/95 backdrop-blur-md border border-line rounded-md p-3.5 sm:p-4 flex items-center gap-3.5 shadow-ss-md hover:border-brand transition-colors"
                  >
                    <ProductImage
                      src={heroSpotlightProduct.thumbnail}
                      alt={heroSpotlightProduct.name}
                      className="w-14 h-16 sm:w-16 sm:h-16 rounded-xs object-cover bg-surface-subtle shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-accent font-semibold">
                        Tiêu điểm hiện có
                      </p>
                      <p className="text-sm font-display font-bold text-ink truncate mt-0.5 group-hover:text-accent transition-colors">
                        {heroSpotlightProduct.name}
                      </p>
                      <p className="text-xs font-mono font-bold text-ink-secondary mt-0.5 ss-price">
                        {heroSpotlightProduct.hasPriceRange
                          ? `Từ ${formatVND(getDiscountedPrice(heroSpotlightProduct))}`
                          : formatVND(getDiscountedPrice(heroSpotlightProduct))}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-brand text-ink-inverse inline-flex items-center justify-center shrink-0 group-hover:bg-accent transition-colors">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          2. TRUST & SERVICE PILLARS
         ================================================================ */}
      <section className="border-b border-line bg-canvas" aria-label="Cam kết dịch vụ">
        <div className="ss-container py-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TRUST_PILLARS.map(({ Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-sm bg-surface border border-line flex items-center justify-center text-brand shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-display font-bold text-ink">{title}</h2>
                  <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          3. ASYMMETRIC EDITORIAL CATEGORIES BENTO
         ================================================================ */}
      {categoryCards.length > 0 && (
        <section id="categories-section" className="bg-surface-subtle/60 border-b border-line-subtle">
          <div className="ss-container py-14 lg:py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="ss-micro text-accent">
                  Danh mục tuyển chọn
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1.5">
                  Trang bị cho mọi nhịp tập luyện
                </h2>
              </div>
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent transition-colors w-fit"
              >
                <span>Tất cả danh mục</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
              {categoryCards.map((cat, index) => {
                const spanClass =
                  index === 0
                    ? "lg:col-span-6 lg:row-span-2"
                    : index === 1 || index === 2
                    ? "lg:col-span-3"
                    : "lg:col-span-4";
                const heightClass =
                  index === 0 ? "min-h-[260px] lg:min-h-[360px]" : "min-h-[180px]";

                return (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    className={`group relative rounded-md overflow-hidden border border-line bg-surface p-6 flex flex-col justify-between hover:border-brand hover:shadow-ss-sm transition-[border-color,box-shadow] duration-base ${spanClass} ${heightClass}`}
                  >
                    {cat.image && (
                      <div
                        className="pointer-events-none absolute right-0 bottom-0 w-28 h-28 sm:w-36 sm:h-36 opacity-[0.14] group-hover:opacity-[0.22] transition-opacity duration-slow overflow-hidden rounded-tl-xl"
                        aria-hidden="true"
                      >
                        <ProductImage
                          src={cat.image}
                          alt=""
                          width={160}
                          height={160}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3 relative z-10">
                      <span className="px-2.5 py-1 rounded-xs bg-surface-subtle border border-line-subtle text-[11px] font-mono font-semibold text-ink-secondary tabular-nums">
                        {cat.count > 0 ? `${cat.count} sản phẩm` : "Khám phá"}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-surface border border-line text-ink inline-flex items-center justify-center group-hover:bg-brand group-hover:text-ink-inverse group-hover:border-brand transition-colors">
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="relative z-10 mt-6 pr-12">
                      <h3
                        className={`font-display font-bold text-ink group-hover:text-accent transition-colors ${
                          index === 0 ? "text-2xl sm:text-3xl" : "text-lg"
                        }`}
                      >
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="text-xs sm:text-sm text-ink-secondary mt-1.5 line-clamp-2 max-w-md">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          4. CURATED PRODUCT SHOWCASE WITH LIVE CATEGORY TABS
         ================================================================ */}
      <section className="ss-container py-10 lg:py-16 border-t border-line-subtle">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-accent font-semibold">
              Sản phẩm nổi bật
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1">
              Lựa chọn hàng đầu tại StyleStore
            </h2>
          </div>

          {tabOptions.length > 1 && (
            <div
              role="tablist"
              aria-label="Lọc nhanh sản phẩm theo danh mục"
              className="flex items-center gap-1.5 overflow-x-auto ss-no-scrollbar pb-1"
            >
              {tabOptions.map((tab) => {
                const active = selectedCategoryTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategoryTab(tab)}
                    className={`px-3.5 min-h-[38px] rounded-xs text-xs font-semibold whitespace-nowrap border transition-colors ${
                      active
                        ? "bg-brand text-ink-inverse border-brand"
                        : "bg-surface text-ink-secondary border-line hover:border-brand hover:text-ink"
                    }`}
                  >
                    {tab === "ALL" ? "Tất cả" : tab}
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
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {showcaseProducts.map((product, idx) => (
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
                className="inline-flex items-center gap-2 min-h-[48px] px-7 rounded-sm border border-brand bg-transparent text-brand text-sm font-semibold hover:bg-brand hover:text-ink-inverse transition-colors"
              >
                <span>Xem toàn bộ {activeProducts.length} sản phẩm</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* ================================================================
          5. EDITORIAL CONTRAST SPLIT — PERFORMANCE PHILOSOPHY
         ================================================================ */}
      <section className="ss-container py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-lg overflow-hidden bg-surface-dark text-ink-inverse border border-white/10">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center gap-6">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--ss-accent-bright)]">
              Performance Manifesto
            </p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold text-white leading-[1.12]">
              Thiết kế tập trung vào từng bước chạy & buổi tập thực tế.
            </h2>
            <p className="text-sm sm:text-base text-[var(--ss-text-inverse-muted)] leading-relaxed">
              Mỗi sản phẩm tại StyleStore đều được chọn lọc dựa trên độ thoáng khí, khả năng nâng đỡ cổ chân và độ bền chất liệu qua hàng trăm giờ vận động — không chi tiết thừa, không phô trương.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-sm bg-white text-brand text-sm font-semibold hover:bg-surface-subtle transition-colors"
              >
                <span>Mua sắm ngay</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-sm border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                <span>Tìm hiểu về StyleStore</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[280px] lg:min-h-[420px] relative">
            <ProductImage
              src={EDITORIAL_SPLIT_IMG}
              alt="Chạy bộ đường dài cùng trang bị StyleStore"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ================================================================
          6. PARTNER BRANDS (ONLY WHEN DATA EXISTS)
         ================================================================ */}
      {displayBrands.length > 0 && (
        <section className="border-y border-line bg-surface" aria-label="Thương hiệu phân phối">
          <div className="ss-container py-10">
            <p className="text-center text-[11px] font-mono uppercase tracking-[0.16em] text-ink-muted mb-6">
              Thương hiệu có mặt tại StyleStore
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {displayBrands.map((brandName) => (
                <Link
                  key={brandName}
                  to={`/products?brand=${encodeURIComponent(brandName)}`}
                  className="px-5 py-2.5 rounded-xs border border-line bg-canvas text-sm font-display font-bold tracking-tight text-ink-secondary hover:text-ink hover:border-brand transition-colors"
                >
                  {brandName}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          7. RECENTLY VIEWED (ONLY WHEN USER HAS VIEWED PRODUCTS)
         ================================================================ */}
      {recentlyViewedProducts.length > 0 && (
        <section className="ss-container py-14 lg:py-16">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted font-semibold">
                Tiếp tục khám phá
              </p>
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-ink mt-1">
                Sản phẩm bạn vừa xem
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-semibold text-ink-secondary hover:text-ink transition-colors"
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
                className="w-[72vw] xs:w-[220px] shrink-0 snap-start md:w-auto"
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
