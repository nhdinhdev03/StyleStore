import React, {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "constants/routeConstants";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Eye } from "lucide-react";
import {
  compareByStockFirst,
  formatVND,
  getDiscountedPrice,
  isProductAvailable,
} from "context/ShopContext";
import {
  ProductCard,
  ProductGridSkeleton,
  ProductImage,
  ErrorState,
  EmptyState,
  Button,
} from "components/ui";

/* ------------------------------------------------------------------
   Shared Home catalog helpers (also imported by the other Home sections)
   ------------------------------------------------------------------ */
export const EMPTY_ID_SET = new Set();

export const hasRealProductPhoto = (p) => {
  const first = p?.images?.[0];
  const firstSrc = typeof first === "string" ? first : first?.imageUrl;
  const src = String(p?.thumbnail || firstSrc || "").trim().toLowerCase();
  return src.length > 4 && !src.includes("logo") && !src.includes("placeholder");
};

export const getProductDiscountPct = (p) => {
  const sale = getDiscountedPrice(p);
  const compare = Number(p?.compareAtPrice ?? 0);
  if (compare > sale && compare > 0) {
    return Math.round(((compare - sale) / compare) * 100);
  }
  return Math.round(Number(p?.discountPercentage ?? p?.discount ?? 0));
};

/** Normalises a product image entry ({imageUrl} | string) to a URL string. */
export const toImageUrl = (img) =>
  typeof img === "string" ? img : String(img?.imageUrl || "");

/** Normalises ids / products / Set into a Set<string>. */
export const toIdSet = (input) => {
  if (!input) return EMPTY_ID_SET;
  const out = new Set();
  const iterable = input instanceof Set || Array.isArray(input) ? input : [];
  iterable.forEach((item) => {
    const id = item && typeof item === "object" ? item.id : item;
    if (id !== null && id !== undefined) out.add(String(id));
  });
  return out;
};

export const idSetsEqual = (a, b) => {
  if (a === b) return true;
  if (!a || !b || a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
};

/**
 * Takes up to `limit` items from an already-sorted list, preferring items whose
 * id is NOT in `excludeIds`. When the fresh pool is too small, graceful
 * fallback tops up with the excluded items (in their original order).
 */
export const preferUnique = (sorted, excludeIds, limit) => {
  if (!excludeIds || excludeIds.size === 0) return sorted.slice(0, limit);
  const fresh = [];
  const dupes = [];
  for (const p of sorted) {
    (excludeIds.has(String(p.id)) ? dupes : fresh).push(p);
  }
  if (fresh.length >= limit) return fresh.slice(0, limit);
  return [...fresh, ...dupes.slice(0, limit - fresh.length)];
};

const FEATURED_LIMIT = 9; // 1 spotlight lead + 8 grid cards

const richnessScore = (p) => {
  let score = 0;
  if (hasRealProductPhoto(p)) score += 8;
  if (isProductAvailable(p)) score += 4;
  if (String(p?.description || "").trim().length >= 20) score += 2;
  if (getProductDiscountPct(p) > 0) score += 1;
  if (Array.isArray(p?.sizeVariants) && p.sizeVariants.length > 1) score += 1;
  return score;
};

const richnessSorter = (a, b) =>
  richnessScore(b) - richnessScore(a) ||
  compareByStockFirst(a, b) ||
  Number(b.id) - Number(a.id);

const dealsSorter = (a, b) =>
  getProductDiscountPct(b) - getProductDiscountPct(a) ||
  Number(hasRealProductPhoto(b)) - Number(hasRealProductPhoto(a)) ||
  compareByStockFirst(a, b) ||
  Number(b.id) - Number(a.id);

/** Pure selector: products shown for a given tab. */
export const selectFeaturedProducts = (activeProducts, tab, excludeIds) => {
  if (tab === "DEALS") {
    return activeProducts
      .filter((p) => getProductDiscountPct(p) > 0)
      .sort(dealsSorter)
      .slice(0, FEATURED_LIMIT);
  }
  if (tab !== "ALL") {
    return activeProducts
      .filter((p) => p.category === tab)
      .sort(richnessSorter)
      .slice(0, FEATURED_LIMIT);
  }
  return preferUnique(
    [...activeProducts].sort(richnessSorter),
    excludeIds,
    FEATURED_LIMIT,
  );
};

/* ------------------------------------------------------------------
   Spotlight lead (#01)
   ------------------------------------------------------------------ */
const FeaturedLead = memo(({ product, onQuickView }) => {
  const leadPrice = getDiscountedPrice(product);
  const leadCompare = Number(product.compareAtPrice ?? 0);
  const leadPct = getProductDiscountPct(product);
  const leadColors = useMemo(
    () =>
      Array.from(
        new Map(
          (Array.isArray(product.sizeVariants) ? product.sizeVariants : [])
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
      ).slice(0, 6),
    [product.sizeVariants],
  );
  const available = isProductAvailable(product);

  return (
    <article className="group grid grid-cols-1 md:grid-cols-12 bg-[#F6F5F2] border border-[#0C0D10]/15 hover:border-[#0C0D10]/45 transition-colors overflow-hidden">
      <Link
        to={ROUTES.SHOP.DETAILS(product.id)}
        className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[300px] lg:min-h-[340px] bg-[#EFEFF2] overflow-hidden block border-b md:border-b-0 md:border-r border-[#0C0D10]/10"
      >
        <ProductImage
          src={product.thumbnail || toImageUrl(product.images?.[0])}
          alt={product.name}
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

      <div className="md:col-span-7 min-w-0 p-5 sm:p-7 lg:p-10 flex flex-col justify-center gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#666A73]">
          <span className="truncate">
            {product.brand || "StyleStore"}
            {product.category ? ` · ${product.category}` : ""}
          </span>
          <span
            className={`px-2 py-0.5 border font-bold ${
              available
                ? "border-[#047857]/30 bg-[#ECFDF5] text-[#047857]"
                : "border-[#0C0D10]/15 bg-white text-[#666A73]"
            }`}
          >
            {available ? "Sẵn hàng" : "Tạm hết"}
          </span>
        </div>

        <Link
          to={ROUTES.SHOP.DETAILS(product.id)}
          className="no-underline text-[#0C0D10] hover:text-[#C8102E] transition-colors"
        >
          <h3 className="font-display font-extrabold text-[20px] sm:text-[26px] lg:text-[30px] leading-[1.12] tracking-[-0.025em] line-clamp-2 break-words m-0">
            {product.name}
          </h3>
        </Link>

        {product.description && (
          <p className="text-[13px] sm:text-[14px] text-[#4A4D55] leading-relaxed line-clamp-2 m-0 max-w-[54ch]">
            {product.description}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-mono font-extrabold text-[20px] sm:text-[24px] text-[#0C0D10] tabular-nums">
              {product.hasPriceRange
                ? `Từ ${formatVND(leadPrice)}`
                : formatVND(leadPrice)}
            </span>
            {leadCompare > leadPrice && (
              <span className="font-mono text-xs sm:text-sm text-[#C8102E] line-through tabular-nums">
                {formatVND(leadCompare)}
              </span>
            )}
          </div>

          {leadColors.length > 1 && (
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

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Link
            to={ROUTES.SHOP.DETAILS(product.id)}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-4 sm:px-7 bg-[#0C0D10] text-white hover:bg-[#C8102E] text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.08em] whitespace-nowrap transition-colors no-underline"
          >
            <span>Xem chi tiết</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => onQuickView?.(product)}
            aria-label={`Xem nhanh ${product.name}`}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-5 bg-white border border-[#0C0D10]/25 hover:border-[#0C0D10] text-[#0C0D10] text-[11.5px] sm:text-[12px] font-semibold uppercase tracking-[0.05em] sm:tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer shrink-0"
          >
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Xem nhanh</span>
          </button>
        </div>
      </div>
    </article>
  );
});
FeaturedLead.displayName = "FeaturedLead";

/* ------------------------------------------------------------------
   Section
   props:
     products        active catalog products
     excludeIds      Set<string> — ids already shown above (soft preference on "ALL")
     loading/error   catalog state
     onRetry         refreshCatalog
     onQuickView     stable (product) => void
     onIdsChange     stable (Set<string>) => void — reports the displayed ids
   ------------------------------------------------------------------ */
const FeaturedShowcaseSection = ({
  products,
  excludeIds = EMPTY_ID_SET,
  loading = false,
  error = null,
  onRetry,
  onQuickView,
  onIdsChange,
}) => {
  const [selectedTab, setSelectedTab] = useState("ALL");

  const hasDeals = useMemo(
    () => products.some((p) => getProductDiscountPct(p) > 0),
    [products],
  );

  const tabOptions = useMemo(() => {
    const names = Array.from(
      new Set(products.map((p) => p.category).filter(Boolean)),
    ).slice(0, 4);
    return ["ALL", ...(hasDeals ? ["DEALS"] : []), ...names];
  }, [products, hasDeals]);

  const activeTab = tabOptions.includes(selectedTab) ? selectedTab : "ALL";

  const showcaseProducts = useMemo(
    () => selectFeaturedProducts(products, activeTab, excludeIds),
    [products, activeTab, excludeIds],
  );

  const featuredLead = showcaseProducts[0] || null;
  const featuredRest = useMemo(
    () => showcaseProducts.slice(1, FEATURED_LIMIT),
    [showcaseProducts],
  );

  const shownIds = useMemo(
    () => new Set(showcaseProducts.map((p) => String(p.id))),
    [showcaseProducts],
  );

  // Report before paint so downstream sections (Brand) never flash stale dedup.
  useLayoutEffect(() => {
    onIdsChange?.(shownIds);
  }, [shownIds, onIdsChange]);

  const resetTab = useCallback(() => setSelectedTab("ALL"), []);

  const tabLabel = (tab) =>
    tab === "ALL" ? "Tất cả" : tab === "DEALS" ? "Ưu đãi hot" : tab;

  const viewAllHref =
    activeTab === "ALL" || activeTab === "DEALS"
      ? "/products"
      : `/products?category=${encodeURIComponent(activeTab)}`;

  return (
    <section
      id="featured-products"
      className="bg-white border-t border-[#0C0D10]/[0.08]"
    >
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
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTab(tab)}
                    className={`relative pb-4 text-[13px] font-bold uppercase tracking-[0.06em] whitespace-nowrap bg-transparent border-0 transition-colors cursor-pointer ${
                      active
                        ? "text-[#0C0D10]"
                        : "text-[#666A73] hover:text-[#0C0D10]"
                    }`}
                  >
                    {tabLabel(tab)}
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

        {loading ? (
          <ProductGridSkeleton count={8} colsClass="grid-cols-2 lg:grid-cols-4" />
        ) : error ? (
          <ErrorState
            title="Chưa thể tải danh sách sản phẩm"
            description={error}
            onRetry={onRetry}
          />
        ) : showcaseProducts.length === 0 ? (
          <EmptyState
            title="Chưa có sản phẩm nào trong mục này"
            description="Hãy chọn danh mục khác hoặc xem toàn bộ cửa hàng."
            action={
              <Button variant="primary" onClick={resetTab}>
                Xem tất cả sản phẩm
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-5 sm:gap-6">
            {/* Balanced Horizontal Split Spotlight Banner (100% BE data) */}
            {featuredLead && (
              <FeaturedLead product={featuredLead} onQuickView={onQuickView} />
            )}

            {/* Symmetrical 2-col Mobile / 4-col Desktop Matrix (8 items = zero orphan card) */}
            {featuredRest.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {featuredRest.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={idx < 4}
                    onQuickView={onQuickView}
                  />
                ))}
              </div>
            )}

            <div className="mt-4 sm:mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#0C0D10]/10">
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#666A73] m-0 tabular-nums">
                Đang hiện {showcaseProducts.length} / {products.length} sản phẩm
                {activeTab === "DEALS"
                  ? " đang ưu đãi"
                  : activeTab !== "ALL"
                    ? ` trong ${activeTab}`
                    : ""}
              </p>
              <Link
                to={viewAllHref}
                className="group inline-flex items-center gap-2.5 min-h-[46px] px-8 bg-[#0C0D10] text-white text-[12px] font-bold uppercase tracking-[0.1em] hover:bg-[#C8102E] transition-colors no-underline"
              >
                <span>Xem tất cả {products.length} sản phẩm</span>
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
  );
};

export default memo(FeaturedShowcaseSection);
