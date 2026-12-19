import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Heart, Eye, ShoppingBag, Check, Star } from "lucide-react";
import {
  useShop,
  formatVND,
  getDiscountedPrice,
  getImagesForColor,
} from "context/ShopContext";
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
  const [justLiked, setJustLiked] = useState(false);
  const [selectedColorId, setSelectedColorId] = useState(null);
  const timerRef = useRef(null);
  const likeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (likeTimerRef.current) clearTimeout(likeTimerRef.current);
    };
  }, []);

  // Extract distinct colors from real backend sizeVariants
  const colorSwatches = useMemo(() => {
    if (!product?.sizeVariants || !Array.isArray(product.sizeVariants)) return [];
    const seen = new Map();
    product.sizeVariants.forEach((v) => {
      if (v.colorId !== null && v.colorId !== undefined) {
        const key = String(v.colorId);
        if (!seen.has(key)) {
          seen.set(key, {
            colorId: v.colorId,
            colorName: v.colorName || "Màu tiêu chuẩn",
            colorHex: v.colorHex || "#1f2937",
            firstVariant: v,
          });
        }
      }
    });
    return Array.from(seen.values());
  }, [product?.sizeVariants]);

  const activeColorId = selectedColorId ?? colorSwatches[0]?.colorId ?? null;

  const displayImages = useMemo(() => {
    if (!product) return [];
    if (selectedColorId !== null) {
      return getImagesForColor(product, selectedColorId);
    }
    return product.images?.length > 0 ? product.images : [product.thumbnail || ""];
  }, [product, selectedColorId]);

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

  const primaryImg = displayImages[0] || product.thumbnail || product.images?.[0] || "";
  const secondaryImg =
    displayImages[1] ||
    product.alternateThumbnail ||
    (product.images && product.images.length > 1 ? product.images[1] : null);
  const hasSecondary = Boolean(
    secondaryImg &&
      resolveProductImage(secondaryImg) !== resolveProductImage(primaryImg)
  );

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    const matchedVariant =
      activeColorId !== null
        ? product.sizeVariants?.find(
            (v) => String(v.colorId) === String(activeColorId) && v.quantity > 0
          )
        : null;
    addToCart(product, {
      quantity: 1,
      variantId: matchedVariant?.variantId ?? matchedVariant?.productSizeId,
      sizeId: matchedVariant?.sizeId,
      colorId: matchedVariant?.colorId ?? activeColorId,
      selectedSize: matchedVariant?.name,
    });
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1500);
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const willLike = !liked;
    toggleWishlist(product);
    if (willLike) {
      setJustLiked(true);
      if (likeTimerRef.current) clearTimeout(likeTimerRef.current);
      likeTimerRef.current = setTimeout(() => setJustLiked(false), 380);
    }
  };

  const handleOpenQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickView?.(product);
  };

  if (layout === "list") {
    return (
      <article
        className={`group flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 sm:p-5 bg-surface border border-line rounded-2xl hover:border-brand/40 hover:shadow-[0_14px_34px_-16px_rgba(11,19,36,0.14)] transition-all duration-base ${className}`}
      >
        <Link
          to={detailUrl}
          className="relative w-full sm:w-44 aspect-[3/4] rounded-xl overflow-hidden bg-surface-subtle shrink-0"
        >
          <ProductImage
            src={primaryImg}
            fallbackSrcs={product.images?.slice(1)}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            className="w-full h-full object-cover object-top transition-transform duration-slow ease-editorial group-hover:scale-[1.06]"
          />
          {hasDiscount && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 text-[10.5px] font-mono font-bold bg-accent text-white rounded-full shadow-sm">
              -{discountPct}%
            </span>
          )}
        </Link>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-ink-muted">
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
            {colorSwatches.length > 0 && (
              <div className="flex items-center gap-2 mt-3">
                {colorSwatches.slice(0, 6).map((sw) => {
                  const isActive = String(activeColorId) === String(sw.colorId);
                  return (
                    <button
                      key={sw.colorId}
                      type="button"
                      title={sw.colorName}
                      aria-label={`Xem màu ${sw.colorName}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setSelectedColorId(sw.colorId);
                      }}
                      className={`w-5 h-5 rounded-full border p-0.5 transition-all cursor-pointer ${
                        isActive
                          ? "border-brand ring-1 ring-brand ring-offset-1"
                          : "border-line-strong hover:border-brand"
                      }`}
                    >
                      <span
                        className="block w-full h-full rounded-full border border-black/10"
                        style={{ backgroundColor: sw.colorHex }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line-subtle">
            <div className="flex items-baseline gap-2.5">
              <span className="text-lg font-mono font-bold text-ink tabular-nums">
                {product.hasPriceRange ? `Từ ${formatVND(discountedPrice)}` : formatVND(discountedPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-xs font-mono text-ink-muted line-through tabular-nums">
                    {formatVND(compareAtPrice)}
                  </span>
                  <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-accent text-white rounded-xs">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}
                aria-pressed={liked}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-[10px] border transition-colors shrink-0 cursor-pointer ${
                  liked
                    ? "bg-accent-soft border-[var(--p-crimson-100)] text-accent"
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
                  className="inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-line bg-surface text-ink-secondary hover:border-brand hover:text-ink transition-colors shrink-0 cursor-pointer"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleQuickAdd}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-[10px] text-xs font-semibold whitespace-nowrap bg-[#0B1324] text-white border border-[#0B1324] hover:bg-brand-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
      className={`group ss-card-lift flex flex-col bg-surface ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* 3:4 Portrait Flagship Studio Image Stage */}
      <div className="relative aspect-[3/4] w-full bg-[#F3F5F8] rounded-2xl overflow-hidden border border-[#0B1324]/[0.06] shadow-[0_2px_8px_rgba(11,19,36,0.03)] group-hover:shadow-[0_18px_36px_-18px_rgba(11,19,36,0.2)] transition-shadow duration-base">
        <Link to={detailUrl} className="block w-full h-full" aria-label={product.name}>
          <ProductImage
            key={primaryImg}
            src={primaryImg}
            fallbackSrcs={product.images?.slice(1)}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className={`w-full h-full object-cover object-top transition-transform duration-slow ease-editorial ${
              selectedColorId !== null ? "ss-img-fade" : ""
            } ${
              isOutOfStock ? "opacity-60 grayscale-[35%]" : "group-hover:scale-[1.06]"
            }`}
          />
          {hasSecondary && !isOutOfStock && (
            <ProductImage
              src={secondaryImg}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-slow ease-editorial ${
                hovered ? "opacity-100" : "opacity-0"
              }`}
            />
          )}
        </Link>

        {/* Top-left Crisp Flagship Pill Badges */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5 pointer-events-none">
          {hasDiscount && (
            <span className="px-2.5 py-0.5 text-[10px] font-mono font-bold bg-[#C81E2B] text-white rounded-full tracking-wide shadow-[0_4px_12px_-2px_rgba(200,30,43,0.45)]">
              -{discountPct}%
            </span>
          )}
          {product.isNew && !isOutOfStock && (
            <span className="px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-[0.08em] bg-[#0B1324]/90 backdrop-blur-sm text-white rounded-full">
              Mới
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] bg-[#0B1324]/80 backdrop-blur-sm text-white rounded-full">
              Hết hàng
            </span>
          )}
        </div>

        {/* Top-right Wishlist Heart */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Lưu ${product.name} vào yêu thích`}
          aria-pressed={liked}
          className={`absolute top-3 right-3 inline-flex items-center justify-center w-9 h-9 rounded-full border transition-all duration-fast active:scale-90 cursor-pointer ${
            justLiked ? "ss-heart-pop" : ""
          } ${
            liked
              ? "bg-[#C81E2B] text-white border-[#C81E2B] shadow-[0_6px_14px_-4px_rgba(200,30,43,0.5)]"
              : "bg-white/90 backdrop-blur-md text-ink border-[#0B1324]/[0.08] shadow-[0_2px_8px_rgba(11,19,36,0.08)] hover:border-brand hover:bg-white"
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
        </button>

        {/* Desktop Hover Floating Obsidian Glass Action Dock (Quick Add + Quick View) */}
        <div
          className={`hidden md:flex items-center gap-1.5 absolute bottom-3 left-1/2 -translate-x-1/2 p-1.5 rounded-full bg-[#070D19]/[0.88] backdrop-blur-md border border-white/15 shadow-[0_14px_30px_-8px_rgba(7,13,25,0.55)] transition-all duration-base ease-editorial ${
            hovered || justAdded
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2.5 pointer-events-none"
          }`}
        >
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleQuickAdd}
            title={isOutOfStock ? "Hết hàng" : "Thêm nhanh vào giỏ"}
            aria-label={
              isOutOfStock
                ? `${product.name} đã hết hàng`
                : `Thêm ${product.name} vào giỏ hàng`
            }
            className={[
              "inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold border-0 transition-all active:scale-95 whitespace-nowrap cursor-pointer",
              justAdded
                ? "bg-[#047857] text-white ss-added-pulse"
                : isOutOfStock
                ? "bg-white/10 text-white/50 cursor-not-allowed"
                : "bg-white text-[#0B1324] hover:bg-[#E12D39] hover:text-white",
            ].join(" ")}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đã thêm</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isOutOfStock ? "Hết hàng" : "Thêm giỏ"}</span>
              </>
            )}
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={handleOpenQuickView}
              title="Xem nhanh"
              aria-label={`Xem nhanh ${product.name}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 text-white hover:bg-white/20 border-0 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Clean Minimal Metadata Stack */}
      <div className="flex flex-col flex-1 pt-3 pb-1 gap-1.5">
        {/* Brand + Rating/Stock Row */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="font-mono font-semibold uppercase tracking-[0.06em] truncate">
            {product.brand || product.category || "StyleStore"}
          </span>
          {product.rating > 0 ? (
            <span className="inline-flex items-center gap-0.5 font-medium text-ink-secondary tabular-nums shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" aria-hidden="true" />
              {Number(product.rating).toFixed(1)}
            </span>
          ) : null}
        </div>

        {/* Product Title */}
        <Link to={detailUrl} className="block">
          <h3 className="text-[13px] sm:text-sm font-display font-semibold text-ink leading-snug line-clamp-2 group-hover:text-accent transition-colors m-0">
            {product.name}
          </h3>
        </Link>

        {/* Price Row (ICONDENIM high-contrast hierarchy) */}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-0.5">
          <span className="text-sm sm:text-[15px] font-mono font-bold text-ink ss-price leading-tight">
            {product.hasPriceRange ? `Từ ${formatVND(discountedPrice)}` : formatVND(discountedPrice)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-[11px] font-mono text-ink-muted line-through ss-price">
                {formatVND(compareAtPrice)}
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-accent text-white rounded-xs leading-none">
                -{discountPct}%
              </span>
            </>
          )}
        </div>

        {/* Real Variant Color Swatch Dots (click to swap preview photo) */}
        {colorSwatches.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {colorSwatches.slice(0, 5).map((sw) => {
              const isActive = String(activeColorId) === String(sw.colorId);
              return (
                <button
                  key={sw.colorId}
                  type="button"
                  title={sw.colorName}
                  aria-label={`Chọn màu ${sw.colorName} cho ${product.name}`}
                  aria-pressed={isActive}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedColorId(sw.colorId);
                  }}
                  className={`w-5 h-5 rounded-full p-0.5 border transition-all cursor-pointer bg-surface ${
                    isActive
                      ? "border-brand ring-1 ring-brand/30"
                      : "border-line hover:border-brand/60"
                  }`}
                >
                  <span
                    className="block w-full h-full rounded-full border border-black/15"
                    style={{ backgroundColor: sw.colorHex }}
                  />
                </button>
              );
            })}
            {colorSwatches.length > 5 && (
              <span className="text-[10px] font-mono font-semibold text-ink-muted pl-0.5">
                +{colorSwatches.length - 5}
              </span>
            )}
          </div>
        )}

        {/* Mobile / Touch Clear 1-Tap Add-to-Cart Button (never covers product photo, never wraps) */}
        <div className="md:hidden pt-2 mt-auto">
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
              "w-full min-h-[38px] px-2.5 rounded-[10px] border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer",
              justAdded
                ? "bg-[#047857] border-[#047857] text-white ss-added-pulse"
                : isOutOfStock
                ? "bg-surface-subtle border-line text-ink-muted cursor-not-allowed"
                : "bg-[#0B1324] border-[#0B1324] text-white hover:bg-[#1B2A4A]",
            ].join(" ")}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Đã thêm</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isOutOfStock ? "Hết hàng" : "Thêm giỏ"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
