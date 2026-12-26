import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Heart, Eye, ShoppingBag, Check, Star } from "lucide-react";
import {
  useShopActions,
  useIsWishlisted,
  formatVND,
  getDiscountedPrice,
  getImagesForColor,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import ProductImage, { resolveProductImage } from "./ProductImage";

export const ProductCard = React.memo(({
  product,
  onQuickView = null,
  priority = false,
  layout = "grid",
  className = "",
}) => {
  const { addToCart, toggleWishlist } = useShopActions();
  const liked = useIsWishlisted(product?.id);
  const [hovered, setHovered] = useState(false);
  const [justAddedKey, setJustAddedKey] = useState(null); // "__default__" | variant key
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

  // Distinct colorways from real backend variants
  const colorSwatches = useMemo(() => {
    if (!product?.sizeVariants || !Array.isArray(product.sizeVariants)) return [];
    const seen = new Map();
    product.sizeVariants.forEach((v) => {
      if (v.colorId !== null && v.colorId !== undefined) {
        const key = String(v.colorId);
        if (!seen.has(key)) {
          seen.set(key, {
            colorId: v.colorId,
            colorName: v.colorName || "Tiêu chuẩn",
            colorHex: v.colorHex || "#171717",
            firstVariant: v,
          });
        }
      }
    });
    return Array.from(seen.values());
  }, [product?.sizeVariants]);

  const activeColorId = selectedColorId ?? colorSwatches[0]?.colorId ?? null;
  const activeColorName = useMemo(() => {
    const found = colorSwatches.find((s) => String(s.colorId) === String(activeColorId));
    return found?.colorName || "";
  }, [colorSwatches, activeColorId]);

  // Size variants scoped to active color for true 1-click Quick-Add size matrix
  const quickAddSizes = useMemo(() => {
    if (!Array.isArray(product?.sizeVariants) || product.sizeVariants.length === 0) return [];
    const scoped =
      activeColorId !== null
        ? product.sizeVariants.filter((v) => String(v.colorId) === String(activeColorId))
        : product.sizeVariants;
    const dedup = new Map();
    (scoped.length > 0 ? scoped : product.sizeVariants).forEach((v) => {
      const k = String(v.name || v.sizeId || v.productSizeId);
      if (!dedup.has(k) || v.quantity > dedup.get(k).quantity) {
        dedup.set(k, v);
      }
    });
    return Array.from(dedup.values()).slice(0, 6);
  }, [product?.sizeVariants, activeColorId]);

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
  const justAdded = Boolean(justAddedKey);

  const primaryImg = displayImages[0] || product.thumbnail || product.images?.[0] || "";
  const secondaryImg =
    displayImages[1] ||
    product.alternateThumbnail ||
    (product.images && product.images.length > 1 ? product.images[1] : null);
  const hasSecondary = Boolean(
    secondaryImg &&
      resolveProductImage(secondaryImg) !== resolveProductImage(primaryImg)
  );

  const handleQuickAdd = (e, explicitVariant = null) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    const matchedVariant =
      explicitVariant ||
      (activeColorId !== null
        ? product.sizeVariants?.find(
            (v) => String(v.colorId) === String(activeColorId) && v.quantity > 0
          )
        : null);
    if (explicitVariant && explicitVariant.quantity <= 0) return;

    addToCart(product, {
      quantity: 1,
      variantId: matchedVariant?.variantId ?? matchedVariant?.productSizeId,
      sizeId: matchedVariant?.sizeId,
      colorId: matchedVariant?.colorId ?? activeColorId,
      selectedSize: matchedVariant?.name,
    });
    const addedId = explicitVariant
      ? String(explicitVariant.productSizeId || explicitVariant.name)
      : "__default__";
    setJustAddedKey(addedId);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAddedKey(null), 1300);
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

  // List Layout (TRIONN Editorial Rounded Row)
  if (layout === "list") {
    return (
      <article
        className={`group flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 bg-white rounded-2xl border border-[#0C0D10]/10 hover:border-[#0C0D10]/40 hover:shadow-[0_14px_36px_-18px_rgba(12,13,16,0.18)] transition-all duration-300 ${className}`}
      >
        <Link
          to={detailUrl}
          className="relative w-full sm:w-40 aspect-[4/5] rounded-[10px] overflow-hidden bg-[#EFEFF2] ring-1 ring-inset ring-black/[0.06] shrink-0"
        >
          <ProductImage
            src={primaryImg}
            fallbackSrcs={product.images?.slice(1)}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            className="w-full h-full object-cover object-top transition-transform duration-slow ease-editorial group-hover:scale-[1.04]"
          />
          {hasDiscount && (
            <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#0C0D10] text-white uppercase tracking-[0.04em]">
              -{discountPct}%
            </span>
          )}
        </Link>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                {product.brand || product.category || "StyleStore"}
                {activeColorName ? ` · ${activeColorName}` : ""}
              </span>
              {product.rating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink tabular-nums">
                  <Star className="w-3 h-3 fill-[#0A0A0A] text-[#0A0A0A]" aria-hidden="true" />
                  {Number(product.rating).toFixed(1)}
                </span>
              )}
            </div>
            <Link to={detailUrl} className="block mt-1 no-underline">
              <h3 className="text-base font-bold text-[#0A0A0A] group-hover:text-[#525252] transition-colors line-clamp-2 m-0">
                {product.name}
              </h3>
            </Link>
            {product.description && (
              <p className="text-sm text-ink-secondary mt-1.5 line-clamp-2 leading-relaxed">
                {product.description}
              </p>
            )}
            {colorSwatches.length > 0 && (
              <div className="flex items-center gap-1.5 mt-3">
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
                      className={`w-5 h-5 p-0.5 border bg-white cursor-pointer transition-all ${
                        isActive ? "border-[#0A0A0A]" : "border-[#D4D4D4] hover:border-[#0A0A0A]"
                      }`}
                    >
                      <span
                        className="block w-full h-full border border-black/10"
                        style={{ backgroundColor: sw.colorHex }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFEFEF]">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-mono font-bold text-[#0A0A0A] tabular-nums">
                {product.hasPriceRange ? `Từ ${formatVND(discountedPrice)}` : formatVND(discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs font-mono text-accent line-through tabular-nums">
                  {formatVND(compareAtPrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}
                aria-pressed={liked}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-[2px] border transition-colors shrink-0 cursor-pointer ${
                  liked
                    ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                    : "bg-white border-[#D4D4D4] text-[#0A0A0A] hover:border-[#0A0A0A]"
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
              </button>
              {onQuickView && (
                <button
                  type="button"
                  onClick={handleOpenQuickView}
                  aria-label={`Xem nhanh ${product.name}`}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-[2px] border border-[#D4D4D4] bg-white text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors shrink-0 cursor-pointer"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={(e) => handleQuickAdd(e)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-full text-xs font-bold uppercase tracking-[0.06em] whitespace-nowrap bg-[#0C0D10] text-white border border-[#0C0D10] hover:bg-[#23262E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    Thêm giỏ
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Flagship Grid Card (TRIONN Sculptural Rounded 4:5 Portrait + Inset Hairline + Frosted Quick-Add)
  return (
    <article
      className={`group flex flex-col h-full bg-transparent ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Sculptural Rounded 4:5 Studio Image Frame with 1px Inset Hairline */}
      <div className="relative aspect-[4/5] w-full rounded-2xl bg-[#EFEFF2] overflow-hidden ring-1 ring-inset ring-[#0C0D10]/[0.07] transition-shadow duration-300 group-hover:shadow-[0_18px_40px_-20px_rgba(12,13,16,0.28)]">
        <Link to={detailUrl} className="block w-full h-full" aria-label={product.name}>
          <ProductImage
            src={primaryImg}
            fallbackSrcs={product.images?.slice(1)}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className={`w-full h-full object-cover object-top transition-transform duration-slow ease-editorial ${
              selectedColorId !== null ? "ss-img-fade" : ""
            } ${
              isOutOfStock ? "opacity-65 grayscale-[30%]" : "group-hover:scale-[1.03]"
            }`}
          />
          {hovered && hasSecondary && !isOutOfStock && (
            <ProductImage
              src={secondaryImg}
              alt=""
              aria-hidden="true"
              className="hidden md:block absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-slow ease-editorial opacity-100"
            />
          )}
        </Link>

        {/* Top-Right Minimal Wishlist Heart */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          data-keep-round="true"
          aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Lưu ${product.name} vào yêu thích`}
          aria-pressed={liked}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 inline-flex items-center justify-center w-11 h-11 md:w-8 md:h-8 rounded-full border-0 transition-[transform,background-color,color] duration-150 touch-manipulation active:scale-90 cursor-pointer ${
            justLiked ? "ss-heart-pop" : ""
          } ${
            liked
              ? "bg-[#0A0A0A] text-white"
              : "bg-white/90 backdrop-blur-sm text-[#0A0A0A] hover:bg-white"
          }`}
        >
          <Heart className={`w-4 h-4 stroke-[1.8] ${liked ? "fill-current" : ""}`} aria-hidden="true" />
        </button>

        {/* Bottom-Left Crisp Pill Status Tag (lifts cleanly above Quick-Add bar on hover) */}
        <div
          className={`absolute left-3 flex flex-col items-start gap-1 pointer-events-none transition-all duration-200 bottom-3 ${
            hovered && !isOutOfStock ? "md:opacity-0" : "opacity-100"
          }`}
        >
          {isOutOfStock ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.06em] bg-[#0C0D10]/85 backdrop-blur-md text-white">
              Hết hàng
            </span>
          ) : hasDiscount ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-[0.04em] bg-[#C8102E] text-white shadow-sm">
              -{discountPct}%
            </span>
          ) : product.isNew ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.08em] bg-white/95 backdrop-blur-md text-[#0C0D10] ring-1 ring-black/10">
              Mới
            </span>
          ) : null}
        </div>

        {/* Desktop Hover Frosted Quick-Add Size Matrix */}
        {!isOutOfStock && (
          <div
            className={`hidden lg:flex flex-col gap-1.5 absolute inset-x-2 bottom-2 p-2.5 rounded-[4px] bg-white/[0.98] border border-[#0C0D10]/10 shadow-[0_12px_28px_-10px_rgba(12,13,16,0.22)] transition-[opacity,transform] duration-200 ease-editorial focus-within:opacity-100 focus-within:translate-y-0 focus-within:pointer-events-auto ${
              hovered || justAdded
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-3 pointer-events-none"
            }`}
          >
            {quickAddSizes.length > 0 ? (
              <>
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#525252]">
                    Thêm nhanh kích cỡ
                  </span>
                  {onQuickView && (
                    <button
                      type="button"
                      onClick={handleOpenQuickView}
                      aria-label={`Xem nhanh ${product.name}`}
                      className="inline-flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#0A0A0A] hover:text-accent bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" aria-hidden="true" />
                      <span>Xem</span>
                    </button>
                  )}
                </div>
                {(() => {
                  const getQuickLabel = (variant) => {
                    if (variant.sizeName) return String(variant.sizeName).trim();
                    if (variant.name?.includes("·")) return variant.name.split("·")[0].trim();
                    return String(variant.name || "").trim();
                  };
                  const hasLongLabels = quickAddSizes.some(
                    (variant) => getQuickLabel(variant).length > 5
                  );
                  return (
                    <div
                      className="grid gap-1.5"
                      style={{
                        gridTemplateColumns: hasLongLabels
                          ? "repeat(auto-fit, minmax(72px, 1fr))"
                          : "repeat(auto-fit, minmax(40px, 1fr))",
                      }}
                    >
                      {quickAddSizes.map((variant) => {
                        const soldOut = Number(variant.quantity) <= 0;
                        const vKey = String(variant.variantId || variant.productSizeId || variant.name);
                        const wasAdded = justAddedKey === vKey || justAddedKey === String(variant.productSizeId || variant.name);
                        const displayLabel = getQuickLabel(variant);
                        return (
                          <button
                            key={vKey}
                            type="button"
                            disabled={soldOut}
                            title={variant.name}
                            onClick={(e) => handleQuickAdd(e, variant)}
                            className={`w-full min-w-0 min-h-[30px] px-1.5 py-1 font-mono font-bold border rounded-[3px] transition-colors whitespace-nowrap truncate cursor-pointer ${
                              hasLongLabels ? "text-[11px] tracking-[-0.02em]" : "text-[12px]"
                            } ${
                              wasAdded
                                ? "bg-[var(--ss-success)] border-[var(--ss-success)] text-white"
                                : soldOut
                                  ? "bg-[#F5F5F5] border-[#EAEAEA] text-[#A3A3A3] line-through cursor-not-allowed"
                                  : "bg-white border-[#D4D4D4] text-[#0A0A0A] hover:bg-[#0A0A0A] hover:border-[#0A0A0A] hover:text-white"
                            }`}
                          >
                            {wasAdded ? "✓" : displayLabel}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => handleQuickAdd(e)}
                  className={`flex-1 h-9 rounded-[2px] text-[12.5px] font-bold uppercase tracking-[0.06em] border-0 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    justAdded
                      ? "bg-[var(--ss-success)] text-white"
                      : "bg-[#0A0A0A] text-white hover:bg-[#262626]"
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đã thêm</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Thêm giỏ</span>
                    </>
                  )}
                </button>
                {onQuickView && (
                  <button
                    type="button"
                    onClick={handleOpenQuickView}
                    aria-label={`Xem nhanh ${product.name}`}
                    className="w-9 h-9 rounded-[2px] border border-[#D4D4D4] bg-white text-[#0A0A0A] hover:border-[#0A0A0A] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Left-Aligned Minimal Metadata Stack — uniform row alignment across grids & carousels */}
      <div className="flex flex-col flex-1 pt-3 gap-1">
        {/* Color Swatches with Crisp Square Active State (reserved height keeps all rows locked) */}
        <div className="flex flex-wrap items-center gap-1 min-[380px]:gap-1.5 min-h-[24px] pb-1 overflow-hidden">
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
                className={`w-[22px] h-[22px] p-[2px] rounded-full border transition-colors cursor-pointer bg-white shrink-0 ${
                  isActive ? "border-[#0C0D10]" : "border-transparent hover:border-[#A1A6B3]"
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
            <span className="text-[12px] font-mono text-ink-muted pl-0.5">
              +{colorSwatches.length - 5}
            </span>
          )}
        </div>

        {/* Title + Inline Rating Baseline (reserved 2-line height keeps prices & CTAs aligned) */}
        <div className="flex items-start justify-between gap-2">
          <Link to={detailUrl} className="block min-w-0 flex-1 no-underline">
            <h3 className="text-[14.5px] sm:text-[15.5px] font-semibold text-[#0A0A0A] leading-snug line-clamp-2 min-h-[2.75em] group-hover:text-[#525252] transition-colors m-0">
              {product.name}
            </h3>
          </Link>
          {product.rating > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-[#0A0A0A] tabular-nums shrink-0 mt-0.5">
              <Star className="w-3.5 h-3.5 fill-[#0A0A0A] text-[#0A0A0A]" aria-hidden="true" />
              {Number(product.rating).toFixed(1)}
            </span>
          )}
        </div>

        {/* Brand / Category · Active Colorway Line */}
        <p className="text-[13.5px] text-[#525252] truncate min-h-[1.35em] m-0">
          {product.brand || product.category || "StyleStore"}
          {activeColorName ? ` · ${activeColorName}` : product.category && product.brand ? ` · ${product.category}` : ""}
        </p>

        {/* Price Row (top-aligned under brand line -> 0px price delta even when discounted price wraps on 320-390px) */}
        <div className="flex flex-wrap items-baseline content-start gap-x-2 gap-y-0.5 min-h-[2.6em] sm:min-h-[1.45em] pt-0.5">
          <span className="text-[13.5px] min-[380px]:text-[15px] sm:text-[16px] font-mono font-bold text-[#0A0A0A] ss-price leading-tight">
            {product.hasPriceRange ? `Từ ${formatVND(discountedPrice)}` : formatVND(discountedPrice)}
          </span>
          {hasDiscount && (
            <span className="text-[11.5px] min-[380px]:text-[13px] font-mono text-accent line-through ss-price">
              {formatVND(compareAtPrice)}
            </span>
          )}
        </div>

        {/* Bottom-pinned Mobile / Touch Clear 1-Tap Add Button */}
        <div className="mt-auto pt-1.5 lg:hidden flex items-stretch gap-1.5">
          {onQuickView && (
            <button
              type="button"
              onClick={handleOpenQuickView}
              aria-label={`Xem nhanh ${product.name}`}
              className="w-11 h-11 shrink-0 inline-flex items-center justify-center border border-[#0C0D10]/25 bg-white text-[#0C0D10] active:bg-[#EFEFF2] touch-manipulation cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => handleQuickAdd(e)}
            aria-label={
              isOutOfStock
                ? `${product.name} đã hết hàng`
                : `Thêm ${product.name} vào giỏ hàng`
            }
            className={`flex-1 min-w-0 min-h-[44px] px-2 min-[380px]:px-3 rounded-full border text-[11px] min-[380px]:text-[12px] font-bold uppercase tracking-[0.04em] min-[380px]:tracking-[0.06em] inline-flex items-center justify-center gap-1 min-[380px]:gap-1.5 whitespace-nowrap transition-[transform,background-color] duration-150 touch-manipulation active:scale-[0.98] cursor-pointer ${
              justAdded
                ? "bg-[var(--ss-success)] border-[var(--ss-success)] text-white"
                : isOutOfStock
                ? "bg-[#EFEFF2] border-[#E2E3E8] text-[#8B8F99] cursor-not-allowed"
                : "bg-[#0C0D10] border-[#0C0D10] text-white"
            }`}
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
});

ProductCard.displayName = "ProductCard";

export default ProductCard;
