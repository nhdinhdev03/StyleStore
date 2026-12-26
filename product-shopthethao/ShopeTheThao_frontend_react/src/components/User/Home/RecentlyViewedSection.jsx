import React, { memo } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "constants/routeConstants";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import {
  formatVND,
  getDiscountedPrice,
  useRecentlyViewedProducts,
} from "context/ShopContext";
import { ProductImage } from "components/ui";
import { toImageUrl } from "./FeaturedShowcaseSection";

/**
 * Subscribes to recents itself, so recording a product view re-renders only
 * this strip — never the sections above it.
 */
const RecentlyViewedSection = () => {
  const recentlyViewedProducts = useRecentlyViewedProducts();

  if (!recentlyViewedProducts || recentlyViewedProducts.length === 0) {
    return null;
  }

  return (
    <section className="bg-white" aria-label="Sản phẩm bạn vừa xem">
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
                    src={product.thumbnail || toImageUrl(product.images?.[0])}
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
  );
};

export default memo(RecentlyViewedSection);
