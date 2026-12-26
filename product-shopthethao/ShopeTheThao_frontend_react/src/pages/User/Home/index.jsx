import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { isProductAvailable, useCatalog } from "context/ShopContext";
import heroSlidesApi from "api/Admin/HeroSlides/heroSlidesApi";
import HeroSlideshow from "components/common/HeroSlideshow";
import MotionGallerySection from "components/User/Home/MotionGallerySection";
import NewArrivalsSection, {
  selectNewArrivals,
} from "components/User/Home/NewArrivalsSection";
import FeaturedShowcaseSection, {
  EMPTY_ID_SET,
  hasRealProductPhoto,
  idSetsEqual,
  toIdSet,
  toImageUrl,
} from "components/User/Home/FeaturedShowcaseSection";
import BrandShowcaseSection from "components/User/Home/BrandShowcaseSection";
import RecentlyViewedSection from "components/User/Home/RecentlyViewedSection";
import { subscribeLiveSync } from "utils/liveSync";
import { ErrorState, ProductImage } from "components/ui";
import QuickView from "components/User/Products/QuickView";

const TRUST_HIGHLIGHTS = [
  { icon: Truck, label: "Freeship đơn từ 500K", to: "/policy/shipping" },
  { icon: RotateCcw, label: "Đổi size tận nhà 30 ngày", to: "/policy/returns" },
  { icon: ShieldCheck, label: "Chính hãng 100%", to: "/about" },
  { icon: Headphones, label: "Tư vấn 1900 6868", to: "/contact" },
];

const MemoHeroSlideshow = memo(HeroSlideshow);
const MemoMotionGallery = memo(MotionGallerySection);

const applyHeroHeaderTheme = (slide) => {
  const theme = String(slide?.textTheme || "LIGHT").toUpperCase();
  document.documentElement.dataset.storeHero =
    theme === "DARK" ? "light" : "dark";
};

/* ================================================================
   1. FULL-BLEED OBSIDIAN HERO SLIDESHOW (DB-Driven from Admin)
   2. SLIM ARCHITECTURAL TRUST BAR (Single-line, zero repetition)
   Isolated so hero fetches & slide transitions never re-render sections below.
   ================================================================ */
const HomeHeroSection = memo(({ products }) => {
  const [heroSlides, setHeroSlides] = useState([]);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroError, setHeroError] = useState(null);

  const loadHeroSlides = useCallback(async (signal) => {
    try {
      const list = await heroSlidesApi.getActive(signal ? { signal } : {});
      if (Array.isArray(list)) {
        setHeroSlides(list);
        setHeroError(null);
      }
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setHeroSlides([]);
        setHeroError(err);
      }
    } finally {
      setHeroLoading(false);
    }
  }, []);

  // Live Admin-to-Home DB sync: mount + cooldown-throttled focus/visibility + instant BE reconnect & cross-tab updates
  useEffect(() => {
    return subscribeLiveSync({
      onLoad: loadHeroSlides,
      storageKey: "stylestore_hero_slides_updated",
      channelName: "stylestore_hero_slides",
      cooldownMs: 10_000,
    });
  }, [loadHeroSlides]);

  // Sync transparent-over-hero Header contrast state
  useEffect(() => {
    if (heroLoading) {
      document.documentElement.dataset.storeHero = "dark";
    } else if (heroSlides.length > 0) {
      applyHeroHeaderTheme(heroSlides[0]);
    } else {
      document.documentElement.dataset.storeHero = "none";
    }
  }, [heroLoading, heroSlides]);

  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.storeHero;
    };
  }, []);

  const handleActiveSlideChange = useCallback((slide) => {
    if (slide) applyHeroHeaderTheme(slide);
  }, []);

  return (
    <>
      {/* 1. FULL-BLEED OBSIDIAN HERO SLIDESHOW */}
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
        <MemoHeroSlideshow
          slides={heroSlides}
          products={products}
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

      {/* 2. SLIM ARCHITECTURAL TRUST BAR */}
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
    </>
  );
});
HomeHeroSection.displayName = "HomeHeroSection";

/* ================================================================
   6. OBSIDIAN ASYMMETRIC BENTO — MUA THEO DANH MỤC (BE DATA)
   ================================================================ */
const CategoryIndexSection = memo(({ categoryCards }) => {
  if (categoryCards.length === 0) return null;

  return (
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
                className={`group relative flex flex-col justify-between overflow-hidden bg-[#141720] border border-white/15 hover:border-[#E07A2F]/80 transition-colors no-underline text-white ${layoutCls}`}
              >
                {cat.image ? (
                  <ProductImage
                    src={cat.image}
                    alt={cat.name}
                    className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.06]"
                  />
                ) : (
                  <div
                    className="absolute inset-0 bg-[#1B1F2A]"
                    aria-hidden="true"
                  />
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
  );
});
CategoryIndexSection.displayName = "CategoryIndexSection";

/* Isolates QuickView open-state so opening it never re-renders Home sections. */
const QuickViewHost = memo(({ registerOpen }) => {
  const [product, setProduct] = useState(null);

  useEffect(() => {
    registerOpen(setProduct);
    return () => registerOpen(null);
  }, [registerOpen]);

  useEffect(() => {
    if (product) {
      document.documentElement.dataset.homeQuickView = "1";
    } else {
      delete document.documentElement.dataset.homeQuickView;
    }
    return () => {
      delete document.documentElement.dataset.homeQuickView;
    };
  }, [product]);

  const handleClose = useCallback(() => setProduct(null), []);

  return <QuickView product={product} onClose={handleClose} />;
});
QuickViewHost.displayName = "QuickViewHost";

const HomeIndex = () => {
  const {
    products,
    categories,
    brands,
    catalogLoading,
    catalogError,
    refreshCatalog,
  } = useCatalog();

  const [motionIds, setMotionIds] = useState(EMPTY_ID_SET);
  const [featuredIds, setFeaturedIds] = useState(EMPTY_ID_SET);

  const quickViewSetterRef = useRef(null);
  const registerQuickViewSetter = useCallback((setter) => {
    quickViewSetterRef.current = setter;
  }, []);
  const handleOpenQuickView = useCallback((product) => {
    quickViewSetterRef.current?.(product || null);
  }, []);

  const handlePinnedIdsChange = useCallback((ids) => {
    const next = toIdSet(ids);
    setMotionIds((prev) => (idSetsEqual(prev, next) ? prev : next));
  }, []);

  const handleFeaturedIdsChange = useCallback((ids) => {
    const next = toIdSet(ids);
    setFeaturedIds((prev) => (idSetsEqual(prev, next) ? prev : next));
  }, []);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== false),
    [products],
  );

  // Cross-section dedup cascade: motionIds -> newestIds -> featuredIds -> brandIds
  const newestProducts = useMemo(
    () => selectNewArrivals(activeProducts, motionIds),
    [activeProducts, motionIds],
  );

  const newestIds = useMemo(() => toIdSet(newestProducts), [newestProducts]);

  const featuredExcludeIds = useMemo(() => {
    const combined = new Set(motionIds);
    newestIds.forEach((id) => combined.add(id));
    return combined;
  }, [motionIds, newestIds]);

  const brandExcludeIds = useMemo(() => {
    const combined = new Set(featuredExcludeIds);
    featuredIds.forEach((id) => combined.add(id));
    return combined;
  }, [featuredExcludeIds, featuredIds]);

  const categoryCards = useMemo(() => {
    const counts = activeProducts.reduce((acc, p) => {
      const key = p.category || "Khác";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const productThumb = (p) => p?.thumbnail || toImageUrl(p?.images?.[0]) || null;

    const pickCategoryImage = (catName) =>
      productThumb(
        activeProducts.find(
          (p) =>
            p.category === catName &&
            isProductAvailable(p) &&
            hasRealProductPhoto(p),
        ) ||
          activeProducts.find(
            (p) => p.category === catName && hasRealProductPhoto(p),
          ) ||
          activeProducts.find(
            (p) => p.category === catName && isProductAvailable(p),
          ) ||
          activeProducts.find((p) => p.category === catName),
      );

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

  return (
    <div className="bg-white text-[#0C0D10]">
      {/* 1. Hero Slideshow + 2. Architectural Trust Bar */}
      <HomeHeroSection products={activeProducts} />

      {/* 3. TRIONN "SPORT IN MOTION" — 3D CURVED CYLINDRICAL GALLERY */}
      <MemoMotionGallery
        products={activeProducts}
        catalogLoading={catalogLoading}
        onPinnedIdsChange={handlePinnedIdsChange}
      />

      {/* 4. SPOTLIGHT DROP — HÀNG MỚI VỀ */}
      <NewArrivalsSection
        products={newestProducts}
        loading={catalogLoading}
        onQuickView={handleOpenQuickView}
      />

      {/* 5. PURE WHITE GALLERY — SẢN PHẨM NỔI BẬT */}
      <FeaturedShowcaseSection
        products={activeProducts}
        excludeIds={featuredExcludeIds}
        loading={catalogLoading}
        error={catalogError}
        onRetry={refreshCatalog}
        onQuickView={handleOpenQuickView}
        onIdsChange={handleFeaturedIdsChange}
      />

      {/* 6. OBSIDIAN ASYMMETRIC BENTO — MUA THEO DANH MỤC (BE DATA) */}
      <CategoryIndexSection categoryCards={categoryCards} />

      {/* 7. WARM STONE SPLIT STAGE — KHÁM PHÁ THEO THƯƠNG HIỆU (DEDUPLICATED) */}
      <BrandShowcaseSection
        brands={brands}
        products={activeProducts}
        excludeIds={brandExcludeIds}
        onQuickView={handleOpenQuickView}
      />

      {/* 8. COMPACT HORIZONTAL HISTORY STRIP — SẢN PHẨM BẠN VỪA XEM */}
      <RecentlyViewedSection />

      <QuickViewHost registerOpen={registerQuickViewSetter} />
    </div>
  );
};

export default HomeIndex;
