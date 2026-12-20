import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { History, Search, ArrowUpDown, Lock, RotateCcw, Eye } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import axiosClient from "api/global/axiosClient";
import { useShop, formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ROUTES } from "constants/routeConstants";
import { matchesVietnamese } from "utils/vietnameseSearch";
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
    } catch {
      setError("Không thể tải lịch sử mua hàng từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchHistory();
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
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Lịch sử mua hàng" },
            ]}
            className="pt-0 pb-3"
          />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="ss-athletic-heading text-[2rem] sm:text-[2.75rem] font-extrabold text-[#0A0A0A] leading-none m-0">
                Lịch Sử Mua Hàng
              </h1>
              <p className="text-sm text-[#525252] mt-2 m-0">
                Tổng hợp toàn bộ giao dịch theo mốc thời gian
              </p>
            </div>

            {isAuthenticated && (
              <div className="flex items-center gap-6">
                <div>
                  <span className="block text-[12.5px] uppercase tracking-[0.06em] text-ink-muted">
                    Tổng đơn
                  </span>
                  <span className="text-xl font-mono font-bold text-ink tabular-nums">
                    {orders.length}
                  </span>
                </div>
                <div>
                  <span className="block text-[12.5px] uppercase tracking-[0.06em] text-ink-muted">
                    Đã hoàn thành
                  </span>
                  <span className="text-xl font-mono font-bold text-[var(--ss-success)] tabular-nums">
                    {completedCount}
                  </span>
                </div>
                <div>
                  <span className="block text-[12.5px] uppercase tracking-[0.06em] text-ink-muted">
                    Tổng chi tiêu
                  </span>
                  <span className="text-xl font-mono font-bold text-accent tabular-nums">
                    {formatVND(totalSpent)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {isAuthenticated && (
            <div className="flex flex-wrap items-center gap-2.5 pt-5 mt-5 border-t border-line-subtle">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Mã đơn hàng hoặc địa chỉ..."
                  aria-label="Tìm lịch sử đơn hàng"
                  className="w-full min-h-[40px] pl-9 pr-3 text-sm bg-canvas border border-line rounded-sm focus:bg-surface focus:border-brand focus:outline-none"
                />
              </div>

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Từ ngày"
                className="min-h-[40px] px-3 text-xs bg-surface border border-line rounded-sm"
              />
              <span className="text-xs text-ink-muted">đến</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Đến ngày"
                className="min-h-[40px] px-3 text-xs bg-surface border border-line rounded-sm"
              />

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSortDesc((v) => !v)}
                leftIcon={<ArrowUpDown className="w-3.5 h-3.5" />}
              >
                {sortDesc ? "Mới nhất" : "Cũ nhất"}
              </Button>
            </div>
          )}
        </div>
      </div>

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
          <div className="flex flex-col gap-8">
            {Object.entries(groupedOrders).map(([monthLabel, monthList]) => (
              <section key={monthLabel}>
                <h2 className="text-xs font-mono font-bold uppercase tracking-[0.1em] text-ink-muted mb-3">
                  {monthLabel} ({monthList.length})
                </h2>
                <div className="bg-white border border-[#E5E5E5] divide-y divide-[#E5E5E5]">
                  {monthList.map((order) => (
                    <div
                      key={order.invoiceId || order.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono font-bold text-ink">
                            {order.invoiceId || `#${order.id}`}
                          </span>
                          <StatusBadge status={order.status} size="xs" />
                          <span className="text-xs font-mono text-ink-muted">
                            {order.orderDate
                              ? new Date(order.orderDate).toLocaleString("vi-VN")
                              : ""}
                          </span>
                        </div>
                        <p className="text-xs text-ink-secondary truncate">
                          {order.address}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-base font-mono font-bold text-ink tabular-nums">
                          {formatVND(order.totalAmount)}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openDetail(order)}
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Xem
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedOrder)}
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
              <span className="text-xs font-mono text-ink-muted">
                {selectedOrder.orderDate
                  ? new Date(selectedOrder.orderDate).toLocaleString("vi-VN")
                  : ""}
              </span>
            </div>
            <p className="text-sm text-ink-secondary">{selectedOrder.address}</p>
            {selectedOrder.detailedInvoices?.length > 0 && (
              <ul className="divide-y divide-line-subtle border border-line rounded-sm">
                {selectedOrder.detailedInvoices.map((item, idx) => (
                  <li key={idx} className="p-3 flex items-center gap-3">
                    <ProductImage
                      src={item.productImages?.[0]}
                      alt={item.productName}
                      className="w-12 h-14 rounded-xs object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs font-mono text-ink-muted">
                        Size {item.selectedSize || "—"} × {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-mono font-bold tabular-nums">
                      {formatVND((item.unitPrice || 0) * (item.quantity || 1))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-between pt-3 border-t border-line font-bold">
              <span>Tổng cộng</span>
              <span className="font-mono text-accent tabular-nums">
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
