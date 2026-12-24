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
      widthClass="w-full max-w-[420px]"
      title={`Giỏ hàng của bạn (${cartCount})`}
      subtitle={
        amountToFreeShip > 0 && cartItems.length > 0
          ? `Thêm ${formatVND(amountToFreeShip)} để miễn phí vận chuyển`
          : cartItems.length > 0
          ? "Đã mở khóa miễn phí vận chuyển toàn quốc"
          : "Chưa có sản phẩm nào"
      }
      footer={
        cartItems.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-secondary">
                Tạm tính ({cartCount} sản phẩm)
              </span>
              <span className="text-base font-mono font-extrabold text-[#0A0A0A] ss-price tabular-nums">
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
                  <div className="flex items-center justify-between text-sm pt-2 border-t border-[#E5E5E5]">
                    <span className="font-bold text-[#0A0A0A]">Còn lại</span>
                    <span className="text-base font-mono font-extrabold text-accent ss-price tabular-nums">
                      {formatVND(cartTotals.afterDiscount)}
                    </span>
                  </div>
                )}
              </>
            )}
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => handleGoTo(ROUTES.USER.CART)}
                className="!px-2.5 uppercase tracking-[0.06em] text-xs font-bold whitespace-nowrap"
              >
                Xem giỏ hàng
              </Button>
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => handleGoTo(ROUTES.USER.CHECKOUT)}
                rightIcon={<ArrowRight className="w-4 h-4 shrink-0" />}
                className="!px-2.5 uppercase tracking-[0.06em] text-xs font-bold whitespace-nowrap"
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
            className="uppercase tracking-[0.06em] font-bold"
          >
            Khám phá sản phẩm
          </Button>
        )
      }
    >
      {cartItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20">
          <div className="w-14 h-14 rounded-full bg-[#F5F5F5] text-ink-muted flex items-center justify-center mb-4">
            <ShoppingBag className="w-6 h-6 stroke-[1.6]" aria-hidden="true" />
          </div>
          <h3 className="ss-athletic-heading text-xl text-[#0A0A0A]">
            Giỏ hàng đang trống
          </h3>
          <p className="text-sm text-ink-secondary mt-1.5 max-w-xs">
            Thêm giày chạy bộ, trang phục tập luyện hoặc phụ kiện yêu thích vào giỏ để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Free Shipping Progress Hairline */}
          <div className="p-3.5 bg-[#F5F5F5] border border-[#E5E5E5] flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#0A0A0A] leading-snug">
              <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
              {amountToFreeShip > 0 ? (
                <span>
                  Mua thêm{" "}
                  <strong className="font-mono">{formatVND(amountToFreeShip)}</strong> để{" "}
                  <strong>Freeship toàn quốc</strong>
                </span>
              ) : (
                <span className="text-[var(--ss-success)] font-bold">
                  Đã mở khóa Miễn phí vận chuyển toàn quốc!
                </span>
              )}
            </div>
            <div className="w-full h-1 bg-[#DEDEDE] overflow-hidden">
              <div
                className={`h-full w-full origin-left transition-transform duration-base ease-editorial ${
                  amountToFreeShip === 0 ? "bg-[var(--ss-success)]" : "bg-[#0A0A0A]"
                }`}
                style={{ transform: `scaleX(${freeShipProgress / 100})` }}
              />
            </div>
          </div>

          <ul className="flex flex-col divide-y divide-[#EFEFEF] m-0 p-0 list-none">
            {cartItems.map((item) => (
              <li key={item.cartKey} className="py-4 first:pt-0 flex gap-3.5">
                <Link
                  to={ROUTES.SHOP.DETAILS(item.productId || item.id)}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-[76px] h-[96px] sm:w-20 sm:h-[100px] overflow-hidden bg-[#F4F2EE] shrink-0"
                >
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover object-top"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={ROUTES.SHOP.DETAILS(item.productId || item.id)}
                        onClick={() => setCartDrawerOpen(false)}
                        className="text-[14px] font-semibold text-[#0A0A0A] hover:text-[#525252] transition-colors line-clamp-2 leading-snug no-underline"
                      >
                        {item.name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[12.5px] font-mono text-ink-secondary">
                          Size {item.size}
                        </span>
                        <span className="text-[12.5px] font-mono text-ink-muted tabular-nums">
                          {formatVND(item.price)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartKey)}
                      aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                      className="w-9 h-9 -mt-1.5 -mr-1.5 inline-flex items-center justify-center text-ink-muted hover:text-[var(--ss-danger)] bg-transparent border-0 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[#D4D4D4] bg-white shrink-0">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          updateCartQuantity(item.cartKey, item.quantity - 1)
                        }
                        aria-label="Giảm số lượng"
                        className="w-9 h-9 inline-flex items-center justify-center text-[#0A0A0A] hover:bg-[#F5F5F5] disabled:opacity-35 bg-transparent border-0 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= (item.stock || 99)}
                        onClick={() =>
                          updateCartQuantity(item.cartKey, item.quantity + 1)
                        }
                        aria-label="Tăng số lượng"
                        className="w-9 h-9 inline-flex items-center justify-center text-[#0A0A0A] hover:bg-[#F5F5F5] disabled:opacity-35 bg-transparent border-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="text-[14px] font-mono font-bold text-[#0A0A0A] tabular-nums ss-price whitespace-nowrap">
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
