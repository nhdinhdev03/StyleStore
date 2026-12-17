import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  CreditCard,
  RotateCcw,
  Eye,
  Lock,
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import cancelReasonApi from "api/Admin/cancelReason/CancelReasonApi";
import { useShop, formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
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
  { key: "PENDING", label: "Đã tiếp nhận", Icon: Clock },
  { key: "SHIPPING", label: "Đang vận chuyển", Icon: Truck },
  { key: "DELIVERED", label: "Giao thành công", Icon: CheckCircle2 },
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
          : "Không thể tải danh sách đơn hàng từ máy chủ. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchOrders();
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
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (o) =>
          String(o.invoiceId || o.id || "").toLowerCase().includes(q) ||
          (o.address || "").toLowerCase().includes(q) ||
          (o.customerName || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [orders, activeTab, searchQuery]);

  const renderProgress = (status) => {
    const upper = String(status || "").toUpperCase();
    if (upper === "CANCELLED") {
      return (
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ss-danger)] bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] rounded-sm px-3 py-2">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Đơn hàng đã bị hủy</span>
        </div>
      );
    }

    const activeIdx =
      upper === "DELIVERED" ? 2 : upper === "SHIPPING" ? 1 : 0;

    return (
      <ol className="grid grid-cols-3 gap-2 pt-2">
        {TRACKING_STEPS.map(({ key, label, Icon }, idx) => {
          const done = idx <= activeIdx;
          return (
            <li
              key={key}
              className={`flex items-center gap-2 p-2.5 rounded-sm border text-xs ${
                done
                  ? "bg-brand-soft border-brand/30 text-ink font-semibold"
                  : "bg-canvas border-line-subtle text-ink-muted"
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${done ? "text-brand" : "text-ink-muted"}`}
                aria-hidden="true"
              />
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>
    );
  };

  return (
    <div className="bg-canvas min-h-[70dvh] pb-16">
      <div className="bg-surface border-b border-line">
        <div className="ss-container py-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Theo dõi đơn hàng" },
            ]}
            className="pt-0 pb-2"
          />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink">
                Đơn hàng của tôi
              </h1>
              <p className="text-sm text-ink-secondary mt-1">
                Theo dõi trạng thái xử lý và vận chuyển theo thời gian thực
              </p>
            </div>

            {isAuthenticated && (
              <div className="relative w-full md:w-72">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo mã đơn hoặc địa chỉ..."
                  aria-label="Tìm kiếm đơn hàng"
                  className="w-full min-h-[40px] pl-9 pr-3 text-sm bg-canvas border border-line rounded-sm focus:bg-surface focus:border-brand focus:outline-none"
                />
              </div>
            )}
          </div>

          {isAuthenticated && (
            <div
              role="tablist"
              aria-label="Lọc trạng thái đơn hàng"
              className="flex items-center gap-2 overflow-x-auto ss-no-scrollbar pt-5 mt-5 border-t border-line-subtle"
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
                    className={`px-3.5 min-h-[38px] rounded-xs text-xs font-semibold whitespace-nowrap border transition-colors ${
                      active
                        ? "bg-brand text-ink-inverse border-brand"
                        : "bg-surface text-ink-secondary border-line hover:border-brand hover:text-ink"
                    }`}
                  >
                    {tab.label} ({stats[tab.key] || 0})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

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
              const statusUpper = String(order.status || "").toUpperCase();
              const canCancel = statusUpper === "PENDING";

              return (
                <article
                  key={orderCode}
                  className="bg-surface border border-line rounded-md p-5 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line-subtle">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-base font-mono font-bold text-ink">
                        Đơn hàng {orderCode}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <span className="text-xs font-mono text-ink-muted">
                      {order.orderDate
                        ? new Date(order.orderDate).toLocaleString("vi-VN")
                        : ""}
                    </span>
                  </div>

                  {renderProgress(order.status)}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm pt-2">
                    <div className="flex flex-col gap-1 text-xs text-ink-secondary min-w-0">
                      {order.address && (
                        <p className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />
                          <span className="truncate">{order.address}</span>
                        </p>
                      )}
                      {order.note && (
                        <p className="text-ink-muted truncate">Ghi chú: {order.note}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-left sm:text-right mr-1">
                        <span className="block text-[11px] text-ink-muted">Tổng tiền</span>
                        <span className="text-base font-mono font-extrabold text-accent tabular-nums">
                          {formatVND(order.totalAmount)}
                        </span>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openOrderDetail(order)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Chi tiết
                      </Button>

                      {canCancel && (
                        <Button
                          variant="danger-outline"
                          size="sm"
                          onClick={() => openCancelDialog(order)}
                        >
                          Hủy đơn
                        </Button>
                      )}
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
              <span className="text-xs font-mono text-ink-muted">
                {selectedOrder.orderDate
                  ? new Date(selectedOrder.orderDate).toLocaleString("vi-VN")
                  : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-md bg-canvas border border-line-subtle text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1">
                  Địa chỉ nhận hàng
                </p>
                <p className="text-ink font-medium">{selectedOrder.address || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1">
                  Ghi chú / Thanh toán
                </p>
                <p className="text-ink">{selectedOrder.note || "Không có ghi chú"}</p>
                {selectedOrder.detailedInvoices?.[0]?.paymentMethod && (
                  <p className="text-xs text-ink-secondary mt-1 inline-flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                    {selectedOrder.detailedInvoices[0].paymentMethod}
                  </p>
                )}
              </div>
            </div>

            {detailLoading ? (
              <TableSkeleton rows={2} cols={3} />
            ) : selectedOrder.detailedInvoices?.length > 0 ? (
              <ul className="divide-y divide-line-subtle border border-line rounded-md">
                {selectedOrder.detailedInvoices.map((item, idx) => (
                  <li key={idx} className="p-3.5 flex items-center gap-3.5">
                    <ProductImage
                      src={item.productImages?.[0]}
                      alt={item.productName}
                      className="w-14 h-16 rounded-xs object-cover bg-surface-subtle shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs font-mono text-ink-muted mt-0.5">
                        Size {item.selectedSize || "Tiêu chuẩn"} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right font-mono text-sm font-bold text-ink tabular-nums shrink-0">
                      {formatVND((item.unitPrice || 0) * (item.quantity || 1))}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">Không có chi tiết dòng sản phẩm.</p>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-line">
              <span className="font-display font-bold text-ink">Tổng thanh toán</span>
              <span className="text-xl font-mono font-extrabold text-accent tabular-nums">
                {formatVND(selectedOrder.totalAmount)}
              </span>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Reason Modal */}
      <Modal
        open={Boolean(cancelOrderTarget)}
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
            rows={2}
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
