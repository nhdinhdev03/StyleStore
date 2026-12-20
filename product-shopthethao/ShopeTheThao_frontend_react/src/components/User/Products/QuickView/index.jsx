import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Heart, ArrowUpRight, CheckCircle2, XCircle } from "lucide-react";
import {
  useShop,
  formatVND,
  getDiscountedPrice,
  getVariantThumbnail,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { Modal, Button, ProductImage } from "components/ui";

const QuickView = ({ product, onClose }) => {
  const navigate = useNavigate();
  const { addToCart, isInWishlist, toggleWishlist } = useShop();
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [imageRatio, setImageRatio] = useState(3 / 4);

  useEffect(() => {
    if (!product) return;
    const variants = product.sizeVariants || [];
    const firstAvailable =
      [...variants]
        .filter((v) => v.quantity > 0 && v.price > 0)
        .sort((a, b) => a.price - b.price)[0] ||
      variants.find((v) => v.quantity > 0) ||
      variants[0] ||
      null;
    setSelectedVariant(firstAvailable);
    setQuantity(1);
  }, [product]);

  if (!product) return null;

  const variants = product.sizeVariants || [];
  const activeStock = selectedVariant
    ? Number(selectedVariant.quantity ?? 0)
    : Number(product.stock ?? product.quantity ?? 0);
  const activePrice =
    selectedVariant?.price > 0 ? selectedVariant.price : getDiscountedPrice(product);
  const activeCompareAt =
    selectedVariant?.compareAtPrice > activePrice
      ? selectedVariant.compareAtPrice
      : Number(product.compareAtPrice) > activePrice
      ? Number(product.compareAtPrice)
      : 0;
  const activeImage = getVariantThumbnail(product, selectedVariant);
  const isOutOfStock = activeStock <= 0 || product.status === false;
  const liked = isInWishlist(product.id);

  const handleAdd = () => {
    if (isOutOfStock) return;
    const ok = addToCart(product, {
      quantity,
      variantId: selectedVariant?.variantId ?? selectedVariant?.productSizeId,
      sizeId: selectedVariant?.sizeId,
      colorId: selectedVariant?.colorId,
      selectedSize: selectedVariant?.name,
    });
    if (ok) onClose?.();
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
    if (ok) {
      onClose?.();
      navigate(ROUTES.USER.CHECKOUT);
    }
  };

  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title="Xem nhanh sản phẩm"
      size="lg"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-6 flex items-start justify-center">
          <div
            className="rounded-none overflow-hidden bg-[#F4F2EE]"
            style={{
              aspectRatio: String(imageRatio),
              width: `min(100%, calc(min(56dvh, 480px) * ${imageRatio}))`,
            }}
          >
            <ProductImage
              key={activeImage}
              src={activeImage}
              alt={product.name}
              loading="eager"
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget || {};
                if (naturalWidth > 0 && naturalHeight > 0) {
                  setImageRatio(
                    Math.min(1.65, Math.max(0.62, naturalWidth / naturalHeight))
                  );
                }
              }}
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>

        <div className="md:col-span-6 flex flex-col gap-4">
          <div>
            <p className="text-[12.5px] font-mono uppercase tracking-[0.08em] text-ink-muted">
              {product.brand || "StyleStore"} · {product.category}
            </p>
            <h3 className="ss-athletic-heading text-2xl font-extrabold text-[#0A0A0A] mt-1 leading-none m-0">
              {product.name}
            </h3>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-mono font-bold text-ink tabular-nums">
              {formatVND(activePrice)}
            </span>
            {activeCompareAt > activePrice && (
              <span className="text-sm font-mono text-ink-muted line-through tabular-nums">
                {formatVND(activeCompareAt)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            {isOutOfStock ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--ss-danger)]">
                <XCircle className="w-4 h-4" aria-hidden="true" />
                Tạm hết hàng
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[var(--ss-success)]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Còn {activeStock} sản phẩm
              </span>
            )}
          </div>

          {product.description && (
            <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
              {product.description}
            </p>
          )}

          {variants.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-[0.05em] text-ink-secondary">
                  Kích cỡ
                </span>
                {selectedVariant && (
                  <span className="text-xs font-mono text-ink-muted">
                    Đang chọn: <strong className="text-ink">{selectedVariant.name}</strong>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const selected =
                    (selectedVariant?.productSizeId &&
                      selectedVariant.productSizeId === v.productSizeId) ||
                    selectedVariant?.name === v.name;
                  const soldOut = v.quantity <= 0;
                  return (
                    <button
                      key={v.productSizeId || v.name}
                      type="button"
                      disabled={soldOut}
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedVariant(v);
                        setQuantity(1);
                      }}
                      className={[
                        "inline-flex items-center justify-center gap-1.5 min-w-[52px] min-h-[42px] px-3.5 rounded-[2px] text-[13px] font-mono font-bold border whitespace-nowrap transition-colors cursor-pointer",
                        selected
                          ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                          : soldOut
                          ? "bg-[#F5F5F5] text-[#A1A1AA] border-[#E5E5E5] line-through cursor-not-allowed"
                          : "bg-white text-[#0A0A0A] border-[#D4D4D4] hover:border-[#0A0A0A]",
                      ].join(" ")}
                    >
                      {v.colorHex && (
                        <span
                          className={`w-2.5 h-2.5 rounded-[1px] border shrink-0 ${
                            selected ? "border-white/60" : "border-black/25"
                          }`}
                          style={{ backgroundColor: v.colorHex }}
                          aria-hidden="true"
                        />
                      )}
                      <span>{v.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Responsive Quantity & Actions */}
          <div className="flex flex-col gap-2.5 pt-2">
            <div className="flex items-center gap-2.5">
              <div className="inline-flex items-center border border-[#D4D4D4] rounded-[2px] bg-white h-11 shrink-0 overflow-hidden">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Giảm số lượng"
                  className="w-10 h-full inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-35 bg-transparent border-0 cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="w-9 text-center text-sm font-mono font-bold tabular-nums select-none">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= Math.max(1, activeStock)}
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))
                  }
                  aria-label="Tăng số lượng"
                  className="w-10 h-full inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-35 bg-transparent border-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label={liked ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
                aria-pressed={liked}
                className={`flex-1 sm:flex-none sm:w-11 h-11 px-3 sm:px-0 rounded-[2px] border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  liked
                    ? "bg-[#C8102E] border-[#C8102E] text-white"
                    : "bg-white border-[#D4D4D4] text-[#0A0A0A] hover:border-[#0A0A0A]"
                }`}
              >
                <Heart className={`w-4 h-4 shrink-0 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
                <span className="sm:hidden text-xs font-semibold whitespace-nowrap">
                  {liked ? "Đã lưu" : "Yêu thích"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleAdd}
                leftIcon={<ShoppingBag className="w-4 h-4" />}
                className="!rounded-[2px] !border-[#0A0A0A] !text-[#0A0A0A] hover:!bg-[#0A0A0A] hover:!text-white font-bold uppercase tracking-[0.06em]"
              >
                {isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"}
              </Button>
              <Button
                variant="primary"
                size="md"
                fullWidth
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="!rounded-[2px] !bg-[#0A0A0A] !text-white hover:!bg-[#262626] font-bold uppercase tracking-[0.06em]"
              >
                Mua ngay
              </Button>
            </div>
          </div>

          <Link
            to={ROUTES.SHOP.DETAILS(product.id)}
            onClick={onClose}
            className="mt-auto pt-3 border-t border-line-subtle inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-accent transition-colors"
          >
            <span>Xem đầy đủ thông số & đánh giá</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Modal>
  );
};

export default QuickView;
