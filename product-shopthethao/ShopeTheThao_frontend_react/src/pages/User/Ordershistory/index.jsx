import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { History, Search, ArrowUpDown, Lock, RotateCcw, Eye, X, QrCode } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import { useShop, formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";
import {
  Breadcrumb,
  Button,
  StatusBadge,
  Modal,
  EmptyState,
  ErrorState,
  TableSkeleton,
  ProductImage,
} from "components/ui";

const Ordershistory = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { products, addToCart } = useShop();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortDesc, setSortDesc] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchHistory = useCallback(async () => {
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
      setError(getFriendlyApiError(err, CONNECTING_MESSAGE));
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchHistory();
    const onReconnected = () => fetchHistory();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => window.removeEventListener("ss:be-reconnected", onReconnected);
  }, [fetchHistory]);

  const openDetail = async (order) => {
    setSelectedOrder(order);
    const numericId = Number(String(order.invoiceId || order.id).replace("#", ""));
    if (!Number.isFinite(numericId)) return;
    try {
      const res = await axiosClient.get(`/invoice/get/${numericId}`);
      if (res.data) setSelectedOrder({ ...order, ...res.data });
    } catch {
      // keep existing order summary
    }
  };

  const handleReorder = (order) => {
    const items = order?.detailedInvoices || [];
    items.forEach((item) => {
      const matched = products.find((p) => String(p.id) === String(item.productId));
      if (matched) {
        addToCart(matched, {
          quantity: item.quantity || 1,
          selectedSize: item.selectedSize,
          silent: true,
        });
      }
    });
    message.success("Đã thêm sản phẩm vào giỏ hàng.");
    navigate(ROUTES.USER.CART);
  };

  const hasFilters = Boolean(searchQuery.trim() || dateFrom || dateTo);

  const groupedOrders = useMemo(() => {
    let list = [...orders];
    if (searchQuery.trim()) {
      list = list.filter((o) =>
        matchesVietnamese(searchQuery, o.invoiceId, o.id, o.address, o.customerName)
      );
    }
    if (dateFrom) {
      const from = new Date(dateFrom);
      list = list.filter((o) => o.orderDate && new Date(o.orderDate) >= from);
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      list = list.filter((o) => o.orderDate && new Date(o.orderDate) <= to);
    }

    list.sort((a, b) => {
      const tA = a.orderDate ? new Date(a.orderDate).getTime() : 0;
      const tB = b.orderDate ? new Date(b.orderDate).getTime() : 0;
      return sortDesc ? tB - tA : tA - tB;
    });

    return list.reduce((groups, order) => {
      const key = order.orderDate
        ? new Date(order.orderDate).toLocaleDateString("vi-VN", {
            month: "long",
            year: "numeric",
          })
        : "Khác";
      if (!groups[key]) groups[key] = [];
      groups[key].push(order);
      return groups;
    }, {});
  }, [orders, searchQuery, dateFrom, dateTo, sortDesc]);

  const completedCount = useMemo(
    () => orders.filter((o) => String(o.status).toUpperCase() === "DELIVERED").length,
    [orders]
  );

  const totalSpent = useMemo(
    () =>
      orders
        .filter((o) => !["CANCELLED", "RETURNED"].includes(String(o.status).toUpperCase()))
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    [orders]
  );

  return (
    <div className="bg-white min-h-[70dvh] pb-16">
      {/* Dark Athletic Hero Header */}
      <div className="bg-[#0A0A0A] text-white border-b border-white/10">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Lịch sử mua hàng" },
            ]}
            className="pt-0 pb-3 [&_a]:!text-white/60 [&_a:hover]:!text-white [&_span]:!text-white [&_svg]:!text-white/40"
          />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <h1 className="ss-athletic-heading text-[2rem] sm:text-[2.75rem] font-extrabold text-white leading-none m-0">
                Lịch Sử Mua Hàng
              </h1>
              <p className="text-[13px] text-white/70 mt-2 m-0">
                Tổng hợp toàn bộ giao dịch theo mốc thời gian
              </p>
            </div>

            {isAuthenticated && (
              <div className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-2 sm:gap-3 shrink-0 w-full sm:w-auto">
                <div className="px-3 sm:px-3.5 py-2.5 bg-white/[0.06] border border-white/10 rounded-[2px] min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/60">
                    Tổng đơn
                  </span>
                  <span className="block text-xl font-mono font-extrabold text-white tabular-nums leading-tight mt-0.5">
                    {orders.length}
                  </span>
                </div>
                <div className="px-3 sm:px-3.5 py-2.5 bg-white/[0.06] border border-white/10 rounded-[2px] min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/60">
                    Hoàn tất
                  </span>
                  <span className="block text-xl font-mono font-extrabold text-[#34D399] tabular-nums leading-tight mt-0.5">
                    {completedCount}
                  </span>
                </div>
                <div className="col-span-2 min-[380px]:col-span-1 px-3 sm:px-3.5 py-2.5 bg-white/[0.06] border border-white/10 rounded-[2px] min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/60">
                    Chi tiêu
                  </span>
                  <span className="block text-base sm:text-xl font-mono font-extrabold text-white tabular-nums leading-tight mt-0.5 ss-price truncate">
                    {formatVND(totalSpent)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      {isAuthenticated && (
        <div className="bg-[#FAFAFA] border-b border-[#E5E5E5]">
          <div className="ss-container py-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
              <Search
                className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mã đơn hàng hoặc địa chỉ..."
                aria-label="Tìm lịch sử đơn hàng"
                className="w-full min-h-[42px] pl-9 pr-10 text-[16px] md:text-sm bg-white border border-[#D4D4D4] rounded-[2px] text-[#0A0A0A] placeholder:text-[#8F8F8F] focus:border-[#0A0A0A] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-[2px] text-[#71717A] hover:text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Từ ngày"
                className="flex-1 sm:flex-none min-w-0 min-h-[42px] px-2.5 text-base md:text-xs bg-white border border-[#D4D4D4] rounded-[2px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
              />
              <span className="text-xs text-[#71717A]">–</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Đến ngày"
                className="flex-1 sm:flex-none min-w-0 min-h-[42px] px-2.5 text-base md:text-xs bg-white border border-[#D4D4D4] rounded-[2px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
              />
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSortDesc((v) => !v)}
              leftIcon={<ArrowUpDown className="w-3.5 h-3.5" />}
              className="!rounded-[2px] uppercase tracking-[0.04em]"
            >
              {sortDesc ? "Mới nhất" : "Cũ nhất"}
            </Button>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="text-xs font-bold uppercase tracking-[0.05em] text-[#C8102E] hover:opacity-75 bg-transparent border-0 px-2 py-1 cursor-pointer"
              >
                Đặt lại
              </button>
            )}
          </div>
        </div>
      )}

      {/* Timeline List */}
      <div className="ss-container pt-8">
        {!isAuthenticated ? (
          <EmptyState
            icon={<Lock className="w-6 h-6" />}
            title="Đăng nhập để xem lịch sử mua hàng"
            description="Lịch sử giao dịch được bảo mật theo tài khoản cá nhân của bạn."
            action={
              <Button
                variant="primary"
                onClick={() =>
                  navigate(ROUTES.AUTH.LOGIN, {
                    state: { from: ROUTES.USER.ORDERHISTORY },
                  })
                }
              >
                Đăng nhập ngay
              </Button>
            }
          />
        ) : loading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={fetchHistory} />
        ) : Object.keys(groupedOrders).length === 0 ? (
          <EmptyState
            icon={<History className="w-6 h-6" />}
            title="Chưa có giao dịch phù hợp"
            description="Bạn chưa có đơn hàng nào hoặc không có đơn trong khoảng thời gian đã chọn."
            action={
              <Button variant="primary" onClick={() => navigate("/products")}>
                Khám phá sản phẩm
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-7">
            {Object.entries(groupedOrders).map(([monthLabel, monthList]) => (
              <section key={monthLabel}>
                <div className="flex items-center justify-between gap-3 mb-2.5 pb-2 border-b-2 border-[#0A0A0A]">
                  <h2 className="ss-athletic-heading text-lg font-extrabold text-[#0A0A0A] m-0 leading-none">
                    {monthLabel}
                  </h2>
                  <span className="text-[11.5px] font-mono font-bold uppercase tracking-[0.06em] text-[#71717A] tabular-nums">
                    {monthList.length} đơn
                  </span>
                </div>

                <div className="bg-white border border-[#E5E5E5] divide-y divide-[#E5E5E5]">
                  {monthList.map((order) => {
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

                    return (
                    <div
                      key={order.invoiceId || order.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-mono font-extrabold text-[#0A0A0A]">
                            {order.invoiceId || `#${order.id}`}
                          </span>
                          <StatusBadge status={order.status} size="xs" />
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
                          <span className="text-xs font-mono text-[#71717A] tabular-nums">
                            {order.orderDate
                              ? new Date(order.orderDate).toLocaleString("vi-VN")
                              : ""}
                          </span>
                        </div>
                        <p className="text-xs text-[#525252] truncate m-0">
                          {order.address}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F0F0F0] shrink-0">
                        <span className="text-base font-mono font-extrabold text-[#0A0A0A] tabular-nums ss-price mr-1">
                          {formatVND(order.totalAmount)}
                        </span>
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
                          onClick={() => openDetail(order)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                          className="!rounded-[2px] uppercase tracking-[0.04em]"
                        >
                          Xem
                        </Button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        theme="store"
        onClose={() => setSelectedOrder(null)}
        title={`Đơn hàng ${selectedOrder?.invoiceId || ""}`}
        size="md"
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
                  Mua lại
                </Button>
              )}
            </>
          )
        }
      >
        {selectedOrder && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedOrder.status} />
              <span className="text-xs font-mono text-[#71717A] tabular-nums">
                {selectedOrder.orderDate
                  ? new Date(selectedOrder.orderDate).toLocaleString("vi-VN")
                  : ""}
              </span>
            </div>
            <div className="p-3.5 rounded-[2px] bg-[#F5F5F5] border border-[#E5E5E5]">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#71717A] mb-1 m-0">
                Địa chỉ nhận hàng
              </p>
              <p className="text-sm text-[#0A0A0A] m-0">{selectedOrder.address}</p>
            </div>
            {selectedOrder.detailedInvoices?.length > 0 && (
              <ul className="divide-y divide-[#E5E5E5] border border-[#E5E5E5] rounded-[2px]">
                {selectedOrder.detailedInvoices.map((item, idx) => (
                  <li key={idx} className="p-3 flex items-center gap-3">
                    <ProductImage
                      src={item.productImages?.[0]}
                      alt={item.productName}
                      className="w-12 h-14 rounded-none object-cover bg-[#F5F5F5] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#0A0A0A] truncate m-0">
                        {item.productName}
                      </p>
                      <p className="text-xs font-mono text-[#71717A] mt-0.5 m-0">
                        Size {item.selectedSize || "—"} × {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-mono font-bold text-[#0A0A0A] tabular-nums shrink-0">
                      {formatVND((item.unitPrice || 0) * (item.quantity || 1))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center justify-between pt-3 border-t border-[#E5E5E5]">
              <span className="text-sm font-bold uppercase tracking-[0.06em] text-[#0A0A0A]">
                Tổng cộng
              </span>
              <span className="text-lg font-mono font-extrabold text-[#C8102E] tabular-nums">
                {formatVND(selectedOrder.totalAmount)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Ordershistory;
