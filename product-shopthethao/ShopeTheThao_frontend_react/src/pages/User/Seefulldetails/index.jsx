import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Minus,
  Plus,
  ShoppingBag,
  Heart,
  Truck,
  RotateCcw,
  ShieldCheck,
  Share2,
  CheckCircle2,
  XCircle,
  Send,
  MessageSquare,
  Star,
  Ruler,
  Headphones,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";
import {
  useShop,
  normalizeApiProduct,
  formatVND,
  getDiscountedPrice,
  getImagesForColor,
  compareByStockFirst,
} from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES, isValidProductId } from "constants/routeConstants";
import {
  Breadcrumb,
  ProductGallery,
  ProductCard,
  DetailSkeleton,
  ErrorState,
  Button,
  Badge,
  TextArea,
  Avatar,
  Modal,
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

const APPAREL_SIZE_GUIDE = [
  { size: "S", height: "1m58 – 1m66", weight: "50 – 58 kg", chest: "88 – 94 cm" },
  { size: "M", height: "1m65 – 1m72", weight: "58 – 66 kg", chest: "94 – 100 cm" },
  { size: "L", height: "1m70 – 1m78", weight: "66 – 75 kg", chest: "100 – 106 cm" },
  { size: "XL", height: "1m76 – 1m84", weight: "75 – 85 kg", chest: "106 – 112 cm" },
  { size: "XXL", height: "1m82 – 1m90", weight: "85 – 95 kg", chest: "112 – 120 cm" },
];

const SHOE_SIZE_GUIDE = [
  { eu: "38", footCm: "23.5 – 24.0 cm", us: "6" },
  { eu: "39", footCm: "24.1 – 24.5 cm", us: "6.5" },
  { eu: "40", footCm: "24.6 – 25.0 cm", us: "7" },
  { eu: "41", footCm: "25.1 – 25.8 cm", us: "8" },
  { eu: "42", footCm: "25.9 – 26.5 cm", us: "8.5" },
  { eu: "43", footCm: "26.6 – 27.2 cm", us: "9.5" },
  { eu: "44", footCm: "27.3 – 28.0 cm", us: "10" },
];

const getShortSizeLabel = (variant) => {
  const raw = String(variant?.sizeName || variant?.name || "").trim();
  if (!raw) return "";
  const parts = raw.split(/\s*[·•]\s*/);
  return parts[0]?.trim() || raw;
};

const Seefulldetails = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const {
    products,
    addToCart,
    isInWishlist,
    toggleWishlist,
    recordProductView,
  } = useShop();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("description");
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Real DB comments
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [commentRating, setCommentRating] = useState(5);
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const actionsRef = useRef(null);
  const tabsRef = useRef(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    if (!isValidProductId(productId)) {
      setProduct(null);
      setComments([]);
      setError("Đường dẫn sản phẩm không hợp lệ hoặc sản phẩm không tồn tại.");
      setLoading(false);
      return () => {
        active = false;
        controller.abort();
      };
    }

    const loadProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axiosClient.get(`/products/${productId}`, {
          signal: controller.signal,
        });
        if (!active) return;
        const normalized = normalizeApiProduct(res.data);
        if (normalized) {
          setProduct(normalized);
          const firstAvail =
            [...(normalized.sizeVariants || [])]
              .filter((v) => v.quantity > 0 && v.price > 0)
              .sort((a, b) => a.price - b.price)[0] ||
            normalized.sizeVariants?.find((v) => v.quantity > 0) ||
            normalized.sizeVariants?.[0] ||
            null;
          setSelectedVariant(firstAvail);
          setQuantity(1);
          recordProductView(normalized.id);
        } else {
          setError("Không tìm thấy sản phẩm yêu cầu.");
        }
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        const status = err?.response?.status;
        setError(
          status === 404
            ? "Sản phẩm không tồn tại hoặc đã ngừng kinh doanh."
            : getFriendlyApiError(err, CONNECTING_MESSAGE)
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    const loadComments = async () => {
      try {
        const res = await axiosClient.get(`/comment/product/${productId}`, {
          signal: controller.signal,
        });
        if (active && Array.isArray(res.data)) {
          setComments(res.data);
        }
      } catch {
        // Fallback to filtering /comment/get/all if product-scoped endpoint is unavailable
        try {
          const allRes = await axiosClient.get("/comment/get/all", {
            signal: controller.signal,
          });
          if (active && Array.isArray(allRes.data)) {
            setComments(
              allRes.data.filter(
                (c) => String(c.product?.id ?? c.productId) === String(productId)
              )
            );
          }
        } catch {
          if (active) setComments([]);
        }
      }
    };

    loadProduct();
    loadComments();

    return () => {
      active = false;
      controller.abort();
    };
  }, [productId, recordProductView]);

  // Sticky mobile purchase bar trigger
  useEffect(() => {
    const onScroll = () => {
      if (!actionsRef.current) return;
      const rect = actionsRef.current.getBoundingClientRect();
      setShowStickyBar(rect.bottom < 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const relatedProducts = useMemo(() => {
    if (!product || !products.length) return [];
    const sameCat = products
      .filter(
        (p) =>
          String(p.id) !== String(product.id) &&
          p.category === product.category &&
          p.status !== false
      )
      .sort(compareByStockFirst);
    if (sameCat.length >= 4) return sameCat.slice(0, 4);
    const others = products
      .filter(
        (p) =>
          String(p.id) !== String(product.id) &&
          p.category !== product.category &&
          p.status !== false
      )
      .sort(compareByStockFirst);
    return [...sameCat, ...others].slice(0, 4);
  }, [product, products]);

  const galleryImages = useMemo(
    () => getImagesForColor(product, selectedVariant?.colorId),
    [product, selectedVariant?.colorId]
  );

  const distinctColors = useMemo(() => {
    const vars = product?.sizeVariants || [];
    const map = new Map();
    vars.forEach((v) => {
      if (v.colorId !== null && v.colorId !== undefined) {
        const k = String(v.colorId);
        if (!map.has(k)) {
          map.set(k, {
            colorId: v.colorId,
            colorName: v.colorName || "Tiêu chuẩn",
            colorHex: v.colorHex || "#1f2937",
          });
        }
      }
    });
    return Array.from(map.values());
  }, [product?.sizeVariants]);

  const rootComments = useMemo(
    () => comments.filter((c) => !c.parentId),
    [comments]
  );

  const ratingStats = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    let total = 0;
    rootComments.forEach((c) => {
      const r = Math.round(Number(c.rating) || 0);
      if (r >= 1 && r <= 5) {
        counts[r] += 1;
        sum += r;
        total += 1;
      }
    });
    return {
      avg: total > 0 ? sum / total : 0,
      total,
      counts,
    };
  }, [rootComments]);

  if (loading) {
    return <DetailSkeleton />;
  }

  if (error || !product) {
    return (
      <div className="ss-container py-12">
        <ErrorState
          title="Không tìm thấy sản phẩm"
          description={error || "Sản phẩm này hiện không khả dụng."}
          onRetry={() => navigate("/products")}
          retryLabel="Quay lại cửa hàng"
        />
      </div>
    );
  }

  const variants = product.sizeVariants || [];
  const displayedVariants =
    distinctColors.length > 1 && selectedVariant?.colorId !== null && selectedVariant?.colorId !== undefined
      ? variants.filter((v) => String(v.colorId) === String(selectedVariant.colorId))
      : variants;
  const hasLongSizeLabels = displayedVariants.some((v) => getShortSizeLabel(v).length > 6);
  const singleColorInfo =
    distinctColors.length === 1
      ? distinctColors[0]
      : selectedVariant?.colorName
        ? {
            colorName: selectedVariant.colorName,
            colorHex: selectedVariant.colorHex || "#1f2937",
          }
        : null;
  const activeStock = selectedVariant
    ? Number(selectedVariant.quantity ?? 0)
    : Number(product.stock ?? product.quantity ?? 0);
  const activePrice =
    selectedVariant?.price > 0
      ? selectedVariant.price
      : getDiscountedPrice(product);
  const activeCompareAt =
    selectedVariant?.compareAtPrice > activePrice
      ? selectedVariant.compareAtPrice
      : Number(product.compareAtPrice) > activePrice
      ? Number(product.compareAtPrice)
      : 0;
  const activeDiscountPct =
    activeCompareAt > activePrice
      ? Math.round(((activeCompareAt - activePrice) / activeCompareAt) * 100)
      : 0;
  const hasDiscount = activeCompareAt > activePrice && activeDiscountPct > 0;
  const activeSku = selectedVariant?.sku || product.sku;
  const isOutOfStock = activeStock <= 0 || product.status === false;
  const liked = isInWishlist(product.id);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, {
      quantity,
      variantId: selectedVariant?.variantId ?? selectedVariant?.productSizeId,
      sizeId: selectedVariant?.sizeId,
      colorId: selectedVariant?.colorId,
      selectedSize: selectedVariant?.name,
    });
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const ok = addToCart(product, {
      quantity,
      variantId: selectedVariant?.variantId ?? selectedVariant?.productSizeId,
      sizeId: selectedVariant?.sizeId,
      colorId: selectedVariant?.colorId,
      selectedSize: selectedVariant?.name,
      silent: true,
    });
    if (ok) navigate(ROUTES.USER.CHECKOUT);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        message.success("Đã sao chép liên kết sản phẩm.");
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate(ROUTES.AUTH.LOGIN, { state: { from: window.location.pathname } });
      return;
    }
    if (!commentText.trim() || commentText.trim().length < 4) {
      message.warning("Vui lòng nhập nội dung nhận xét ít nhất 4 ký tự.");
      return;
    }
    setCommentSubmitting(true);
    try {
      const res = await axiosClient.post("/comment", {
        productId: Number(product.id),
        content: commentText.trim(),
        rating: commentRating,
      });
      setComments((prev) => [res.data, ...prev]);
      setCommentText("");
      setCommentRating(5);
      message.success("Đã gửi nhận xét của bạn.");
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể gửi nhận xét lúc này."
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  const jumpToReviews = () => {
    setActiveTab("reviews");
    requestAnimationFrame(() => {
      tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <div className="bg-white pb-28 lg:pb-16">
      {/* Crisp Minimal Breadcrumb Strip */}
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="ss-container">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Sản phẩm", to: "/products" },
              {
                label: product.category,
                to: `/products?category=${encodeURIComponent(product.category)}`,
              },
              { label: product.name },
            ]}
          />
        </div>
      </div>

      {/* Main Product Section */}
      <section className="ss-container pt-5 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery Stage (Left Vertical Thumbnails on Desktop / Swipe + Horizontal Strip on Mobile) */}
          <div className="lg:col-span-7">
            <ProductGallery images={galleryImages} productName={product.name} />
          </div>

          {/* Flat Architectural Sticky Buy Box */}
          <div className="lg:col-span-5 lg:sticky lg:top-[84px] flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E5E5]">
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#525252]">
                  {product.brand || "StyleStore"} · {product.category}
                </span>
                <span className="text-[#D4D4D4]">/</span>
                <span className="text-[11.5px] font-mono text-[#71717A]">
                  SKU: {activeSku}
                </span>
              </div>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Chia sẻ sản phẩm"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-bold uppercase tracking-[0.06em] text-[#525252] hover:text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chia sẻ</span>
              </button>
            </div>

            <div>
              <h1 className="ss-athletic-heading text-[1.45rem] xs:text-[1.6rem] sm:text-[2.2rem] lg:text-[2.5rem] font-extrabold text-[#0A0A0A] leading-[1.12] sm:leading-[1.02] m-0">
                {product.name}
              </h1>

              {/* Inline Rating Jump Link */}
              {ratingStats.total > 0 && (
                <button
                  type="button"
                  onClick={jumpToReviews}
                  className="inline-flex items-center gap-1.5 mt-2 bg-transparent border-0 p-0 cursor-pointer group"
                >
                  <span className="inline-flex items-center gap-0.5 text-[#0A0A0A]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= Math.round(ratingStats.avg)
                            ? "fill-[#0A0A0A] text-[#0A0A0A]"
                            : "text-[#D4D4D4]"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  <span className="text-xs font-mono font-bold text-[#0A0A0A] tabular-nums">
                    {ratingStats.avg.toFixed(1)}
                  </span>
                  <span className="text-xs text-[#525252] group-hover:text-[#0A0A0A] transition-colors">
                    ({ratingStats.total} đánh giá)
                  </span>
                </button>
              )}
            </div>

            {/* Price & Stock */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E5E5]">
              <div className="flex flex-wrap items-baseline gap-2 sm:gap-2.5">
                <span className="text-[1.35rem] sm:text-[1.75rem] font-mono font-extrabold text-[#0A0A0A] tabular-nums">
                  {formatVND(activePrice)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-xs sm:text-sm font-mono text-[#71717A] line-through tabular-nums">
                      {formatVND(activeCompareAt)}
                    </span>
                    <span className="px-2 py-0.5 rounded-[2px] bg-[#C8102E] text-white text-[11px] font-mono font-bold tracking-[0.04em]">
                      -{activeDiscountPct}%
                    </span>
                  </>
                )}
              </div>

              <div className="text-[11.5px] sm:text-[12.5px] font-bold uppercase tracking-[0.05em] whitespace-nowrap">
                {isOutOfStock ? (
                  <span className="inline-flex items-center gap-1 text-[#C8102E]">
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Hết hàng
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#0A0A0A]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    Còn {activeStock} SP
                  </span>
                )}
              </div>
            </div>

            {/* Color Swatches Row (Gymshark Square Double-Border Style) */}
            {distinctColors.length > 1 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12.5px] font-bold uppercase tracking-[0.12em] text-[#525252]">
                    Màu sắc
                  </span>
                  {selectedVariant?.colorName && (
                    <span className="text-xs font-bold text-[#0A0A0A]">
                      {selectedVariant.colorName}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {distinctColors.map((col) => {
                    const isActive =
                      String(selectedVariant?.colorId) === String(col.colorId);
                    return (
                      <button
                        key={col.colorId}
                        type="button"
                        onClick={() => {
                          const currentSize = getShortSizeLabel(selectedVariant);
                          const match =
                            variants.find(
                              (v) =>
                                String(v.colorId) === String(col.colorId) &&
                                getShortSizeLabel(v) === currentSize &&
                                v.quantity > 0
                            ) ||
                            variants.find(
                              (v) =>
                                String(v.colorId) === String(col.colorId) &&
                                v.quantity > 0
                            ) ||
                            variants.find(
                              (v) => String(v.colorId) === String(col.colorId)
                            );
                          if (match) {
                            setSelectedVariant(match);
                            setQuantity(1);
                          }
                        }}
                        aria-label={`Chọn màu ${col.colorName}`}
                        aria-pressed={isActive}
                        className={`inline-flex items-center gap-2 px-3 min-h-[42px] rounded-[2px] border text-[12.5px] font-bold uppercase tracking-[0.04em] transition-colors cursor-pointer ${
                          isActive
                            ? "border-[#0A0A0A] bg-[#F5F5F5] text-[#0A0A0A] ring-1 ring-[#0A0A0A] ring-offset-1"
                            : "border-[#D4D4D4] bg-white text-[#525252] hover:border-[#0A0A0A]"
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-[1px] border border-black/20 shrink-0"
                          style={{ backgroundColor: col.colorHex }}
                          aria-hidden="true"
                        />
                        <span>{col.colorName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Compact Responsive Size Matrix + Size Guide */}
            {displayedVariants.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[0.1em] text-[#525252] shrink-0">
                    Chọn kích cỡ
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] border border-[#E5E5E5] text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.05em] text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-[#F5F5F5] bg-white cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                  >
                    <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bảng size</span>
                  </button>
                </div>

                {(singleColorInfo || selectedVariant) && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#525252] mb-2.5">
                    {distinctColors.length <= 1 && singleColorInfo?.colorName && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#0A0A0A]">
                        <span
                          className="w-3 h-3 rounded-[2px] border border-black/20 shrink-0"
                          style={{ backgroundColor: singleColorInfo.colorHex || "#1f2937" }}
                          aria-hidden="true"
                        />
                        <span>{singleColorInfo.colorName}</span>
                      </span>
                    )}
                    {selectedVariant && (
                      <span className="font-mono text-[#0A0A0A]">
                        {distinctColors.length <= 1 && singleColorInfo?.colorName ? "· " : ""}
                        Size <strong>{getShortSizeLabel(selectedVariant)}</strong>{" "}
                        <span className="text-[#525252]">(còn {selectedVariant.quantity})</span>
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={
                    hasLongSizeLabels
                      ? "flex flex-wrap gap-2"
                      : "grid grid-cols-4 sm:grid-cols-5 gap-2"
                  }
                  role="radiogroup"
                  aria-label="Chọn kích cỡ sản phẩm"
                >
                  {displayedVariants.map((variant) => {
                    const isSelected =
                      selectedVariant?.variantId && variant.variantId
                        ? selectedVariant.variantId === variant.variantId
                        : selectedVariant?.productSizeId && variant.productSizeId
                          ? selectedVariant.productSizeId === variant.productSizeId
                          : selectedVariant?.name === variant.name;
                    const soldOut = variant.quantity <= 0;
                    const shortLabel = getShortSizeLabel(variant);
                    return (
                      <button
                        key={variant.productSizeId || variant.name}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={soldOut}
                        title={variant.name}
                        onClick={() => {
                          setSelectedVariant(variant);
                          setQuantity(1);
                        }}
                        className={[
                          "inline-flex items-center justify-center min-h-[44px] sm:min-h-[46px] px-2 sm:px-3 rounded-md text-[13px] sm:text-[13.5px] font-mono font-bold border whitespace-nowrap transition-colors duration-fast cursor-pointer",
                          hasLongSizeLabels ? "px-3.5" : "w-full",
                          isSelected
                            ? "bg-[#0A0A0A] text-white border-[#0A0A0A] shadow-sm"
                            : soldOut
                              ? "bg-[#F5F5F5] text-[#A1A1AA] border-[#E5E5E5] line-through cursor-not-allowed"
                              : "bg-white text-[#0A0A0A] border-[#D4D4D4] hover:border-[#0A0A0A]",
                        ].join(" ")}
                      >
                        <span>{shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Qty Stepper + Full-Width Add to Bag + Wishlist + Buy Now */}
            <div ref={actionsRef} className="flex flex-col gap-2.5 pt-1">
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="inline-flex items-center border border-[#D4D4D4] rounded-[2px] bg-white h-[48px] sm:h-[52px] shrink-0">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                    className="w-10 h-full inline-flex items-center justify-center text-[#0A0A0A] hover:bg-[#F5F5F5] disabled:opacity-30 bg-transparent border-0 transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-8 sm:w-9 text-center text-[13.5px] sm:text-sm font-mono font-bold tabular-nums select-none">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= Math.max(1, activeStock)}
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
                    }
                    aria-label="Tăng số lượng"
                    className="w-10 h-full inline-flex items-center justify-center text-[#0A0A0A] hover:bg-[#F5F5F5] disabled:opacity-30 bg-transparent border-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  leftIcon={<ShoppingBag className="w-4 h-4 shrink-0" />}
                  className="order-3 sm:order-2 w-full sm:w-auto flex-1 min-w-0 !h-[48px] sm:!h-[52px] !px-4 sm:!px-5 !text-[13px] sm:!text-[14px] !rounded-[2px] !bg-[#0A0A0A] !text-white hover:!bg-[#262626] uppercase tracking-[0.06em] sm:tracking-[0.08em] font-bold whitespace-nowrap"
                >
                  {isOutOfStock ? "Tạm hết hàng" : "Thêm vào giỏ"}
                </Button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label={liked ? "Bỏ yêu thích sản phẩm" : "Lưu vào yêu thích"}
                  aria-pressed={liked}
                  className={`order-2 sm:order-3 ml-auto sm:ml-0 w-[48px] h-[48px] sm:w-[52px] sm:h-[52px] rounded-[2px] border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    liked
                      ? "bg-[#C8102E] border-[#C8102E] text-white"
                      : "bg-white border-[#D4D4D4] text-[#0A0A0A] hover:border-[#0A0A0A]"
                  }`}
                >
                  <Heart
                    className={`w-[18px] h-[18px] sm:w-5 sm:h-5 ${liked ? "fill-current" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <Button
                variant="secondary"
                size="lg"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="!h-[48px] !rounded-[2px] !border-[#0A0A0A] !text-[#0A0A0A] hover:!bg-[#0A0A0A] hover:!text-white uppercase tracking-[0.08em] font-bold"
              >
                Mua ngay
              </Button>
            </div>

            {/* Subtle Info Callout Strip */}
            <div className="bg-[#F5F5F5] px-4 py-3 text-xs text-[#525252] flex items-center gap-2.5 border-l-2 border-[#0A0A0A]">
              <Truck className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
              <span>
                Freeship tự động cho đơn từ <strong className="text-[#0A0A0A]">500.000₫</strong> · Giao nhanh 1–4 ngày toàn quốc.
              </span>
            </div>

            {/* 4-Pillar Trust Strip */}
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 pt-3 border-t border-[#E5E5E5] text-[13.5px] text-[#525252]">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
                <span>Đổi size 30 ngày</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
                <span>Chính hãng 100%</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
                <span>COD toàn quốc</span>
              </div>
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#0A0A0A] shrink-0" aria-hidden="true" />
                <span>Hỗ trợ 1900 6868</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            FLAT ARCHITECTURAL TABS (DESCRIPTION, SPECS, SHIPPING, REVIEWS)
           ================================================================ */}
        <div ref={tabsRef} className="mt-14 pt-2 border-t border-[#E5E5E5]">
          <div
            role="tablist"
            aria-label="Thông tin chi tiết sản phẩm"
            className="flex overflow-x-auto ss-no-scrollbar border-b border-[#E5E5E5] gap-4 sm:gap-9 pr-4"
          >
            {[
              { id: "description", label: "Mô tả sản phẩm" },
              { id: "specs", label: "Thông số & Kích cỡ" },
              { id: "policy", label: "Vận chuyển & Đổi trả" },
              { id: "reviews", label: `Đánh giá (${rootComments.length})` },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-4 text-[11px] sm:text-[13.5px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.08em] whitespace-nowrap shrink-0 border-0 bg-transparent cursor-pointer transition-colors ${
                    active ? "text-[#0A0A0A]" : "text-[#71717A] hover:text-[#0A0A0A]"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="pdp-tab-underline"
                      transition={{ type: "spring", stiffness: 520, damping: 38 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0A0A0A]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="py-8">
            {activeTab === "description" && (
              <div className="max-w-3xl flex flex-col gap-4 text-sm sm:text-base text-ink-secondary leading-relaxed">
                <p>
                  {product.description ||
                    "Sản phẩm thể thao chính hãng tại StyleStore, được kiểm định chất lượng và tối ưu sự thoải mái trong vận động hàng ngày."}
                </p>
                {product.attributes?.length > 0 && (
                  <div className="pt-2">
                    <h3 className="text-sm font-bold text-ink mb-2">
                      Đặc điểm nổi bật
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {product.attributes.map((attr, idx) => (
                        <Badge key={idx} tone="neutral">
                          {typeof attr === "string"
                            ? attr
                            : attr?.label || attr?.name || attr?.productAttribute?.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "specs" && (
              <div className="max-w-2xl overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <tbody className="divide-y divide-line-subtle">
                    <tr>
                      <th className="py-3 pr-6 text-left font-semibold text-ink-secondary w-44">
                        Mã sản phẩm
                      </th>
                      <td className="py-3 font-mono text-ink">{product.sku}</td>
                    </tr>
                    <tr>
                      <th className="py-3 pr-6 text-left font-semibold text-ink-secondary">
                        Danh mục
                      </th>
                      <td className="py-3 text-ink">{product.category}</td>
                    </tr>
                    <tr>
                      <th className="py-3 pr-6 text-left font-semibold text-ink-secondary">
                        Thương hiệu
                      </th>
                      <td className="py-3 text-ink">{product.brand || "StyleStore"}</td>
                    </tr>
                    <tr>
                      <th className="py-3 pr-6 text-left font-semibold text-ink-secondary">
                        Kích cỡ phân phối
                      </th>
                      <td className="py-3 font-mono text-ink">
                        {variants.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {Array.from(
                              new Set(
                                variants
                                  .map((v) => getShortSizeLabel(v))
                                  .filter(Boolean)
                              )
                            ).map((sizeLabel) => (
                              <span
                                key={sizeLabel}
                                className="inline-flex items-center px-2 py-0.5 rounded-[3px] bg-[#F5F5F5] border border-[#E5E5E5] text-xs font-mono font-semibold text-ink"
                              >
                                {sizeLabel}
                              </span>
                            ))}
                          </div>
                        ) : (
                          "Tiêu chuẩn"
                        )}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-3 pr-6 text-left font-semibold text-ink-secondary">
                        Tổng tồn kho
                      </th>
                      <td className="py-3 font-mono text-ink tabular-nums">
                        {product.stock} sản phẩm
                      </td>
                    </tr>
                    {product.attributes?.map((attr, idx) => (
                      <tr key={`attr-${attr.name || idx}-${idx}`}>
                        <th className="py-3 pr-6 text-left font-semibold text-ink-secondary">
                          {attr.name || "Thông số"}
                        </th>
                        <td className="py-3 text-ink">{attr.value || attr.label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "policy" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl text-sm text-ink-secondary leading-relaxed">
                <div className="p-5 rounded-md bg-canvas border border-line-subtle">
                  <h3 className="text-base font-display font-bold text-ink mb-2">
                    Chính sách vận chuyển
                  </h3>
                  <ul className="flex flex-col gap-2 list-disc pl-5">
                    <li>Miễn phí giao hàng toàn quốc cho đơn từ 500.000₫.</li>
                    <li>Phí tiêu chuẩn 30.000₫ cho đơn dưới 500.000₫.</li>
                    <li>Nội thành TP.HCM & Hà Nội: 1–2 ngày làm việc. Tỉnh thành khác: 2–4 ngày.</li>
                  </ul>
                </div>
                <div className="p-5 rounded-md bg-canvas border border-line-subtle">
                  <h3 className="text-base font-display font-bold text-ink mb-2">
                    Chính sách đổi trả
                  </h3>
                  <ul className="flex flex-col gap-2 list-disc pl-5">
                    <li>Hỗ trợ đổi size hoặc hoàn trả trong vòng 30 ngày kể từ ngày nhận hàng.</li>
                    <li>Sản phẩm còn nguyên tem mác, chưa qua sử dụng và còn hóa đơn điện tử.</li>
                    <li>Miễn phí đổi mới 1–1 nếu phát sinh lỗi sản xuất.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="max-w-4xl flex flex-col gap-8">
                {/* Real DB Ratings Histogram (Gymshark Reviews Breakdown) */}
                {ratingStats.total > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 p-5 bg-[#F5F5F5] border border-[#E5E5E5]">
                    <div className="sm:col-span-4 flex flex-col items-start sm:items-center justify-center sm:border-r border-[#E5E5E5] sm:pr-6">
                      <span className="ss-athletic-heading text-5xl font-extrabold text-[#0A0A0A] leading-none tabular-nums">
                        {ratingStats.avg.toFixed(1)}
                      </span>
                      <div className="flex items-center gap-0.5 mt-2">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= Math.round(ratingStats.avg)
                                ? "fill-[#0A0A0A] text-[#0A0A0A]"
                                : "text-[#D4D4D4]"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="text-[12.5px] font-mono uppercase tracking-[0.06em] text-[#525252] mt-1.5 tabular-nums">
                        {ratingStats.total} đánh giá
                      </span>
                    </div>
                    <div className="sm:col-span-8 flex flex-col gap-2 justify-center">
                      {[5, 4, 3, 2, 1].map((starVal) => {
                        const count = ratingStats.counts[starVal] || 0;
                        const pct = ratingStats.total
                          ? Math.round((count / ratingStats.total) * 100)
                          : 0;
                        return (
                          <div key={starVal} className="flex items-center gap-3 text-xs font-mono">
                            <span className="w-8 text-[#0A0A0A] font-bold tabular-nums">
                              {starVal} ★
                            </span>
                            <div className="flex-1 h-1.5 bg-[#E5E5E5] overflow-hidden">
                              <div
                                className="h-full bg-[#0A0A0A] transition-all duration-base"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="w-8 text-right text-[#71717A] tabular-nums">
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Comment composer */}
                <form onSubmit={handlePostComment} className="flex flex-col gap-3 p-5 bg-white border border-[#E5E5E5]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-[0.05em] text-ink-secondary">
                      Mức độ hài lòng
                    </span>
                    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Chọn số sao đánh giá">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setCommentRating(star)}
                          aria-label={`${star} sao`}
                          className="p-1 bg-transparent border-0 text-amber-500 hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= commentRating ? "fill-amber-500 text-amber-500" : "text-line-strong"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <TextArea
                    label="Viết nhận xét về sản phẩm"
                    rows={3}
                    placeholder={
                      isAuthenticated
                        ? "Chia sẻ cảm nhận thực tế về chất liệu, kích cỡ hoặc trải nghiệm sử dụng..."
                        : "Đăng nhập để gửi nhận xét của bạn về sản phẩm này..."
                    }
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      loading={commentSubmitting}
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                    >
                      {isAuthenticated ? "Gửi nhận xét" : "Đăng nhập để bình luận"}
                    </Button>
                  </div>
                </form>

                {/* Real DB Comments List (grouped with official StyleStore replies) */}
                {(() => {
                  const repliesByParent = new Map();
                  const rootComments = [];
                  comments.forEach((item) => {
                    if (item.parentId) {
                      const list = repliesByParent.get(item.parentId) || [];
                      list.push(item);
                      repliesByParent.set(item.parentId, list);
                    } else {
                      rootComments.push(item);
                    }
                  });

                  if (rootComments.length === 0) {
                    return (
                      <div className="py-8 text-center text-ink-muted flex flex-col items-center gap-2">
                        <MessageSquare className="w-6 h-6 opacity-60" aria-hidden="true" />
                        <p className="text-sm">Chưa có nhận xét nào cho sản phẩm này.</p>
                      </div>
                    );
                  }

                  return (
                    <ul className="flex flex-col divide-y divide-line-subtle">
                      {rootComments.map((c) => {
                        const authorName =
                          c.account?.fullname || c.userFullname || c.account?.id || "Khách hàng";
                        const replies = (repliesByParent.get(c.id) || []).sort(
                          (a, b) => a.id - b.id
                        );
                        return (
                          <li key={c.id} className="py-4 flex items-start gap-3.5">
                            <Avatar
                              src={c.account?.image}
                              name={authorName}
                              size="sm"
                              className="bg-brand text-ink-inverse border-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-ink">
                                    {authorName}
                                  </span>
                                  {c.rating > 0 && (
                                    <span className="inline-flex items-center gap-0.5 text-xs font-mono text-amber-600">
                                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                                      {c.rating}/5
                                    </span>
                                  )}
                                </div>
                                {c.createdAt && (
                                  <span className="text-xs font-mono text-ink-muted">
                                    {new Date(c.createdAt).toLocaleDateString("vi-VN")}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-ink-secondary mt-1 leading-relaxed">
                                {c.content}
                              </p>

                              {/* Official StyleStore Replies */}
                              {replies.length > 0 && (
                                <div className="mt-3 pl-3.5 border-l-2 border-[#0A0A0A] flex flex-col gap-2">
                                  {replies.map((reply) => (
                                    <div
                                      key={reply.id}
                                      className="p-3.5 bg-[#F5F5F5] border border-[#E5E5E5]"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] bg-[#0A0A0A] text-white text-[11.5px] font-bold uppercase tracking-[0.06em]">
                                          <ShieldCheck className="w-3 h-3 shrink-0 text-white" aria-hidden="true" />
                                          <span>StyleStore</span>
                                        </span>
                                        {reply.createdAt && (
                                          <span className="text-[12.5px] font-mono text-ink-muted">
                                            {new Date(reply.createdAt).toLocaleDateString("vi-VN")}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-sm text-ink-secondary leading-relaxed m-0 whitespace-pre-line">
                                        {reply.content}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* ================================================================
            RELATED PRODUCTS
           ================================================================ */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 pt-12 border-t border-[#E5E5E5]">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-[11.5px] font-mono uppercase tracking-[0.18em] text-[#525252] font-bold m-0">
                  Gợi ý tương tự
                </p>
                <h2 className="ss-athletic-heading text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] mt-1 m-0 leading-none">
                  Sản Phẩm Liên Quan
                </h2>
              </div>
              <Link
                to={`/products?category=${encodeURIComponent(product.category)}`}
                className="ss-link-underline text-[13.5px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A] no-underline"
              >
                Xem cùng danh mục
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {relatedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </section>
        )}
      </section>

      {/* Sticky Mobile Purchase Bar */}
      {showStickyBar && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-header bg-white/95 backdrop-blur-lg border-t border-[#0A0A0A]/15 px-3 sm:px-5 pt-2.5 ss-safe-bottom">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] sm:text-[12.5px] text-[#525252] truncate m-0">
                {product.name}
                {selectedVariant ? ` · ${getShortSizeLabel(selectedVariant)}` : ""}
              </p>
              <p className="text-[13.5px] sm:text-sm font-mono font-extrabold text-[#0A0A0A] ss-price m-0 truncate">
                {formatVND(activePrice)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                aria-label="Thêm vào giỏ hàng"
                className="!px-2.5 sm:!px-3 !min-h-[44px] !min-w-[44px] !rounded-[2px] !border-[#0A0A0A] !text-[#0A0A0A] whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden min-[380px]:inline ml-1.5">Thêm giỏ</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="!px-3.5 sm:!px-4 !min-h-[44px] !rounded-[2px] !bg-[#0A0A0A] !text-white font-bold uppercase tracking-[0.04em] whitespace-nowrap"
              >
                Mua ngay
              </Button>
            </div>
          </div>
        </div>
      )}

      <QuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />

      {/* Interactive Size Guide Modal (ICONDENIM-inspired) */}
      <Modal
        open={sizeGuideOpen}
        theme="store"
        onClose={() => setSizeGuideOpen(false)}
        title="Hướng dẫn chọn kích cỡ chuẩn StyleStore"
        description="Tham khảo bảng quy đổi theo chiều cao, cân nặng (Quần áo) hoặc chiều dài bàn chân (Giày thể thao)."
        size="lg"
      >
        <div className="flex flex-col gap-6">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-[0.1em] text-ink mb-2.5">
              1. Bảng size Áo & Quần thể thao
            </h3>
            <div className="overflow-x-auto border border-line rounded-sm">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-surface-subtle text-ink-secondary font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Chiều cao</th>
                    <th className="py-2.5 px-3">Cân nặng</th>
                    <th className="py-2.5 px-3">Vòng ngực</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {APPAREL_SIZE_GUIDE.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 px-3 font-mono font-bold text-ink">{row.size}</td>
                      <td className="py-2.5 px-3 text-ink-secondary">{row.height}</td>
                      <td className="py-2.5 px-3 text-ink-secondary">{row.weight}</td>
                      <td className="py-2.5 px-3 font-mono text-ink-secondary">{row.chest}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-[0.1em] text-ink mb-2.5">
              2. Bảng size Giày thể thao (EU / US)
            </h3>
            <div className="overflow-x-auto border border-line rounded-sm">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-surface-subtle text-ink-secondary font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Size EU</th>
                    <th className="py-2.5 px-3">Chiều dài bàn chân</th>
                    <th className="py-2.5 px-3">Quy đổi US</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {SHOE_SIZE_GUIDE.map((row) => (
                    <tr key={row.eu}>
                      <td className="py-2.5 px-3 font-mono font-bold text-ink">{row.eu}</td>
                      <td className="py-2.5 px-3 font-mono text-ink-secondary">{row.footCm}</td>
                      <td className="py-2.5 px-3 font-mono text-ink-secondary">{row.us}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-ink-muted m-0">
            Mẹo: Nếu số đo của bạn nằm giữa hai size, hãy chọn size lớn hơn cho form thoải mái khi tập luyện — StyleStore hỗ trợ đổi size tận nhà miễn phí trong 30 ngày.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default Seefulldetails;
