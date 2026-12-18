import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Tag,
  Truck,
  ArrowRight,
  X,
  ShieldCheck,
} from "lucide-react";
import { useShop, formatVND, formatVoucherShort, FREE_SHIPPING_THRESHOLD } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { toast } from "components/ui/Toast";
import { ROUTES } from "constants/routeConstants";
import {
  Breadcrumb,
  Button,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  ProductImage,
} from "components/ui";

function Cart() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const {
    cartItems,
    selectedCartKeys,
    selectedCartItems,
    appliedCoupon,
    cartTotals,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleSelectCartItem,
    toggleSelectAllCart,
    applyCoupon,
    removeCoupon,
    revalidateAppliedCoupon,
  } = useShop();

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null); // null | "all" | cartKey

  useEffect(() => {
    if (!isAuthenticated || !user?.id || !appliedCoupon?.code) return;
    let active = true;
    revalidateAppliedCoupon().then((res) => {
      if (active && res && !res.ok && res.message) {
        setCouponError(res.message);
        toast.error("Không thể sử dụng mã giảm giá", res.message);
      }
    });
    return () => {
      active = false;
    };
    // Re-check only when logged-in user or applied voucher code changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id, appliedCoupon?.code]);

  const allSelected =
    cartItems.length > 0 && selectedCartKeys.length === cartItems.length;

  const freeShipProgress = Math.min(
    100,
    Math.round((cartTotals.subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const runApplyCoupon = async (code) => {
    setCouponError("");
    setApplyingCoupon(true);
    try {
      const result = await applyCoupon(code);
      if (result?.ok) {
        setCouponInput("");
      } else if (result?.message) {
        setCouponError(result.message);
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    await runApplyCoupon(couponInput);
  };

  const handleConfirmDelete = () => {
    if (confirmTarget === "all") {
      clearCart();
    } else if (confirmTarget) {
      removeFromCart(confirmTarget);
    }
    setConfirmTarget(null);
  };

  return (
    <div className="bg-canvas min-h-[70dvh] pb-16">
      <div className="bg-surface border-b border-line">
        <div className="ss-container py-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Giỏ hàng" },
            ]}
            className="pt-0 pb-2"
          />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink">
                Giỏ hàng của bạn
              </h1>
              <p className="text-sm text-ink-secondary mt-1 tabular-nums">
                {cartItems.length > 0
                  ? `${cartItems.length} sản phẩm trong giỏ · Đã chọn ${selectedCartItems.length} để thanh toán`
                  : "Chưa có sản phẩm nào trong giỏ hàng"}
              </p>
            </div>
            {cartItems.length > 0 && (
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => setConfirmTarget("all")}
                leftIcon={<Trash2 className="w-4 h-4" />}
              >
                Xóa tất cả
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="ss-container pt-8">
        {cartItems.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-6 h-6" />}
            title="Giỏ hàng đang trống"
            description="Hãy khám phá các dòng giày chạy bộ, quần áo tập luyện và phụ kiện thể thao mới nhất của StyleStore."
            action={
              <Button variant="primary" onClick={() => navigate("/products")}>
                Tiếp tục mua sắm
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Cart Items */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* Free shipping bar */}
              <div className="p-4 rounded-md bg-surface border border-line">
                <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <Truck className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                  {cartTotals.amountToFreeShipping > 0 ? (
                    <span>
                      Mua thêm{" "}
                      <strong className="font-mono text-accent">
                        {formatVND(cartTotals.amountToFreeShipping)}
                      </strong>{" "}
                      để được <strong>Miễn phí vận chuyển</strong>
                    </span>
                  ) : (
                    <span className="text-[var(--ss-success)] font-semibold">
                      Chúc mừng! Đơn hàng của bạn được miễn phí vận chuyển toàn quốc.
                    </span>
                  )}
                </div>
                <div className="w-full h-1.5 bg-surface-muted rounded-full mt-2.5 overflow-hidden">
                  <div
                    className="h-full w-full bg-brand origin-left transition-transform duration-base ease-editorial"
                    style={{ transform: `scaleX(${freeShipProgress / 100})` }}
                  />
                </div>
              </div>

              {/* Select all bar */}
              <div className="px-4 py-3 rounded-md bg-surface border border-line flex items-center justify-between gap-3">
                <Checkbox
                  checked={allSelected}
                  onChange={(e) => toggleSelectAllCart(e.target.checked)}
                  label={`Chọn tất cả (${cartItems.length} sản phẩm)`}
                />
                <span className="text-xs text-ink-muted hidden sm:inline">
                  Tồn kho sẽ được xác thực lại tại bước đặt hàng
                </span>
              </div>

              {/* Items List */}
              <div className="bg-surface border border-line rounded-md divide-y divide-line-subtle">
                {cartItems.map((item) => {
                  const isChecked = selectedCartKeys.includes(item.cartKey);
                  return (
                    <div
                      key={item.cartKey}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row gap-4 transition-colors ${
                        isChecked ? "bg-surface" : "bg-canvas/60 opacity-80"
                      }`}
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <div className="pt-1">
                          <Checkbox
                            checked={isChecked}
                            onChange={() => toggleSelectCartItem(item.cartKey)}
                            aria-label={`Chọn ${item.name}`}
                          />
                        </div>

                        <Link
                          to={ROUTES.SHOP.DETAILS(item.productId || item.id)}
                          className="w-20 h-24 sm:w-24 sm:h-28 rounded-sm overflow-hidden bg-surface-subtle border border-line-subtle shrink-0"
                        >
                          <ProductImage
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>

                        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                          <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-ink-muted">
                            {item.brand || "StyleStore"} · {item.sku}
                          </p>
                          <Link
                            to={ROUTES.SHOP.DETAILS(item.productId || item.id)}
                            className="text-sm sm:text-base font-display font-bold text-ink hover:text-accent line-clamp-2 leading-snug"
                          >
                            {item.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                            <span className="px-2 py-0.5 rounded-xs bg-surface-subtle border border-line-subtle font-mono">
                              Size {item.size}
                            </span>
                            {item.stock > 0 && (
                              <span className="text-ink-muted">
                                Kho còn {item.stock}
                              </span>
                            )}
                          </div>
                          <div className="sm:hidden pt-1 text-sm font-mono font-bold text-ink tabular-nums">
                            {formatVND(item.price)}
                          </div>
                        </div>
                      </div>

                      {/* Right controls */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 pl-8 sm:pl-0 shrink-0">
                        <div className="hidden sm:block text-right">
                          <div className="text-base font-mono font-bold text-ink tabular-nums">
                            {formatVND(item.price * item.quantity)}
                          </div>
                          <div className="text-xs font-mono text-ink-muted tabular-nums">
                            {formatVND(item.price)} / sp
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <div className="inline-flex items-center border border-line rounded-sm bg-surface">
                            <button
                              type="button"
                              disabled={item.quantity <= 1}
                              onClick={() =>
                                updateCartQuantity(item.cartKey, item.quantity - 1)
                              }
                              aria-label="Giảm số lượng"
                              className="w-9 h-9 inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-40 bg-transparent border-0"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="w-9 text-center text-xs font-mono font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= (item.stock || 99)}
                              onClick={() =>
                                updateCartQuantity(item.cartKey, item.quantity + 1)
                              }
                              aria-label="Tăng số lượng"
                              className="w-9 h-9 inline-flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-40 bg-transparent border-0"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setConfirmTarget(item.cartKey)}
                            aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-line text-ink-muted hover:text-[var(--ss-danger)] hover:border-[var(--ss-danger-border)] hover:bg-[var(--ss-danger-bg)] bg-surface transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Voucher & Order Summary */}
            <aside className="lg:col-span-4 lg:sticky lg:top-[112px] flex flex-col gap-4">
              {/* Voucher Box */}
              <div className="p-5 rounded-md bg-surface border border-line">
                <h2 className="text-sm font-display font-bold text-ink flex items-center gap-2 mb-3">
                  <Tag className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Mã ưu đãi</span>
                </h2>

                {appliedCoupon ? (
                  <div className="flex flex-col gap-2">
                    <div
                      className={`p-3 rounded-sm border ${
                        cartTotals.couponEligible
                          ? "bg-[var(--ss-success-bg)] border-[var(--ss-success-border)]"
                          : "bg-amber-50 border-amber-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-mono font-bold m-0 ${
                              cartTotals.couponEligible
                                ? "text-[var(--ss-success)]"
                                : "text-amber-700"
                            }`}
                          >
                            {appliedCoupon.code} ({formatVoucherShort(appliedCoupon)})
                          </p>
                          <p className="text-[11px] text-ink-secondary truncate m-0 mt-0.5">
                            {appliedCoupon.label}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          aria-label="Gỡ mã ưu đãi"
                          className="w-7 h-7 inline-flex items-center justify-center rounded-xs text-ink-secondary hover:text-ink bg-transparent border-0 cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {cartTotals.couponEligible && cartTotals.discountAmount > 0 && (
                        <div className="mt-2.5 pt-2.5 border-t border-[var(--ss-success-border)]/70 flex flex-col gap-1 text-xs">
                          <div className="flex items-center justify-between text-ink-secondary">
                            <span>Tạm tính</span>
                            <span className="font-mono tabular-nums">
                              {formatVND(cartTotals.subtotal)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[var(--ss-success)] font-semibold">
                            <span>Số tiền được giảm</span>
                            <span className="font-mono tabular-nums">
                              -{formatVND(cartTotals.discountAmount)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-ink font-bold pt-1 border-t border-dashed border-[var(--ss-success-border)]">
                            <span>Còn lại (sau giảm)</span>
                            <span className="font-mono text-sm text-accent tabular-nums">
                              {formatVND(cartTotals.afterDiscount)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                    {!cartTotals.couponEligible && cartTotals.couponWarning && (
                      <p role="status" className="text-xs text-amber-700 m-0">
                        {cartTotals.couponWarning}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value);
                          if (couponError) setCouponError("");
                        }}
                        placeholder="Nhập mã voucher của bạn..."
                        aria-label="Mã giảm giá"
                        className="flex-1 min-w-0 min-h-[42px] px-3 text-sm bg-canvas border border-line rounded-sm uppercase font-mono placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-brand focus:bg-surface"
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        loading={applyingCoupon}
                      >
                        Áp dụng
                      </Button>
                    </form>
                    {couponError && (
                      <p role="alert" className="text-xs text-[var(--ss-danger)] mt-1.5">
                        {couponError}
                      </p>
                    )}
                    <p className="text-[11px] text-ink-muted mt-2 m-0">
                      Mỗi đơn hàng áp dụng 1 mã · Mỗi tài khoản chỉ sử dụng mỗi mã 1 lần.
                    </p>
                  </>
                )}
              </div>

              {/* Totals Box */}
              <div className="p-5 rounded-md bg-surface border border-line flex flex-col gap-4">
                <h2 className="text-base font-display font-bold text-ink">
                  Tóm tắt đơn hàng
                </h2>

                <dl className="flex flex-col gap-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-ink-secondary">
                      Tạm tính ({selectedCartItems.length} sản phẩm)
                    </dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums m-0">
                      {formatVND(cartTotals.subtotal)}
                    </dd>
                  </div>

                  {cartTotals.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-[var(--ss-success)]">
                      <dt>
                        Giảm giá (
                        {appliedCoupon
                          ? `${appliedCoupon.code} · ${formatVoucherShort(appliedCoupon)}`
                          : `${cartTotals.discountPercent}%`}
                        )
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums m-0">
                        -{formatVND(cartTotals.discountAmount)}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <dt className="text-ink-secondary">Phí vận chuyển</dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums m-0">
                      {cartTotals.shippingFee === 0
                        ? "Miễn phí"
                        : formatVND(cartTotals.shippingFee)}
                    </dd>
                  </div>

                  <div className="pt-3 mt-1 border-t border-line flex items-baseline justify-between">
                    <dt className="font-display font-bold text-ink">Tổng thanh toán</dt>
                    <dd className="text-xl font-mono font-extrabold text-accent tabular-nums m-0">
                      {formatVND(cartTotals.total)}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-2.5 pt-1">
                  <Button
                    variant="accent"
                    size="lg"
                    fullWidth
                    disabled={selectedCartItems.length === 0}
                    onClick={() => {
                      if (!isAuthenticated) {
                        sessionStorage.setItem("postLoginRedirect", ROUTES.USER.CHECKOUT);
                        toast.info(
                          "Vui lòng đăng nhập để thanh toán",
                          "Sau khi đăng nhập thành công, hệ thống sẽ tự động đưa bạn quay lại trang thanh toán."
                        );
                        navigate(ROUTES.AUTH.LOGIN, {
                          state: { from: ROUTES.USER.CHECKOUT },
                        });
                        return;
                      }
                      navigate(ROUTES.USER.CHECKOUT);
                    }}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Tiến hành thanh toán
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => navigate("/products")}
                  >
                    Tiếp tục mua sắm
                  </Button>
                </div>

                <div className="flex items-center gap-2 text-xs text-ink-muted pt-2 border-t border-line-subtle">
                  <ShieldCheck className="w-4 h-4 text-[var(--ss-success)] shrink-0" aria-hidden="true" />
                  <span>Giá cuối cùng được xác thực an toàn bởi máy chủ StyleStore</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmDelete}
        title={
          confirmTarget === "all"
            ? "Xóa toàn bộ giỏ hàng?"
            : "Xóa sản phẩm khỏi giỏ hàng?"
        }
        description={
          confirmTarget === "all"
            ? "Tất cả sản phẩm hiện có trong giỏ sẽ bị gỡ bỏ."
            : "Bạn có chắc muốn gỡ sản phẩm này khỏi giỏ hàng?"
        }
        confirmText="Xóa"
      />
    </div>
  );
}

export default Cart;
