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
} from "components/ui";
import QuickView from "components/User/Products/QuickView";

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
          <div className="lg:col-span-5 lg:sticky lg:top-[112px] flex flex-col gap-5 bg-surface border border-line rounded-md p-5 sm:p-7">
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

            {/* Size Variant Selector */}
            {variants.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    Chọn kích cỡ
                  </span>
                  {selectedVariant && (
                    <span className="text-xs font-mono text-ink-muted">
                      Size <strong className="text-ink">{selectedVariant.name}</strong> · Tồn kho{" "}
                      <strong className="text-ink">{selectedVariant.quantity}</strong>
                    </span>
                  )}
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
                          "inline-flex items-center justify-center gap-2 min-w-[52px] min-h-[44px] px-3.5 rounded-sm text-sm font-mono font-semibold border transition-all duration-fast",
                          isSelected
                            ? "bg-brand text-ink-inverse border-brand shadow-ss-xs"
                            : soldOut
                            ? "bg-surface-subtle text-ink-muted border-line-subtle line-through opacity-50 cursor-not-allowed"
                            : "bg-surface text-ink border-line hover:border-brand",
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

            {/* Quantity + Primary CTAs */}
            <div ref={actionsRef} className="flex flex-col gap-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-line rounded-sm bg-canvas">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                    className="w-11 h-12 inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-40 bg-transparent border-0"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-11 text-center text-sm font-mono font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= Math.max(1, activeStock)}
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
                    }
                    aria-label="Tăng số lượng"
                    className="w-11 h-12 inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-40 bg-transparent border-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                  leftIcon={<ShoppingBag className="w-4 h-4" />}
                  className="flex-1"
                >
                  {isOutOfStock ? "Tạm hết hàng" : "Thêm vào giỏ"}
                </Button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label={liked ? "Bỏ yêu thích sản phẩm" : "Lưu vào yêu thích"}
                  aria-pressed={liked}
                  className={`w-12 h-[50px] rounded-sm border inline-flex items-center justify-center shrink-0 transition-colors ${
                    liked
                      ? "bg-accent-soft border-[var(--p-brick-100)] text-accent"
                      : "bg-surface border-line-control text-ink hover:border-brand"
                  }`}
                >
                  <Heart className={`w-5 h-5 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
                </button>
              </div>

              <Button
                variant="accent"
                size="lg"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleBuyNow}
              >
                Mua ngay
              </Button>
            </div>

            {/* Shipping & Guarantee Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-line-subtle text-xs text-ink-secondary">
              <div className="flex items-start gap-2">
                <Truck className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <span>Miễn phí giao hàng đơn từ 500K</span>
              </div>
              <div className="flex items-start gap-2">
                <RotateCcw className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <span>Đổi trả trong 30 ngày</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <span>Bảo hành chính hãng</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            PRODUCT TABS (DESCRIPTION, SPECS, SHIPPING, REAL COMMENTS)
           ================================================================ */}
        <div className="mt-12 bg-surface border border-line rounded-md overflow-hidden">
          <div
            role="tablist"
            aria-label="Thông tin chi tiết sản phẩm"
            className="flex overflow-x-auto ss-no-scrollbar border-b border-line bg-surface-subtle/60"
          >
            {[
              { id: "description", label: "Mô tả sản phẩm" },
              { id: "specs", label: "Thông số & Kích cỡ" },
              { id: "policy", label: "Vận chuyển & Đổi trả" },
              { id: "reviews", label: `Bình luận (${comments.length})` },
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

                {/* Real DB Comments List */}
                {comments.length === 0 ? (
                  <div className="py-8 text-center text-ink-muted flex flex-col items-center gap-2">
                    <MessageSquare className="w-6 h-6 opacity-60" aria-hidden="true" />
                    <p className="text-sm">Chưa có nhận xét nào cho sản phẩm này.</p>
                  </div>
                ) : (
                  <ul className="flex flex-col divide-y divide-line-subtle">
                    {comments.map((c) => {
                      const authorName =
                        c.account?.fullname || c.userFullname || c.account?.id || "Khách hàng";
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
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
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
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-sticky bg-surface/95 backdrop-blur-md border-t border-line px-4 pt-3 ss-safe-bottom shadow-ss-lg">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-ink-muted truncate">
                {product.name}
                {selectedVariant?.name ? ` · ${selectedVariant.name}` : ""}
              </p>
              <p className="text-base font-mono font-bold text-ink ss-price">
                {formatVND(activePrice)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
              >
                + Giỏ
              </Button>
              <Button
                variant="accent"
                size="sm"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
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
    </div>
  );
};

export default Seefulldetails;
