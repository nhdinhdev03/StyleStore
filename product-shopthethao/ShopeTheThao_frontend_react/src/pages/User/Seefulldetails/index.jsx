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
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import {
  useShop,
  normalizeApiProduct,
  formatVND,
  getDiscountedPrice,
  getImagesForColor,
} from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES } from "constants/routeConstants";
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

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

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
            : "Không thể tải thông tin sản phẩm từ máy chủ. Vui lòng thử lại."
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
    const sameCat = products.filter(
      (p) =>
        String(p.id) !== String(product.id) &&
        p.category === product.category &&
        p.status !== false
    );
    if (sameCat.length >= 4) return sameCat.slice(0, 4);
    const others = products.filter(
      (p) =>
        String(p.id) !== String(product.id) &&
        p.category !== product.category &&
        p.status !== false
    );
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

  return (
    <div className="bg-canvas pb-24 lg:pb-16">
      {/* Breadcrumb Strip */}
      <div className="bg-surface border-b border-line-subtle">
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
      <section className="ss-container pt-6 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7">
            <ProductGallery images={galleryImages} productName={product.name} />
          </div>

          {/* Purchase Panel */}
          <div className="lg:col-span-5 lg:sticky lg:top-[88px] flex flex-col gap-5 bg-white border border-[#0B1324]/[0.08] rounded-2xl p-5 sm:p-7 shadow-[0_14px_38px_-18px_rgba(11,19,36,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="neutral">{product.category}</Badge>
                <span className="text-xs font-mono text-ink-muted">
                  SKU: {activeSku}
                </span>
              </div>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Chia sẻ sản phẩm"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink bg-transparent border-0"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Chia sẻ</span>
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                {product.brand || "StyleStore"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1 leading-tight">
                {product.name}
              </h1>
            </div>

            {/* Price & Stock */}
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-line-subtle">
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-ink tabular-nums">
                  {formatVND(activePrice)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-sm font-mono text-ink-muted line-through tabular-nums">
                      {formatVND(activeCompareAt)}
                    </span>
                    <Badge tone="accent" size="xs">
                      -{activeDiscountPct}%
                    </Badge>
                  </>
                )}
              </div>

              <div className="text-xs font-semibold">
                {isOutOfStock ? (
                  <span className="inline-flex items-center gap-1 text-[var(--ss-danger)]">
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Hết hàng
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[var(--ss-success)]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Còn {activeStock} sản phẩm
                  </span>
                )}
              </div>
            </div>

            {/* Color Swatches Row (when multiple colors exist) */}
            {distinctColors.length > 1 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    Màu sắc
                  </span>
                  {selectedVariant?.colorName && (
                    <span className="text-xs font-semibold text-ink">
                      {selectedVariant.colorName}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {distinctColors.map((col) => {
                    const isActive =
                      String(selectedVariant?.colorId) === String(col.colorId);
                    return (
                      <button
                        key={col.colorId}
                        type="button"
                        onClick={() => {
                          const match =
                            variants.find(
                              (v) =>
                                String(v.colorId) === String(col.colorId) &&
                                v.name === selectedVariant?.name &&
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
                        className={`inline-flex items-center gap-2 px-3 min-h-[38px] rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? "border-brand bg-brand-soft text-ink ring-1 ring-brand/25"
                            : "border-line bg-surface text-ink-secondary hover:border-brand"
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/20 shrink-0"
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

            {/* Size Variant Selector + Size Guide Trigger */}
            {variants.length > 0 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    Chọn kích cỡ
                    {selectedVariant && (
                      <span className="ml-2 font-mono font-normal text-ink-muted normal-case">
                        · {selectedVariant.name} (còn {selectedVariant.quantity})
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-ink underline underline-offset-4 hover:text-accent bg-transparent border-0 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hướng dẫn chọn size</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Chọn kích cỡ sản phẩm">
                  {variants.map((variant) => {
                    const isSelected =
                      (selectedVariant?.productSizeId &&
                        selectedVariant.productSizeId === variant.productSizeId) ||
                      selectedVariant?.name === variant.name;
                    const soldOut = variant.quantity <= 0;
                    return (
                      <button
                        key={variant.productSizeId || variant.name}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={soldOut}
                        onClick={() => {
                          setSelectedVariant(variant);
                          setQuantity(1);
                        }}
                        className={[
                          "inline-flex items-center justify-center gap-2 min-w-[50px] min-h-[42px] sm:min-h-[44px] px-3.5 rounded-[10px] text-xs sm:text-sm font-mono font-semibold border whitespace-nowrap transition-all duration-fast cursor-pointer",
                          isSelected
                            ? "bg-[#0B1324] text-white border-[#0B1324] shadow-[0_6px_16px_-6px_rgba(11,19,36,0.45)]"
                            : soldOut
                            ? "bg-surface-subtle text-ink-muted border-line-subtle line-through opacity-50 cursor-not-allowed"
                            : "bg-white text-ink border-[#CBD5E1] hover:border-[#0B1324]",
                        ].join(" ")}
                      >
                        {variant.colorHex && (
                          <span
                            className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: variant.colorHex }}
                            aria-hidden="true"
                          />
                        )}
                        <span>{variant.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Responsive Quantity + Add-to-Cart + Wishlist + Buy-Now (zero text wrapping across 320px–2560px) */}
            <div ref={actionsRef} className="flex flex-col gap-3 pt-1">
              <div className="flex flex-wrap md:flex-nowrap lg:flex-wrap xl:flex-nowrap items-center gap-2.5 sm:gap-3">
                {/* Quantity Stepper */}
                <div className="order-1 inline-flex items-center border border-[#CBD5E1] rounded-[12px] bg-white h-[48px] sm:h-[50px] shrink-0 overflow-hidden">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                    className="w-10 sm:w-11 h-full inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-35 bg-transparent border-0 transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-9 sm:w-10 text-center text-sm font-mono font-bold tabular-nums select-none">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= Math.max(1, activeStock)}
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
                    }
                    aria-label="Tăng số lượng"
                    className="w-10 sm:w-11 h-full inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-35 bg-transparent border-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Wishlist Button: pairs cleanly with Stepper on Mobile & 1024px; icon-only right cap on Tablet & >=1280px */}
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label={liked ? "Bỏ yêu thích sản phẩm" : "Lưu vào yêu thích"}
                  aria-pressed={liked}
                  className={`order-2 md:order-3 lg:order-2 xl:order-3 flex-1 md:flex-none lg:flex-1 xl:flex-none md:w-[50px] lg:w-auto xl:w-[50px] h-[48px] sm:h-[50px] px-3.5 md:px-0 lg:px-3.5 xl:px-0 rounded-[12px] border inline-flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer ${
                    liked
                      ? "bg-accent-soft border-[var(--p-crimson-100)] text-accent shadow-ss-xs"
                      : "bg-white border-[#CBD5E1] text-ink hover:border-[#0B1324]"
                  }`}
                >
                  <Heart className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
                  <span className="md:hidden lg:inline xl:hidden text-xs font-semibold whitespace-nowrap">
                    {liked ? "Đã yêu thích" : "Yêu thích"}
                  </span>
                </button>

                {/* Add to Cart Button: full-width 1-line CTA on Mobile/1024px, flex-1 1-line CTA on Tablet/>=1280px */}
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  leftIcon={<ShoppingBag className="w-4 h-4" />}
                  className="order-3 md:order-2 lg:order-3 xl:order-2 w-full md:w-auto lg:w-full xl:w-auto md:flex-1 lg:flex-none xl:flex-1 min-w-0 !px-4 uppercase tracking-[0.04em] font-bold border-[#0B1324] text-[#0B1324] hover:bg-[#0B1324] hover:text-white"
                >
                  {isOutOfStock ? "Tạm hết hàng" : "Thêm vào giỏ"}
                </Button>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="uppercase tracking-[0.06em] font-bold"
              >
                Mua ngay
              </Button>
            </div>

            {/* 4-Pillar Trust Strip */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-line-subtle text-xs text-ink-secondary">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                <span>Freeship đơn từ 500K</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                <span>Đổi size tận nhà 30 ngày</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                <span>Chính hãng 100%</span>
              </div>
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                <span>Tư vấn 1900 6868</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            PRODUCT TABS (DESCRIPTION, SPECS, SHIPPING, REAL COMMENTS)
           ================================================================ */}
        <div className="mt-12 bg-white border border-[#0B1324]/[0.08] rounded-2xl overflow-hidden shadow-[0_12px_32px_-18px_rgba(11,19,36,0.1)]">
          <div
            role="tablist"
            aria-label="Thông tin chi tiết sản phẩm"
            className="flex overflow-x-auto ss-no-scrollbar border-b border-line bg-surface-subtle/60"
          >
            {[
              { id: "description", label: "Mô tả sản phẩm" },
              { id: "specs", label: "Thông số & Kích cỡ" },
              { id: "policy", label: "Vận chuyển & Đổi trả" },
              { id: "reviews", label: `Bình luận (${comments.filter((c) => !c.parentId).length})` },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 sm:px-6 min-h-[48px] text-sm font-semibold whitespace-nowrap border-0 border-b-2 transition-colors bg-transparent ${
                    active
                      ? "border-brand text-ink bg-surface"
                      : "border-transparent text-ink-secondary hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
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
                        {variants.length > 0
                          ? variants.map((v) => `${v.name} (còn ${v.quantity})`).join(", ")
                          : "Tiêu chuẩn"}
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
              <div className="max-w-3xl flex flex-col gap-6">
                {/* Comment composer */}
                <form onSubmit={handlePostComment} className="flex flex-col gap-3 p-4 rounded-md bg-canvas border border-line">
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
                                <div className="mt-3 pl-3.5 border-l-2 border-[#C81E2B]/50 flex flex-col gap-2">
                                  {replies.map((reply) => (
                                    <div
                                      key={reply.id}
                                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0B1324] text-white text-[11px] font-semibold">
                                          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#FB7185]" aria-hidden="true" />
                                          <span>Phản hồi từ StyleStore</span>
                                        </span>
                                        {reply.createdAt && (
                                          <span className="text-[11px] font-mono text-ink-muted">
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
          <section className="mt-14">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-accent font-semibold">
                  Gợi ý tương tự
                </p>
                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-ink mt-1">
                  Sản phẩm liên quan
                </h2>
              </div>
              <Link
                to={`/products?category=${encodeURIComponent(product.category)}`}
                className="text-xs font-semibold text-ink-secondary hover:text-ink"
              >
                Xem cùng danh mục →
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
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
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-header bg-white/95 backdrop-blur-lg border-t border-[#0B1324]/[0.1] px-3.5 sm:px-5 pt-3 ss-safe-bottom shadow-[0_-10px_30px_-12px_rgba(11,19,36,0.18)]">
          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-ink-muted truncate m-0">
                {product.name}
                {selectedVariant?.name ? ` · ${selectedVariant.name}` : ""}
              </p>
              <p className="text-sm sm:text-base font-mono font-extrabold text-ink ss-price m-0">
                {formatVND(activePrice)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                leftIcon={<ShoppingBag className="w-3.5 h-3.5" />}
                className="!px-3 border-[#0B1324] text-[#0B1324]"
              >
                <span>Thêm giỏ</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="!px-4 font-bold"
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
