import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart, Eye, ShoppingBag, Check, Star } from "lucide-react";
import { useShop, formatVND, getDiscountedPrice } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import ProductImage, { resolveProductImage } from "./ProductImage";

export const ProductCard = ({
  product,
  onQuickView = null,
  priority = false,
  layout = "grid",
  className = "",
}) => {
  const { addToCart, isInWishlist, toggleWishlist } = useShop();
  const [hovered, setHovered] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!product) return null;

  const detailUrl = ROUTES.SHOP.DETAILS(product.id);
  const discountedPrice = getDiscountedPrice(product);
  const compareAtPrice = Number(product.compareAtPrice ?? 0);
  const discountPct =
    compareAtPrice > discountedPrice
      ? Math.round(((compareAtPrice - discountedPrice) / compareAtPrice) * 100)
      : Number(product.discountPercentage ?? product.discount ?? 0);
  const hasDiscount = compareAtPrice > discountedPrice && discountPct > 0;
  const stockCount = Number(product.stock ?? product.quantity ?? 0);
  const isOutOfStock = stockCount <= 0 || product.status === false;
  const liked = isInWishlist(product.id);

  const primaryImg = product.thumbnail || product.images?.[0] || "";
  const secondaryImg =
    product.alternateThumbnail ||
    (product.images && product.images.length > 1 ? product.images[1] : null);
  const hasSecondary = Boolean(secondaryImg && resolveProductImage(secondaryImg) !== resolveProductImage(primaryImg));

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, { quantity: 1 });
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1500);
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleOpenQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickView?.(product);
  };

  if (layout === "list") {
    return (
      <article
        className={`group flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 bg-surface border border-line rounded-md hover:border-line-strong transition-colors duration-base ${className}`}
      >
        <Link
          to={detailUrl}
          className="relative w-full sm:w-48 aspect-[4/5] sm:aspect-square rounded-sm overflow-hidden bg-surface-subtle shrink-0"
        >
          <ProductImage
            src={primaryImg}
            fallbackSrcs={product.images?.slice(1)}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            className="w-full h-full object-cover transition-transform duration-slow ease-editorial group-hover:scale-[1.04]"
          />
          {hasDiscount && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[11px] font-mono font-bold bg-accent text-ink-inverse rounded-xs">
              -{discountPct}%
            </span>
          )}
        </Link>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                {product.brand || product.category || "StyleStore"}
              </span>
              {product.rating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                  {Number(product.rating).toFixed(1)}
                </span>
              )}
            </div>
            <Link to={detailUrl} className="block mt-1">
              <h3 className="text-base font-display font-bold text-ink group-hover:text-accent transition-colors line-clamp-2">
                {product.name}
              </h3>
            </Link>
            {product.description && (
              <p className="text-sm text-ink-secondary mt-1.5 line-clamp-2 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line-subtle">
            <div className="flex items-baseline gap-2.5">
              <span className="text-lg font-mono font-bold text-ink tabular-nums">
                {product.hasPriceRange ? `Từ ${formatVND(discountedPrice)}` : formatVND(discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs font-mono text-ink-muted line-through tabular-nums">
                  {formatVND(compareAtPrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}
                aria-pressed={liked}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-sm border transition-colors ${
                  liked
                    ? "bg-accent-soft border-[var(--p-brick-100)] text-accent"
                    : "bg-surface border-line text-ink-secondary hover:border-brand hover:text-ink"
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
              </button>
              {onQuickView && (
                <button
                  type="button"
                  onClick={handleOpenQuickView}
                  aria-label={`Xem nhanh ${product.name}`}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-sm border border-line bg-surface text-ink-secondary hover:border-brand hover:text-ink transition-colors"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleQuickAdd}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-sm text-xs font-semibold bg-brand text-ink-inverse border border-brand hover:bg-brand-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Đã thêm
                  </>
                ) : isOutOfStock ? (
                  "Hết hàng"
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    Thêm vào giỏ
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group flex flex-col bg-surface rounded-md border border-line-subtle hover:border-line-strong hover:shadow-ss-sm transition-[border-color,box-shadow] duration-base overflow-hidden ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Image Stage */}
      <div className="relative aspect-[4/5] w-full bg-surface-subtle overflow-hidden">
        <Link to={detailUrl} className="block w-full h-full" aria-label={product.name}>
          <ProductImage
            src={primaryImg}
            fallbackSrcs={product.images?.slice(1)}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className={`w-full h-full object-cover transition-transform duration-slow ease-editorial ${
              isOutOfStock ? "opacity-60 grayscale-[35%]" : "group-hover:scale-[1.04]"
            }`}
          />
          {hasSecondary && !isOutOfStock && (
            <ProductImage
              src={secondaryImg}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-slow ease-editorial ${
                hovered ? "opacity-100" : "opacity-0"
              }`}
            />
          )}
        </Link>

        {/* Top-left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5 pointer-events-none">
          {hasDiscount && (
            <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-accent text-ink-inverse rounded-xs">
              -{discountPct}%
            </span>
          )}
          {product.isNew && !isOutOfStock && (
            <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] bg-brand text-ink-inverse rounded-xs">
              Mới
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-brand/85 text-ink-inverse rounded-xs">
              Hết hàng
            </span>
          )}
        </div>

        {/* Top-right Actions — always visible on touch devices (no hover-only dependency) */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Lưu ${product.name} vào yêu thích`}
            aria-pressed={liked}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-full border shadow-ss-xs transition-all duration-fast ${
              liked
                ? "bg-accent text-ink-inverse border-accent"
                : "bg-surface/95 text-ink border-line hover:border-brand"
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={handleOpenQuickView}
              aria-label={`Xem nhanh ${product.name}`}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface/95 text-ink border border-line hover:border-brand shadow-ss-xs transition-all duration-fast"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="flex flex-col flex-1 p-3.5 sm:p-4 gap-2">
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="font-semibold uppercase tracking-[0.05em] truncate">
            {product.brand || product.category || "StyleStore"}
          </span>
          {product.rating > 0 ? (
            <span className="inline-flex items-center gap-0.5 font-medium text-ink-secondary tabular-nums shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
              {Number(product.rating).toFixed(1)}
            </span>
          ) : (
            <span className="text-[11px] text-ink-muted shrink-0">
              {isOutOfStock ? "Hết hàng" : `Còn ${stockCount}`}
            </span>
          )}
        </div>

        <Link to={detailUrl} className="block flex-1">
          <h3 className="text-sm font-display font-semibold text-ink leading-snug line-clamp-2 group-hover:text-accent transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Price + Always-reachable Add-to-Cart */}
        <div className="flex items-end justify-between gap-2 pt-2.5 mt-auto border-t border-line-subtle">
          <div className="min-w-0 flex-1">
            {product.hasPriceRange && (
              <span className="block text-[10px] font-sans font-medium uppercase tracking-[0.06em] text-ink-muted leading-none mb-0.5">
                Từ
              </span>
            )}
            <div className="text-[13px] sm:text-base font-mono font-bold text-ink ss-price leading-tight truncate">
              {formatVND(discountedPrice)}
            </div>
            {hasDiscount && (
              <div className="text-[11px] font-mono text-ink-muted line-through ss-price mt-0.5 truncate">
                {formatVND(compareAtPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleQuickAdd}
            aria-label={
              isOutOfStock
                ? `${product.name} đã hết hàng`
                : `Thêm ${product.name} vào giỏ hàng`
            }
            className={[
              "inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-sm border shrink-0 transition-all duration-fast active:scale-95",
              justAdded
                ? "bg-[var(--ss-success)] border-[var(--ss-success)] text-white"
                : isOutOfStock
                ? "bg-surface-subtle border-line text-ink-muted cursor-not-allowed"
                : "bg-brand border-brand text-ink-inverse hover:bg-accent hover:border-accent",
            ].join(" ")}
          >
            {justAdded ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
