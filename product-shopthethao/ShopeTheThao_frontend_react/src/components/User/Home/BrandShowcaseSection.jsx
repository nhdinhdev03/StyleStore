import React, { memo, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "constants/routeConstants";
import { ArrowRight, ArrowUpRight, Eye } from "lucide-react";
import {
  compareByStockFirst,
  formatVND,
  getDiscountedPrice,
  isProductAvailable,
} from "context/ShopContext";
import { ProductImage } from "components/ui";
import {
  EMPTY_ID_SET,
  getProductDiscountPct,
  hasRealProductPhoto,
  preferUnique,
  toImageUrl,
} from "./FeaturedShowcaseSection";

const MAX_BRAND_PILLS = 8;
const BRAND_ROWS = 4;

/**
 * props:
 *   brands        catalog brand list ({name})
 *   products      active catalog products
 *   excludeIds    Set<string> — ids already shown in New Arrivals + Featured
 *                 (soft preference on "ALL", graceful fallback if pool is small)
 *   onQuickView   stable (product) => void
 */
const BrandShowcaseSection = ({
  brands = [],
  products,
  excludeIds = EMPTY_ID_SET,
  onQuickView,
}) => {
  const [selectedBrandTab, setSelectedBrandTab] = useState("ALL");

  const brandStats = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => {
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

    return list.sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"),
    );
  }, [brands, products]);

  const activeBrand =
    selectedBrandTab === "ALL" ||
    brandStats.some(
      (b) => b.name.toLowerCase() === selectedBrandTab.toLowerCase(),
    )
      ? selectedBrandTab
      : "ALL";

  const scopedProducts = useMemo(() => {
    if (activeBrand === "ALL") return products;
    return products.filter(
      (p) => (p.brand || "").toLowerCase() === activeBrand.toLowerCase(),
    );
  }, [products, activeBrand]);

  const showcaseProducts = useMemo(() => {
    const sorted = [...scopedProducts].sort(
      (a, b) =>
        Number(hasRealProductPhoto(b)) - Number(hasRealProductPhoto(a)) ||
        compareByStockFirst(a, b),
    );
    return activeBrand === "ALL"
      ? preferUnique(sorted, excludeIds, BRAND_ROWS)
      : sorted.slice(0, BRAND_ROWS);
  }, [scopedProducts, activeBrand, excludeIds]);

  const metrics = useMemo(
    () => ({
      total: scopedProducts.length,
      inStock: scopedProducts.filter(isProductAvailable).length,
      onSale: scopedProducts.filter((p) => getProductDiscountPct(p) > 0).length,
    }),
    [scopedProducts],
  );

  if (brandStats.length === 0 || products.length === 0) return null;

  const visiblePills = brandStats.slice(0, MAX_BRAND_PILLS);
  const hiddenBrandCount = brandStats.length - visiblePills.length;

  return (
    <section
      id="brands-section"
      className="bg-[#F6F5F2] border-b border-[#0C0D10]/10"
      aria-label="Thương hiệu phân phối"
    >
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
        <div className="flex items-center gap-2 overflow-x-auto ss-no-scrollbar ss-scroll-fade-r pr-8 pb-5 mb-6 border-b border-[#0C0D10]/15">
          {[{ name: "ALL", count: products.length }, ...visiblePills].map(
            ({ name, count }) => {
              const active = activeBrand === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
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
          {hiddenBrandCount > 0 && (
            <Link
              to="/products"
              className="group inline-flex items-center gap-1.5 px-3 min-h-[40px] text-[12px] font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 text-[#0C0D10] hover:text-[#C8102E] transition-colors no-underline"
            >
              <span>Xem thêm hãng</span>
              <span className="font-mono text-[10.5px] tabular-nums text-[#666A73]">
                +{hiddenBrandCount}
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>

        {/* Split Brand Stage: Dark Brand Metrics Slab + Horizontal Editorial Product Rows */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          <div className="lg:col-span-5 bg-[#0C0D10] text-white p-6 sm:p-8 flex flex-col justify-between gap-6 border border-[#0C0D10]">
            <div>
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.18em] text-[#E07A2F]">
                {activeBrand === "ALL" ? "Brand Showcase" : "Thương hiệu đang chọn"}
              </span>
              <h3 className="font-display font-extrabold text-[clamp(2rem,4vw,3rem)] text-white leading-[1.02] tracking-[-0.03em] mt-2.5 m-0 break-words">
                {activeBrand === "ALL" ? "Đa Thương Hiệu" : activeBrand}
              </h3>
              <p className="text-sm text-white/70 leading-relaxed mt-3 mb-0 max-w-[38ch]">
                {activeBrand === "ALL"
                  ? "Chọn từng hãng ở thanh phía trên để xem nhanh số lượng SKU, ưu đãi hiện hành và sản phẩm gợi ý."
                  : `Tổng hợp các mẫu ${activeBrand} chính hãng đang kinh doanh tại StyleStore.`}
              </p>
            </div>

            {/* Live BE metrics for selected brand */}
            <div className="grid grid-cols-3 border-y border-white/15 py-4 divide-x divide-white/15">
              <div className="pr-3">
                <p className="font-mono font-extrabold text-xl sm:text-2xl text-white m-0 tabular-nums leading-none">
                  {metrics.total}
                </p>
                <p className="text-[11px] text-white/60 mt-1.5 m-0">Sản phẩm</p>
              </div>
              <div className="px-3">
                <p className="font-mono font-extrabold text-xl sm:text-2xl text-[#6EE7B7] m-0 tabular-nums leading-none">
                  {metrics.inStock}
                </p>
                <p className="text-[11px] text-white/60 mt-1.5 m-0">Còn hàng</p>
              </div>
              <div className="pl-3">
                <p className="font-mono font-extrabold text-xl sm:text-2xl text-[#FBBF24] m-0 tabular-nums leading-none">
                  {metrics.onSale}
                </p>
                <p className="text-[11px] text-white/60 mt-1.5 m-0">Đang giảm</p>
              </div>
            </div>

            <Link
              to={
                activeBrand === "ALL"
                  ? "/products"
                  : `/products?brand=${encodeURIComponent(activeBrand)}`
              }
              className="group inline-flex items-center justify-between gap-3 min-h-[46px] px-5 bg-white text-[#0C0D10] hover:bg-[#E07A2F] hover:text-white text-[12px] font-bold uppercase tracking-[0.08em] transition-colors no-underline"
            >
              <span>
                {activeBrand === "ALL"
                  ? "Xem toàn bộ thương hiệu"
                  : `Khám phá ${activeBrand}`}
              </span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-3">
            {showcaseProducts.map((product, idx) => {
              const price = getDiscountedPrice(product);
              const compare = Number(product.compareAtPrice ?? 0);
              const pct = getProductDiscountPct(product);
              const gallery = Array.isArray(product.images) ? product.images : [];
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
                      src={product.thumbnail || toImageUrl(gallery[0])}
                      fallbackSrcs={gallery.slice(1).map(toImageUrl).filter(Boolean)}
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
                        onClick={() => onQuickView?.(product)}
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
  );
};

export default memo(BrandShowcaseSection);
