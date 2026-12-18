import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  Receipt,
  Package,
  Users,
  ArrowUpRight,
  Clock,
  AlertTriangle,
  RefreshCw,
  BarChart3,
  ClipboardList,
} from "lucide-react";
import axiosClient from "api/global/axiosClient";
import userHistoryApi from "api/Admin/UserHistory/userHistoryApi";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { Button, StatusBadge, Skeleton, ErrorState } from "components/ui";

const AdminIndex = () => {
  const { user } = useAuth();
  const isAdmin = useMemo(() => {
    const roles =
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles();
    return isStrictAdmin(roles);
  }, [user?.roles]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [partialWarning, setPartialWarning] = useState(null);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    shippingOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    totalProducts: 0,
    lowStockProducts: 0,
    totalCustomers: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [activities, setActivities] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    setPartialWarning(null);
    try {
      const [
        pendingRes,
        shippingRes,
        deliveredRes,
        cancelledRes,
        productsRes,
        accountsRes,
        adminActRes,
      ] = await Promise.allSettled([
        axiosClient.get("/invoice/pending?page=1&limit=50"),
        axiosClient.get("/invoice/shipping?page=1&limit=50"),
        axiosClient.get("/invoice/delivered?page=1&limit=50"),
        axiosClient.get("/invoice/cancelled?page=1&limit=50"),
        axiosClient.get("/products/get/all"),
        axiosClient.get("/accounts?page=1&limit=1&role=USER"),
        isAdmin
          ? userHistoryApi.getAlladminactivities()
          : userHistoryApi.getAllauthactivities(),
      ]);

      const coreResults = [
        pendingRes,
        shippingRes,
        deliveredRes,
        cancelledRes,
        productsRes,
        accountsRes,
      ];
      const coreSucceededCount = coreResults.filter((r) => r.status === "fulfilled").length;
      if (coreSucceededCount === 0) {
        setError("Không thể tải số liệu tổng quan từ máy chủ. Vui lòng kiểm tra kết nối hoặc đăng nhập lại.");
        return;
      }

      const failedParts = [];
      if (
        pendingRes.status === "rejected" ||
        shippingRes.status === "rejected" ||
        deliveredRes.status === "rejected" ||
        cancelledRes.status === "rejected"
      ) {
        failedParts.push("đơn hàng");
      }
      if (productsRes.status === "rejected") failedParts.push("sản phẩm");
      if (accountsRes.status === "rejected") failedParts.push("tài khoản");
      if (adminActRes.status === "rejected") {
        failedParts.push(isAdmin ? "nhật ký quản trị" : "lịch sử đăng nhập");
      }
      if (failedParts.length > 0) {
        setPartialWarning(`Một số nguồn dữ liệu chưa đồng bộ được (${failedParts.join(", ")}).`);
      }

      const extractList = (r) =>
        r.status === "fulfilled" && Array.isArray(r.value?.data?.data)
          ? r.value.data.data
          : [];
      const extractTotal = (r) =>
        r.status === "fulfilled" ? Number(r.value?.data?.totalItems ?? 0) : 0;

      const pendingList = extractList(pendingRes);
      const shippingList = extractList(shippingRes);
      const deliveredList = extractList(deliveredRes);

      const pendingCount = extractTotal(pendingRes);
      const shippingCount = extractTotal(shippingRes);
      const deliveredCount = extractTotal(deliveredRes);
      const cancelledCount = extractTotal(cancelledRes);

      const revenueOrders = [...deliveredList, ...shippingList, ...pendingList];
      const totalRevenue = revenueOrders.reduce(
        (sum, o) => sum + Number(o.totalAmount || 0),
        0
      );

      const productList =
        productsRes.status === "fulfilled" && Array.isArray(productsRes.value?.data)
          ? productsRes.value.data
          : [];

      const lowStockProducts = productList.filter((p) => {
        const sizeSum =
          Array.isArray(p.sizes) && p.sizes.length > 0
            ? p.sizes.reduce((s, x) => s + Number(x.quantity || 0), 0)
            : Number(p.quantity || 0);
        return sizeSum <= 10;
      }).length;

      const totalCustomers =
        accountsRes.status === "fulfilled"
          ? Number(accountsRes.value?.data?.totalItems ?? 0)
          : 0;

      setStats({
        totalRevenue,
        totalOrders: pendingCount + shippingCount + deliveredCount + cancelledCount,
        pendingOrders: pendingCount,
        shippingOrders: shippingCount,
        deliveredOrders: deliveredCount,
        cancelledOrders: cancelledCount,
        totalProducts: productList.length,
        lowStockProducts,
        totalCustomers,
      });

      const mergedOrders = [
        ...pendingList,
        ...shippingList,
        ...deliveredList,
      ]
        .sort(
          (a, b) =>
            new Date(b.orderDate || 0).getTime() -
            new Date(a.orderDate || 0).getTime()
        )
        .slice(0, 6);
      setRecentOrders(mergedOrders);

      const rawActivities =
        adminActRes.status === "fulfilled"
          ? adminActRes.value?.data?.content ?? adminActRes.value?.data ?? []
          : [];
      setActivities(Array.isArray(rawActivities) ? rawActivities.slice(0, 6) : []);
    } catch {
      setError("Không thể tải số liệu tổng quan từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpiCards = useMemo(
    () => [
      {
        label: "Doanh thu ghi nhận",
        value: formatVND(stats.totalRevenue),
        sub: `${stats.deliveredOrders} đơn đã giao · ${stats.shippingOrders} đang giao`,
        Icon: Banknote,
        accent: "text-accent",
      },
      {
        label: "Tổng đơn hàng",
        value: stats.totalOrders.toLocaleString("vi-VN"),
        sub: `${stats.pendingOrders} đơn chờ xác nhận`,
        Icon: Receipt,
        accent: "text-brand",
      },
      {
        label: "Danh mục sản phẩm",
        value: stats.totalProducts.toLocaleString("vi-VN"),
        sub:
          stats.lowStockProducts > 0
            ? `${stats.lowStockProducts} sản phẩm tồn kho thấp (≤10)`
            : "Tồn kho ổn định",
        Icon: Package,
        accent: stats.lowStockProducts > 0 ? "text-[var(--ss-warning)]" : "text-brand",
      },
      {
        label: "Tài khoản khách hàng",
        value: stats.totalCustomers.toLocaleString("vi-VN"),
        sub: "Đã đăng ký trên hệ thống",
        Icon: Users,
        accent: "text-brand",
      },
    ],
    [stats]
  );

  const statusBars = useMemo(() => {
    const total = Math.max(1, stats.totalOrders);
    return [
      { label: "Chờ xác nhận", count: stats.pendingOrders, pct: Math.round((stats.pendingOrders / total) * 100), color: "bg-amber-600" },
      { label: "Đang giao", count: stats.shippingOrders, pct: Math.round((stats.shippingOrders / total) * 100), color: "bg-blue-600" },
      { label: "Đã giao", count: stats.deliveredOrders, pct: Math.round((stats.deliveredOrders / total) * 100), color: "bg-emerald-700" },
      { label: "Đã hủy", count: stats.cancelledOrders, pct: Math.round((stats.cancelledOrders / total) * 100), color: "bg-red-700" },
    ];
  }, [stats]);

  if (error) {
    return <ErrorState description={error} onRetry={loadDashboard} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-ink">
            Tổng quan vận hành
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Số liệu thực tế đồng bộ trực tiếp từ cơ sở dữ liệu StyleStore
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadDashboard}
            loading={loading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Làm mới
          </Button>
          <Link
            to={ADMIN_ROUTES.ANALYTICS.CHARTS}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-sm bg-brand text-ink-inverse text-xs font-semibold hover:bg-brand-hover transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Phân tích chi tiết</span>
          </Link>
        </div>
      </div>

      {/* Partial sync warning */}
      {partialWarning && !loading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-sm bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] text-xs text-[var(--ss-warning)]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {partialWarning}
          </span>
          <button
            type="button"
            onClick={loadDashboard}
            className="font-semibold underline hover:opacity-80 bg-transparent border-0"
          >
            Tải lại
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading
          ? [0, 1, 2, 3].map((i) => (
              <div key={i} className="p-5 rounded-md border border-line bg-surface">
                <Skeleton className="h-3 w-24 mb-3" />
                <Skeleton className="h-7 w-32 mb-2" />
                <Skeleton className="h-3 w-40" />
              </div>
            ))
          : kpiCards.map(({ label, value, sub, Icon, accent }) => (
              <div
                key={label}
                className="p-5 rounded-md border border-line bg-surface hover:border-line-strong hover:shadow-ss-xs transition-[border-color,box-shadow] duration-fast flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="ss-micro text-ink-muted">
                    {label}
                  </span>
                  <span className="w-8 h-8 rounded-sm bg-surface-subtle inline-flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${accent}`} aria-hidden="true" />
                  </span>
                </div>
                <div className="text-2xl font-mono font-bold text-ink ss-price">
                  {value}
                </div>
                <p className="text-xs text-ink-secondary">{sub}</p>
              </div>
            ))}
      </div>

      {/* Order Pipeline & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-md border border-line bg-surface flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-bold text-ink">
              Phân bổ trạng thái đơn hàng
            </h2>
            <Link
              to={ADMIN_ROUTES.INVOICES.LIST}
              className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
            >
              Quản lý đơn hàng
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {statusBars.map((item) => (
              <div key={item.label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">{item.label}</span>
                  <span className="font-mono text-ink-secondary tabular-nums">
                    {item.count} đơn ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    className={`h-full w-full rounded-full origin-left transition-transform duration-base ease-editorial ${item.color}`}
                    style={{ transform: `scaleX(${item.pct / 100})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-md border border-line bg-surface flex flex-col gap-3">
          <h2 className="text-sm font-display font-bold text-ink">
            Thao tác nhanh
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: "Quản lý sản phẩm", to: ADMIN_ROUTES.CATALOG.PRODUCTS, Icon: Package },
              { label: "Duyệt đơn hàng", to: ADMIN_ROUTES.INVOICES.LIST, Icon: Receipt },
              { label: "Nhập kho mới", to: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS, Icon: ClipboardList },
              { label: "Biểu đồ doanh thu", to: ADMIN_ROUTES.ANALYTICS.CHARTS, Icon: BarChart3 },
            ].map(({ label, to, Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex flex-col gap-2 p-3.5 rounded-sm border border-line bg-canvas hover:border-brand hover:bg-surface transition-colors"
              >
                <Icon className="w-4 h-4 text-accent" aria-hidden="true" />
                <span className="text-xs font-semibold text-ink">{label}</span>
              </Link>
            ))}
          </div>
          {stats.lowStockProducts > 0 && (
            <div className="mt-auto p-3 rounded-sm bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] flex items-center gap-2 text-xs text-[var(--ss-warning)]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Có <strong>{stats.lowStockProducts}</strong> sản phẩm sắp hết hàng — nên kiểm tra nhập kho.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders + Admin Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 p-5 rounded-md border border-line bg-surface">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-display font-bold text-ink">
              Đơn hàng gần đây
            </h2>
            <Link
              to={ADMIN_ROUTES.INVOICES.LIST}
              className="text-xs font-semibold text-ink-secondary hover:text-ink"
            >
              Xem tất cả →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              Chưa có đơn hàng nào được ghi nhận.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase text-ink-muted">
                    <th className="py-2 pr-3 font-semibold">Mã đơn</th>
                    <th className="py-2 pr-3 font-semibold">Khách hàng</th>
                    <th className="py-2 pr-3 font-semibold">Trạng thái</th>
                    <th className="py-2 text-right font-semibold">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {recentOrders.map((o) => (
                    <tr key={o.invoiceId || o.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-ink">
                        {o.invoiceId || `#${o.id}`}
                      </td>
                      <td className="py-2.5 pr-3 text-ink-secondary truncate max-w-[160px]">
                        {o.customerName || "—"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={o.status} size="xs" />
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold tabular-nums">
                        {formatVND(o.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="xl:col-span-5 p-5 rounded-md border border-line bg-surface">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-display font-bold text-ink">
              {isAdmin ? "Hoạt động quản trị gần nhất" : "Lịch sử đăng nhập gần nhất"}
            </h2>
            <Link
              to={ADMIN_ROUTES.USERS.HISTORY}
              className="text-xs font-semibold text-ink-secondary hover:text-ink"
            >
              {isAdmin ? "Nhật ký →" : "Lịch sử →"}
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              Chưa có nhật ký hoạt động mới.
            </p>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {activities.map((act, idx) => (
                <li key={act.idHistory || idx} className="py-2.5 flex items-start gap-2.5">
                  <Clock className="w-3.5 h-3.5 text-ink-muted mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-ink line-clamp-2">
                      {act.note || act.actionType || "Hoạt động hệ thống"}
                    </p>
                    <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                      {act.username || act.userId || "Hệ thống"} ·{" "}
                      {act.historyDateTime
                        ? new Date(act.historyDateTime).toLocaleString("vi-VN")
                        : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminIndex;
