import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Truck,
  Tag,
} from "lucide-react";
import {
  useShop,
  formatVND,
  formatVoucherShort,
  FREE_SHIPPING_THRESHOLD,
} from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { Drawer, Button, ProductImage } from "components/ui";

const CartDrawer = () => {
  const navigate = useNavigate();
  const {
    cartItems,
    cartCount,
    cartTotals,
    appliedCoupon,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
  } = useShop();

  const allItemsSubtotal = cartItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );
  const displaySubtotal =
    cartTotals.subtotal > 0 ? cartTotals.subtotal : allItemsSubtotal;
  const amountToFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - displaySubtotal);

  const freeShipProgress = Math.min(
    100,
    Math.round((displaySubtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const handleGoTo = (path) => {
    setCartDrawerOpen(false);
    navigate(path);
  };

  return (
    <Drawer
      open={cartDrawerOpen}
      onClose={() => setCartDrawerOpen(false)}
      placement="right"
      widthClass="w-full max-w-[400px]"
      title={`Giỏ hàng (${cartCount} SP)`}
      subtitle={
        amountToFreeShip > 0 && cartItems.length > 0
          ? `Mua thêm ${formatVND(amountToFreeShip)} để được miễn phí vận chuyển`
          : cartItems.length > 0
          ? "Đơn hàng đã đạt điều kiện miễn phí vận chuyển toàn quốc"
          : "Chưa có sản phẩm nào"
      }
      footer={
        cartItems.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-secondary">
                Tạm tính ({cartCount} sản phẩm)
              </span>
              <span className="text-base font-mono font-extrabold text-ink ss-price tabular-nums">
                {formatVND(displaySubtotal)}
              </span>
            </div>
            {appliedCoupon && (
              <>
                <div className="flex items-center justify-between text-xs text-[var(--ss-success)] font-medium">
                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                    <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Mã {appliedCoupon.code} ({formatVoucherShort(appliedCoupon)})
                    </span>
                  </span>
                  <span className="font-mono font-bold shrink-0">
                    {cartTotals.discountAmount > 0
                      ? `-${formatVND(cartTotals.discountAmount)}`
                      : "Chưa đủ ĐK"}
                  </span>
                </div>
                {cartTotals.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-sm pt-1.5 border-t border-line-subtle">
                    <span className="font-semibold text-ink">Còn lại</span>
                    <span className="text-base font-mono font-extrabold text-accent ss-price tabular-nums">
                      {formatVND(cartTotals.afterDiscount)}
                    </span>
                  </div>
                )}
              </>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => handleGoTo(ROUTES.USER.CART)}
                className="!px-2.5 text-xs sm:text-sm whitespace-nowrap"
              >
                Xem giỏ hàng
              </Button>
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => handleGoTo(ROUTES.USER.CHECKOUT)}
                rightIcon={<ArrowRight className="w-4 h-4 shrink-0" />}
                className="!px-2.5 text-xs sm:text-sm whitespace-nowrap"
              >
                Thanh toán
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="primary"
            fullWidth
            onClick={() => handleGoTo("/products")}
          >
            Khám phá sản phẩm
          </Button>
        )
      }
    >
      {cartItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-16">
          <div className="w-14 h-14 rounded-full bg-surface-subtle text-ink-muted flex items-center justify-center mb-4">
            <ShoppingBag className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-display font-bold text-ink">
            Giỏ hàng của bạn đang trống
          </h3>
          <p className="text-sm text-ink-secondary mt-1.5 max-w-xs">
            Thêm giày chạy bộ, trang phục tập luyện hoặc phụ kiện yêu thích vào giỏ để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Gamified Free Shipping + Voucher Progress */}
          <div className="p-3 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-ink leading-snug">
              <Truck className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              {amountToFreeShip > 0 ? (
                <span>
                  Mua thêm{" "}
                  <strong className="font-mono text-accent">
                    {formatVND(amountToFreeShip)}
                  </strong>{" "}
                  để <strong>Freeship toàn quốc</strong>
                </span>
              ) : (
                <span className="text-[var(--ss-success)] font-semibold">
                  Đã mở khóa Miễn phí vận chuyển toàn quốc!
                </span>
              )}
            </div>
            <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
              <div
                className={`h-full w-full origin-left transition-transform duration-base ease-editorial ${
                  amountToFreeShip === 0
                    ? "bg-[var(--ss-success)]"
                    : "bg-brand"
                }`}
                style={{ transform: `scaleX(${freeShipProgress / 100})` }}
              />
            </div>
          </div>

          <ul className="flex flex-col divide-y divide-line-subtle m-0 p-0 list-none">
            {cartItems.map((item) => (
              <li key={item.cartKey} className="py-3.5 first:pt-0 flex gap-3">
                <Link
                  to={ROUTES.SHOP.DETAILS(item.productId || item.id)}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-[72px] h-[88px] sm:w-20 sm:h-24 rounded-[10px] overflow-hidden bg-surface-subtle border border-line-subtle shrink-0"
                >
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={ROUTES.SHOP.DETAILS(item.productId || item.id)}
                        onClick={() => setCartDrawerOpen(false)}
                        className="text-[13px] sm:text-sm font-semibold text-ink hover:text-accent line-clamp-2 leading-snug"
                      >
                        {item.name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="px-1.5 py-0.5 rounded-[5px] bg-[#F1F5F9] text-ink-secondary font-mono text-[10.5px] font-semibold">
                          Size {item.size}
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                          {formatVND(item.price)} / SP
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartKey)}
                      aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                      className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xs text-ink-muted hover:text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] bg-transparent border-0 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[#CBD5E1] rounded-[9px] bg-white overflow-hidden shrink-0">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          updateCartQuantity(item.cartKey, item.quantity - 1)
                        }
                        aria-label="Giảm số lượng"
                        className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-40 bg-transparent border-0 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-7 sm:w-8 text-center text-xs font-mono font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= (item.stock || 99)}
                        onClick={() =>
                          updateCartQuantity(item.cartKey, item.quantity + 1)
                        }
                        aria-label="Tăng số lượng"
                        className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-40 bg-transparent border-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="text-[13px] sm:text-sm font-mono font-extrabold text-ink tabular-nums ss-price whitespace-nowrap">
                      {formatVND(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  );
};

export default CartDrawer;
