import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Package,
  Check,
  XCircle,
  MapPin,
  CreditCard,
  QrCode,
  RotateCcw,
  Eye,
  Lock,
  X,
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import cancelReasonApi from "api/Admin/cancelReason/CancelReasonApi";
import { useShop, formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";
import { ROUTES } from "constants/routeConstants";
import {
  Breadcrumb,
  Button,
  StatusBadge,
  Modal,
  Select,
  TextArea,
  EmptyState,
  ErrorState,
  TableSkeleton,
  ProductImage,
} from "components/ui";

const STATUS_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPING", label: "Đang giao" },
  { key: "DELIVERED", label: "Đã giao" },
  { key: "CANCELLED", label: "Đã hủy" },
];

const TRACKING_STEPS = [
  { key: "PENDING", label: "Tiếp nhận đơn" },
  { key: "SHIPPING", label: "Đang vận chuyển" },
  { key: "DELIVERED", label: "Giao thành công" },
];

function Checkorders() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, products } = useShop();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Cancel order dialog state
  const [cancelOrderTarget, setCancelOrderTarget] = useState(null);
  const [cancelReasons, setCancelReasons] = useState([]);
  const [selectedReasonId, setSelectedReasonId] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      setOrders([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get("/invoice/my-orders");
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      const status = err?.response?.status;
      setError(
        status === 401
          ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
          : getFriendlyApiError(err, CONNECTING_MESSAGE)
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchOrders();
    const onReconnected = () => fetchOrders();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => window.removeEventListener("ss:be-reconnected", onReconnected);
  }, [fetchOrders]);

  const openOrderDetail = async (order) => {
    setSelectedOrder(order);
    const numericId = Number(String(order.invoiceId || order.id).replace("#", ""));
    if (!Number.isFinite(numericId)) return;

    setDetailLoading(true);
    try {
      const res = await axiosClient.get(`/invoice/get/${numericId}`);
      if (res.data) {
        setSelectedOrder({ ...order, ...res.data });
      }
    } catch {
      // Keep summary data visible if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  };

  const openCancelDialog = async (order) => {
    setCancelOrderTarget(order);
    setSelectedReasonId("");
    setCancelNote("");
    if (cancelReasons.length === 0) {
      try {
        const res = await cancelReasonApi.getList();
        const list = Array.isArray(res.data) ? res.data : [];
        setCancelReasons(list);
        if (list[0]) setSelectedReasonId(String(list[0].id));
      } catch {
        setCancelReasons([]);
      }
    } else if (cancelReasons[0]) {
      setSelectedReasonId(String(cancelReasons[0].id));
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelOrderTarget) return;
    if (!selectedReasonId) {
      message.warning("Vui lòng chọn lý do hủy đơn hàng.");
      return;
    }
    const numericId = Number(
      String(cancelOrderTarget.invoiceId || cancelOrderTarget.id).replace("#", "")
    );
    setCancelling(true);
    try {
      await axiosClient.put(`/invoice/${numericId}/status`, {
        status: "CANCELLED",
        cancelReasonId: Number(selectedReasonId),
        note: cancelNote.trim(),
      });
      message.success(`Đã hủy đơn hàng #${numericId} thành công.`);
      setCancelOrderTarget(null);
      setSelectedOrder(null);
      fetchOrders();
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể hủy đơn hàng lúc này."
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = (order) => {
    const items = order?.detailedInvoices || order?.items || [];
    if (!items.length) {
      message.info("Mở chi tiết đơn hàng để thêm lại sản phẩm.");
      return;
    }
    items.forEach((item) => {
      const matched = products.find(
        (p) => String(p.id) === String(item.productId)
      );
      if (matched) {
        addToCart(matched, {
          quantity: item.quantity || 1,
          selectedSize: item.selectedSize || item.sizeName,
          silent: true,
        });
      }
    });
    message.success("Đã thêm các sản phẩm còn hàng vào giỏ.");
    navigate(ROUTES.USER.CART);
  };

  const stats = useMemo(() => {
    const counts = {
      ALL: orders.length,
      PENDING: 0,
      CONFIRMED: 0,
      SHIPPING: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      RETURNED: 0,
    };
    orders.forEach((o) => {
      const s = String(o.status || "").toUpperCase();
      if (counts[s] !== undefined) counts[s] += 1;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    let list = [...orders];
    if (activeTab !== "ALL") {
      list = list.filter((o) => String(o.status || "").toUpperCase() === activeTab);
    }
    if (searchQuery.trim()) {
      list = list.filter((o) =>
        matchesVietnamese(searchQuery, o.invoiceId, o.id, o.address, o.customerName)
      );
    }
    return list;
  }, [orders, activeTab, searchQuery]);

  const renderProgress = (status) => {
    const upper = String(status || "").toUpperCase();
    if (upper === "CANCELLED") {
      return (
        <div className="flex items-center gap-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-[2px] px-3 py-2.5">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Đơn hàng đã bị hủy</span>
        </div>
      );
    }

    const activeIdx =
      upper === "DELIVERED" ? 2 : upper === "SHIPPING" ? 1 : 0;

    return (
      <ol className="grid grid-cols-3 border border-[#E5E5E5] bg-[#FAFAFA] divide-x divide-[#E5E5E5]">
        {TRACKING_STEPS.map(({ key, label }, idx) => {
          const done = idx <= activeIdx;
          const isCurrent = idx === activeIdx && upper !== "DELIVERED";
          return (
            <li
              key={key}
              className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 px-2 py-2.5 text-center"
            >
              <span
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold shrink-0 ${
                  done
                    ? isCurrent
                      ? "bg-[#C8102E] text-white"
                      : "bg-[#0A0A0A] text-white"
                    : "bg-white border border-[#D4D4D4] text-[#71717A]"
                }`}
              >
                {done && !isCurrent ? (
                  <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </span>
              <span
                className={`text-[11.5px] sm:text-xs leading-tight ${
                  done ? "text-[#0A0A0A] font-bold" : "text-[#71717A] font-medium"
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    );
  };

  return (
    <div className="bg-white min-h-[70dvh] pb-16">
      {/* Dark Athletic Hero Header */}
      <div className="bg-[#0A0A0A] text-white border-b border-white/10">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Theo dõi đơn hàng" },
            ]}
            className="pt-0 pb-3 [&_a]:!text-white/60 [&_a:hover]:!text-white [&_span]:!text-white [&_svg]:!text-white/40"
          />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <h1 className="ss-athletic-heading text-[2rem] sm:text-[2.75rem] font-extrabold text-white leading-none m-0">
                Theo Dõi Đơn Hàng
              </h1>
              <p className="text-[13px] text-white/70 mt-2 m-0">
                Cập nhật trạng thái xử lý và hành trình giao hàng theo thời gian thực
              </p>
            </div>

            {isAuthenticated && (
              <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
                {[
                  { label: "Tổng đơn", value: stats.ALL },
                  { label: "Đang xử lý", value: stats.PENDING + stats.CONFIRMED + stats.SHIPPING },
                  { label: "Đã giao", value: stats.DELIVERED },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="px-3.5 py-2.5 bg-white/[0.06] border border-white/10 rounded-[2px] min-w-[84px]"
                  >
                    <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/60">
                      {kpi.label}
                    </span>
                    <span className="block text-xl font-mono font-extrabold text-white tabular-nums leading-tight mt-0.5">
                      {kpi.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky-feel Filter Bar */}
      {isAuthenticated && (
        <div className="bg-[#FAFAFA] border-b border-[#E5E5E5]">
          <div className="ss-container py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Lọc trạng thái đơn hàng"
              className="flex items-center gap-1.5 overflow-x-auto ss-no-scrollbar"
            >
              {STATUS_TABS.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-[2px] text-[12px] font-bold uppercase tracking-[0.04em] whitespace-nowrap border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                        : "bg-white text-[#525252] border-[#D4D4D4] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? "text-white/75" : "text-[#71717A]"
                      }`}
                    >
                      {stats[tab.key] || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search
                className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã đơn hoặc địa chỉ..."
                aria-label="Tìm kiếm đơn hàng"
                className="w-full min-h-[40px] pl-9 pr-9 text-[16px] sm:text-sm bg-white border border-[#D4D4D4] rounded-[2px] text-[#0A0A0A] placeholder:text-[#8F8F8F] focus:border-[#0A0A0A] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-[2px] text-[#71717A] hover:text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Orders List */}
      <div className="ss-container pt-8">
        {!isAuthenticated ? (
          <EmptyState
            icon={<Lock className="w-6 h-6" />}
            title="Đăng nhập để theo dõi đơn hàng"
            description="Đăng nhập vào tài khoản StyleStore để xem danh sách đơn hàng, trạng thái vận chuyển và lịch sử giao dịch."
            action={
              <Button
                variant="primary"
                onClick={() =>
                  navigate(ROUTES.AUTH.LOGIN, { state: { from: ROUTES.USER.ORDERS } })
                }
              >
                Đăng nhập ngay
              </Button>
            }
          />
        ) : loading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : error ? (
          <ErrorState
            title="Không thể tải đơn hàng"
            description={error}
            onRetry={fetchOrders}
          />
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="Chưa có đơn hàng nào"
            description="Khi bạn đặt mua sản phẩm tại StyleStore, thông tin theo dõi sẽ hiển thị ngay tại đây."
            action={
              <Button variant="primary" onClick={() => navigate("/products")}>
                Mua sắm ngay
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            {filteredOrders.map((order) => {
              const orderCode = order.invoiceId || `#${order.id}`;
              const numericId = Number(String(order.invoiceId || order.id).replace("#", ""));
              const statusUpper = String(order.status || "").toUpperCase();
              const payMethod = String(order.paymentMethod || "COD").toUpperCase();
              const payStatus = String(order.paymentStatus || "").toUpperCase();
              const isOnline = payMethod !== "COD";
              const isPaid = payStatus === "PAID";
              const needsOnlinePay =
                isOnline &&
                !isPaid &&
                payStatus !== "REFUNDED" &&
                !["CANCELLED", "RETURNED", "DELIVERED"].includes(statusUpper);
              const canCancel = statusUpper === "PENDING" && !(isOnline && isPaid);

              return (
                <article
                  key={orderCode}
                  className="bg-white border border-[#E5E5E5] hover:border-[#0A0A0A]/40 transition-colors p-4 sm:p-5 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#F0F0F0]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-mono font-extrabold text-[#0A0A0A] tracking-[0.02em]">
                        {orderCode}
                      </span>
                      <StatusBadge status={order.status} />
                      {isOnline && (
                        <StatusBadge
                          status={isPaid ? "PAID" : payStatus || "PENDING"}
                          label={
                            isPaid
                              ? "Đã thanh toán"
                              : payStatus === "EXPIRED"
                                ? "Hết hạn TT"
                                : payStatus === "REFUNDED"
                                  ? "Đã hoàn tiền"
                                  : payStatus === "FAILED"
                                    ? "TT thất bại"
                                    : "Chờ thanh toán"
                          }
                          size="xs"
                        />
                      )}
                    </div>
                    <span className="text-xs font-mono text-[#71717A] tabular-nums">
                      {order.orderDate
                        ? new Date(order.orderDate).toLocaleString("vi-VN")
                        : ""}
                    </span>
                  </div>

                  {renderProgress(order.status)}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-col gap-1 text-xs text-[#525252] min-w-0">
                      {order.address && (
                        <p className="flex items-start gap-1.5 m-0">
                          <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#71717A]" aria-hidden="true" />
                          <span className="truncate">{order.address}</span>
                        </p>
                      )}
                      {order.note && (
                        <p className="text-[#71717A] truncate m-0">
                          Ghi chú: {order.note}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#F0F0F0] shrink-0">
                      <div className="text-left sm:text-right mr-1">
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                          Tổng tiền
                        </span>
                        <span className="text-base font-mono font-extrabold text-[#0A0A0A] tabular-nums">
                          {formatVND(order.totalAmount)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {needsOnlinePay && Number.isFinite(numericId) && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => navigate(ROUTES.USER.PAYMENT(numericId))}
                            leftIcon={<QrCode className="w-3.5 h-3.5" />}
                            className="!rounded-[2px] !bg-[#C8102E] hover:!bg-[#A00D25] uppercase tracking-[0.04em]"
                          >
                            Thanh toán
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openOrderDetail(order)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          className="!rounded-[2px] uppercase tracking-[0.04em]"
                        >
                          Chi tiết
                        </Button>

                        {canCancel && (
                          <Button
                            variant="danger-outline"
                            size="sm"
                            onClick={() => openCancelDialog(order)}
                            className="!rounded-[2px] uppercase tracking-[0.04em]"
                          >
                            Hủy đơn
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        theme="store"
        onClose={() => setSelectedOrder(null)}
        title={`Chi tiết đơn hàng ${selectedOrder?.invoiceId || `#${selectedOrder?.id || ""}`}`}
        size="lg"
        footer={
          selectedOrder && (
            <>
              <Button variant="secondary" onClick={() => setSelectedOrder(null)}>
                Đóng
              </Button>
              {selectedOrder.detailedInvoices?.length > 0 && (
                <Button
                  variant="primary"
                  onClick={() => handleReorder(selectedOrder)}
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                >
                  Mua lại sản phẩm
                </Button>
              )}
            </>
          )
        }
      >
        {selectedOrder && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={selectedOrder.status} />
              <span className="text-xs font-mono text-[#71717A] tabular-nums">
                {selectedOrder.orderDate
                  ? new Date(selectedOrder.orderDate).toLocaleString("vi-VN")
                  : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-[2px] bg-[#F5F5F5] border border-[#E5E5E5] text-sm">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#71717A] mb-1 m-0">
                  Địa chỉ nhận hàng
                </p>
                <p className="text-[#0A0A0A] font-medium m-0">{selectedOrder.address || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#71717A] mb-1 m-0">
                  Ghi chú / Thanh toán
                </p>
                <p className="text-[#0A0A0A] m-0">{selectedOrder.note || "Không có ghi chú"}</p>
                {(selectedOrder.paymentMethod || selectedOrder.detailedInvoices?.[0]?.paymentMethod) && (() => {
                  const rawMethod = String(selectedOrder.paymentMethod || selectedOrder.detailedInvoices[0].paymentMethod || "COD").toUpperCase();
                  const rawStatus = String(selectedOrder.paymentStatus || "").toUpperCase();
                  const methodLabel = {
                    BANK_TRANSFER: "Ngân hàng / VietQR",
                    SEPAY_PG: "Cổng SePay",
                    PAYOS: "payOS / VietQR",
                    VNPAY: "VNPay",
                    ZALOPAY: "ZaloPay",
                    CARD: "Thẻ quốc tế",
                    COD: "Thanh toán khi nhận hàng",
                  }[rawMethod] || rawMethod;
                  const statusLabel = {
                    PAID: "Đã thanh toán",
                    PENDING: "Chờ thanh toán",
                    UNPAID: "Chưa thanh toán",
                    FAILED: "Thất bại",
                    EXPIRED: "Hết hạn",
                    REFUNDED: "Đã hoàn tiền",
                  }[rawStatus] || rawStatus;
                  return (
                    <p className="text-xs text-[#525252] mt-1 inline-flex items-center gap-1.5 m-0">
                      <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                      {methodLabel}
                      {statusLabel ? ` · ${statusLabel}` : ""}
                    </p>
                  );
                })()}
              </div>
            </div>

            {detailLoading ? (
              <TableSkeleton rows={2} cols={3} />
            ) : selectedOrder.detailedInvoices?.length > 0 ? (
              <ul className="divide-y divide-[#E5E5E5] border border-[#E5E5E5] rounded-[2px]">
                {selectedOrder.detailedInvoices.map((item, idx) => (
                  <li key={idx} className="p-3.5 flex items-center gap-3.5">
                    <ProductImage
                      src={item.productImages?.[0]}
                      alt={item.productName}
                      className="w-14 h-16 rounded-none object-cover bg-[#F5F5F5] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#0A0A0A] truncate m-0">
                        {item.productName}
                      </p>
                      <p className="text-xs font-mono text-[#71717A] mt-0.5 m-0">
                        Size {item.selectedSize || "Tiêu chuẩn"} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right font-mono text-sm font-bold text-[#0A0A0A] tabular-nums shrink-0">
                      {formatVND((item.unitPrice || 0) * (item.quantity || 1))}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#71717A]">Không có chi tiết dòng sản phẩm.</p>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-[#E5E5E5]">
              <span className="text-sm font-bold uppercase tracking-[0.06em] text-[#0A0A0A]">
                Tổng thanh toán
              </span>
              <span className="text-xl font-mono font-extrabold text-[#C8102E] tabular-nums">
                {formatVND(selectedOrder.totalAmount)}
              </span>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Reason Modal */}
      <Modal
        open={Boolean(cancelOrderTarget)}
        theme="store"
        onClose={() => !cancelling && setCancelOrderTarget(null)}
        title={`Hủy đơn hàng ${cancelOrderTarget?.invoiceId || ""}`}
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              disabled={cancelling}
              onClick={() => setCancelOrderTarget(null)}
            >
              Giữ lại đơn
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              onClick={handleConfirmCancel}
            >
              Xác nhận hủy
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="Lý do hủy đơn"
            required
            value={selectedReasonId}
            onChange={(e) => setSelectedReasonId(e.target.value)}
            options={cancelReasons.map((r) => ({
              value: String(r.id),
              label: r.reason,
            }))}
            placeholder="Chọn lý do..."
          />
          <TextArea
            label="Ghi chú thêm (tùy chọn)"
            rows={3}
            textareaClassName="resize-none"
            value={cancelNote}
            onChange={(e) => setCancelNote(e.target.value)}
            placeholder="Nhập thêm chi tiết nếu cần..."
          />
        </div>
      </Modal>
    </div>
  );
}

export default Checkorders;
