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
  CheckCircle2,
  Truck,
  XCircle,
  Plus,
} from "lucide-react";
import axiosClient from "api/global/axiosClient";
import userHistoryApi from "api/Admin/UserHistory/userHistoryApi";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import { ADMIN_ACTIONS, getRoleMeta } from "hooks/roles";
import {
  canAccessAdminRoute,
  canPerformAction,
  getHighestRole,
  getStoredRoles,
  isStrictAdmin,
} from "utils/roleManager";
import {
  Button,
  StatusBadge,
  Skeleton,
  ErrorState,
  ProductImage,
  Avatar,
  resolveProductImage,
} from "components/ui";
import NotificationDetailModal from "components/Admin/Notifications/NotificationDetailModal";
import {
  buildReadableActivitySummary,
  canViewerSeeHistoryRecord,
  formatRelativeTimeVi,
} from "utils/activityLogHelpers";

const AdminIndex = () => {
  const { user } = useAuth();

  const roles = useMemo(
    () =>
      Array.isArray(user?.roles) && user.roles.length > 0
        ? user.roles
        : getStoredRoles(),
    [user?.roles]
  );

  const isAdmin = useMemo(() => isStrictAdmin(roles), [roles]);
  const highestRole = useMemo(() => getHighestRole(roles), [roles]);
  const roleLabel = useMemo(
    () => getRoleMeta(highestRole).label || "Vận hành",
    [highestRole]
  );

  const perms = useMemo(
    () => ({
      charts: canAccessAdminRoute(roles, ADMIN_ROUTES.ANALYTICS.CHARTS),
      orders: canAccessAdminRoute(roles, ADMIN_ROUTES.INVOICES.LIST),
      products: canAccessAdminRoute(roles, ADMIN_ROUTES.CATALOG.PRODUCTS),
      stockReceipts: canAccessAdminRoute(roles, ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS),
      accounts: canAccessAdminRoute(roles, ADMIN_ROUTES.USERS.ACCOUNTS),
      history: canAccessAdminRoute(roles, ADMIN_ROUTES.USERS.HISTORY),
      createProduct: canPerformAction(roles, ADMIN_ACTIONS.PRODUCTS_CREATE),
      createStockReceipt: canPerformAction(roles, ADMIN_ACTIONS.STOCK_RECEIPTS_CREATE),
    }),
    [roles]
  );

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
  const [lowStockItems, setLowStockItems] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    setPartialWarning(null);

    const needsOrderData = perms.orders || perms.charts;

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
        needsOrderData
          ? axiosClient.get("/invoice/pending?page=1&limit=50")
          : Promise.resolve(null),
        needsOrderData
          ? axiosClient.get("/invoice/shipping?page=1&limit=50")
          : Promise.resolve(null),
        needsOrderData
          ? axiosClient.get("/invoice/delivered?page=1&limit=50")
          : Promise.resolve(null),
        needsOrderData
          ? axiosClient.get("/invoice/cancelled?page=1&limit=50")
          : Promise.resolve(null),
        perms.products
          ? axiosClient.get("/products/get/all")
          : Promise.resolve(null),
        perms.accounts
          ? axiosClient.get("/accounts?page=1&limit=1&role=USER")
          : Promise.resolve(null),
        perms.history
          ? isAdmin
            ? userHistoryApi.getAlladminactivities()
            : userHistoryApi.getAllauthactivities()
          : Promise.resolve(null),
      ]);

      const activeCoreChecks = [];
      if (needsOrderData) {
        activeCoreChecks.push(pendingRes, shippingRes, deliveredRes, cancelledRes);
      }
      if (perms.products) activeCoreChecks.push(productsRes);
      if (perms.accounts) activeCoreChecks.push(accountsRes);

      if (
        activeCoreChecks.length > 0 &&
        activeCoreChecks.filter((r) => r.status === "fulfilled").length === 0
      ) {
        setError(
          "Không thể tải số liệu tổng quan từ máy chủ. Vui lòng kiểm tra kết nối hoặc đăng nhập lại."
        );
        return;
      }

      const failedParts = [];
      if (
        needsOrderData &&
        (pendingRes.status === "rejected" ||
          shippingRes.status === "rejected" ||
          deliveredRes.status === "rejected" ||
          cancelledRes.status === "rejected")
      ) {
        failedParts.push("đơn hàng");
      }
      if (perms.products && productsRes.status === "rejected") failedParts.push("sản phẩm");
      if (perms.accounts && accountsRes.status === "rejected") failedParts.push("tài khoản");
      if (perms.history && adminActRes.status === "rejected") {
        failedParts.push(isAdmin ? "nhật ký quản trị" : "lịch sử đăng nhập");
      }
      if (failedParts.length > 0) {
        setPartialWarning(
          `Một số nguồn dữ liệu chưa đồng bộ được (${failedParts.join(", ")}).`
        );
      }

      const extractList = (r) =>
        r.status === "fulfilled" && Array.isArray(r.value?.data?.data)
          ? r.value.data.data
          : [];
      const extractTotal = (r) =>
        r.status === "fulfilled" ? Number(r.value?.data?.totalItems ?? 0) : 0;

      const pendingList = needsOrderData ? extractList(pendingRes) : [];
      const shippingList = needsOrderData ? extractList(shippingRes) : [];
      const deliveredList = needsOrderData ? extractList(deliveredRes) : [];

      const pendingCount = needsOrderData ? extractTotal(pendingRes) : 0;
      const shippingCount = needsOrderData ? extractTotal(shippingRes) : 0;
      const deliveredCount = needsOrderData ? extractTotal(deliveredRes) : 0;
      const cancelledCount = needsOrderData ? extractTotal(cancelledRes) : 0;

      const revenueOrders = [...deliveredList, ...shippingList, ...pendingList];
      const totalRevenue = revenueOrders.reduce(
        (sum, o) => sum + Number(o.totalAmount || 0),
        0
      );

      const productList =
        perms.products &&
        productsRes.status === "fulfilled" &&
        Array.isArray(productsRes.value?.data)
          ? productsRes.value.data
          : [];

      const enrichedProducts = productList.map((p) => {
        const totalStock =
          Array.isArray(p.sizes) && p.sizes.length > 0
            ? p.sizes.reduce((s, x) => s + Number(x.quantity || 0), 0)
            : Number(p.quantity || 0);
        const firstImg =
          Array.isArray(p.images) && p.images.length > 0
            ? p.images[0]?.imageUrl || p.images[0]
            : null;
        return {
          id: p.id,
          name: p.name,
          category: p.categorie?.name || "Sản phẩm",
          stock: totalStock,
          thumbnail: firstImg ? resolveProductImage(firstImg) : null,
        };
      });

      const lowStockList = enrichedProducts
        .filter((p) => p.stock <= 15)
        .sort((a, b) => a.stock - b.stock);

      setLowStockItems(lowStockList.slice(0, 5));

      const totalCustomers =
        perms.accounts && accountsRes.status === "fulfilled"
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
        lowStockProducts: lowStockList.length,
        totalCustomers,
      });

      const mergedOrders = perms.orders
        ? [...pendingList, ...shippingList, ...deliveredList]
            .sort(
              (a, b) =>
                new Date(b.orderDate || 0).getTime() -
                new Date(a.orderDate || 0).getTime()
            )
            .slice(0, 6)
        : [];
      setRecentOrders(mergedOrders);

      const rawActivities =
        perms.history && adminActRes.status === "fulfilled"
          ? adminActRes.value?.data?.content ?? adminActRes.value?.data ?? []
          : [];
      const scopedActivities = Array.isArray(rawActivities)
        ? rawActivities.filter((item) =>
            canViewerSeeHistoryRecord(item, roles, user?.id)
          )
        : [];
      setActivities(scopedActivities.slice(0, 6));
    } catch {
      setError("Không thể tải số liệu tổng quan từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, perms, roles, user?.id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpiCards = useMemo(() => {
    const cards = [];
    if (perms.charts) {
      cards.push({
        label: "Doanh thu ghi nhận",
        value: formatVND(stats.totalRevenue),
        sub: `${stats.deliveredOrders} đã giao · ${stats.shippingOrders} đang giao`,
        Icon: Banknote,
        barColor: "bg-accent",
        iconTone: "bg-accent-soft text-accent",
        to: ADMIN_ROUTES.ANALYTICS.CHARTS,
      });
    }
    if (perms.orders) {
      cards.push({
        label: "Tổng đơn hàng",
        value: stats.totalOrders.toLocaleString("vi-VN"),
        sub:
          stats.pendingOrders > 0
            ? `${stats.pendingOrders} đơn đang chờ duyệt`
            : "Không có đơn tồn đọng",
        Icon: Receipt,
        barColor: "bg-brand",
        iconTone: "bg-surface-subtle text-brand",
        to: ADMIN_ROUTES.INVOICES.LIST,
      });
    }
    if (perms.products) {
      cards.push({
        label: "Danh mục sản phẩm",
        value: stats.totalProducts.toLocaleString("vi-VN"),
        sub:
          stats.lowStockProducts > 0
            ? `${stats.lowStockProducts} SP tồn kho thấp (≤15)`
            : "Tồn kho tất cả SKU ổn định",
        Icon: Package,
        barColor: stats.lowStockProducts > 0 ? "bg-amber-600" : "bg-emerald-700",
        iconTone:
          stats.lowStockProducts > 0
            ? "bg-[var(--ss-warning-bg)] text-[var(--ss-warning)]"
            : "bg-[var(--ss-success-bg)] text-[var(--ss-success)]",
        to: ADMIN_ROUTES.CATALOG.PRODUCTS,
      });
    }
    if (perms.accounts) {
      cards.push({
        label: "Khách hàng đăng ký",
        value: stats.totalCustomers.toLocaleString("vi-VN"),
        sub: "Tài khoản đang hoạt động",
        Icon: Users,
        barColor: "bg-blue-700",
        iconTone: "bg-[var(--ss-info-bg)] text-[var(--ss-info)]",
        to: ADMIN_ROUTES.USERS.ACCOUNTS,
      });
    }
    return cards;
  }, [stats, perms]);

  const kpiGridCols =
    kpiCards.length <= 1
      ? "grid-cols-1"
      : kpiCards.length === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : kpiCards.length === 3
      ? "grid-cols-1 sm:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  const quickShortcuts = useMemo(() => {
    const items = [];
    if (perms.products) {
      items.push({ label: "Sản phẩm", to: ADMIN_ROUTES.CATALOG.PRODUCTS, Icon: Package });
    }
    if (perms.orders) {
      items.push({ label: "Đơn hàng", to: ADMIN_ROUTES.INVOICES.LIST, Icon: Receipt });
    }
    if (perms.stockReceipts) {
      items.push({
        label: "Nhập kho",
        to: ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS,
        Icon: ClipboardList,
      });
    }
    if (perms.charts) {
      items.push({ label: "Biểu đồ", to: ADMIN_ROUTES.ANALYTICS.CHARTS, Icon: BarChart3 });
    }
    return items;
  }, [perms]);

  const statusBars = useMemo(() => {
    const total = Math.max(1, stats.totalOrders);
    return [
      {
        label: "Chờ xác nhận",
        count: stats.pendingOrders,
        pct: Math.round((stats.pendingOrders / total) * 100),
        color: "bg-amber-600",
        Icon: Clock,
      },
      {
        label: "Đang vận chuyển",
        count: stats.shippingOrders,
        pct: Math.round((stats.shippingOrders / total) * 100),
        color: "bg-blue-700",
        Icon: Truck,
      },
      {
        label: "Giao thành công",
        count: stats.deliveredOrders,
        pct: Math.round((stats.deliveredOrders / total) * 100),
        color: "bg-emerald-700",
        Icon: CheckCircle2,
      },
      {
        label: "Đã hủy",
        count: stats.cancelledOrders,
        pct: Math.round((stats.cancelledOrders / total) * 100),
        color: "bg-red-700",
        Icon: XCircle,
      },
    ];
  }, [stats]);

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date()),
    []
  );

  if (error) {
    return <ErrorState description={error} onRetry={loadDashboard} />;
  }

  const showMiddleRow = perms.orders || perms.products;
  const showBottomRow = perms.orders || perms.history;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-line-subtle">
        <div>
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-ink-muted m-0">
            {todayFormatted} · Vai trò: {roleLabel}
          </p>
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-ink mt-1 m-0 tracking-tight">
            Xin chào, {user?.fullname || user?.id || roleLabel}
          </h1>
          <p className="text-xs text-ink-secondary mt-0.5 m-0">
            Chỉ hiển thị các số liệu và thao tác thuộc phạm vi phân quyền của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadDashboard}
            loading={loading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Làm mới
          </Button>
          {perms.createProduct && (
            <Link
              to={ADMIN_ROUTES.CATALOG.PRODUCTS}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-sm border border-line-strong bg-surface text-ink text-xs font-semibold hover:border-brand transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sản phẩm</span>
            </Link>
          )}
          {!perms.charts && perms.createStockReceipt && (
            <Link
              to={ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-sm bg-brand text-white text-xs font-semibold hover:bg-brand-hover transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Phiếu nhập kho</span>
            </Link>
          )}
          {perms.charts && (
            <Link
              to={ADMIN_ROUTES.ANALYTICS.CHARTS}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-sm bg-brand text-white text-xs font-semibold hover:bg-brand-hover transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Biểu đồ doanh thu</span>
            </Link>
          )}
        </div>
      </div>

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
            className="font-semibold underline hover:opacity-80 bg-transparent border-0 cursor-pointer"
          >
            Tải lại
          </button>
        </div>
      )}

      {kpiCards.length > 0 && (
        <div className={`grid ${kpiGridCols} gap-4`}>
          {loading
            ? kpiCards.map((c) => (
                <div key={c.label} className="p-5 rounded-md border border-line bg-surface">
                  <Skeleton className="h-3 w-24 mb-3" />
                  <Skeleton className="h-7 w-32 mb-2" />
                  <Skeleton className="h-3 w-40" />
                </div>
              ))
            : kpiCards.map(({ label, value, sub, Icon, barColor, iconTone, to }) => (
                <Link
                  key={label}
                  to={to}
                  className="group relative overflow-hidden p-5 rounded-md border border-line bg-surface hover:border-brand/50 hover:shadow-ss-sm transition-all duration-fast flex flex-col gap-2.5"
                >
                  <span
                    className={`absolute top-0 inset-x-0 h-[3px] ${barColor}`}
                    aria-hidden="true"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-ink-muted">
                      {label}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-sm inline-flex items-center justify-center shrink-0 ${iconTone}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-ink ss-price tracking-tight">
                    {value}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
                    <span className="truncate">{sub}</span>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 text-ink-muted group-hover:text-brand shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))}
        </div>
      )}

      {showMiddleRow && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {perms.orders && (
            <div
              className={`${
                perms.products ? "lg:col-span-7" : "lg:col-span-12"
              } p-5 rounded-md border border-line bg-surface flex flex-col gap-4`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-display font-bold text-ink m-0">
                    Tiến độ xử lý đơn hàng
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5 m-0">
                    Phân bổ trực tiếp trên tổng {stats.totalOrders} đơn hàng
                  </p>
                </div>
                <Link
                  to={ADMIN_ROUTES.INVOICES.LIST}
                  className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
                >
                  Quản lý đơn
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="flex flex-col gap-3.5">
                {statusBars.map(({ label, count, pct, color, Icon }) => (
                  <div key={label} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-ink">
                        <Icon className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                        {label}
                      </span>
                      <span className="font-mono text-ink-secondary tabular-nums">
                        <strong className="text-ink">{count}</strong> đơn ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className={`h-full w-full rounded-full origin-left transition-transform duration-base ease-editorial ${color}`}
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {quickShortcuts.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 mt-auto border-t border-line-subtle">
                  {quickShortcuts.map(({ label, to, Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-sm border border-line bg-canvas hover:border-brand hover:bg-surface text-xs font-semibold text-ink transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {perms.products && (
            <div
              className={`${
                perms.orders ? "lg:col-span-5" : "lg:col-span-12"
              } p-5 rounded-md border border-line bg-surface flex flex-col gap-4`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-display font-bold text-ink m-0">
                    Cảnh báo tồn kho thấp
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5 m-0">
                    Sản phẩm có tổng tồn kho ≤ 15 đơn vị
                  </p>
                </div>
                {perms.stockReceipts && (
                  <Link
                    to={ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS}
                    className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
                  >
                    Nhập kho
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {loading ? (
                <div className="flex flex-col gap-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : lowStockItems.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-xs text-ink-secondary">
                  <CheckCircle2 className="w-7 h-7 text-[var(--ss-success)] mb-2" aria-hidden="true" />
                  <p className="font-semibold text-ink m-0">Tất cả sản phẩm đều đủ hàng</p>
                  <p className="text-ink-muted mt-1 m-0">Không có SKU nào dưới ngưỡng tồn kho cảnh báo.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line-subtle m-0 p-0 list-none">
                  {lowStockItems.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3">
                      <div className="w-10 h-12 rounded-xs overflow-hidden bg-surface-subtle border border-line-subtle shrink-0">
                        <ProductImage
                          src={item.thumbnail}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-ink truncate m-0">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate m-0 mt-0.5">
                          {item.category}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-xs text-[11px] font-mono font-bold shrink-0 ${
                          item.stock === 0
                            ? "bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] border border-[var(--ss-danger-border)]"
                            : "bg-[var(--ss-warning-bg)] text-[var(--ss-warning)] border border-[var(--ss-warning-border)]"
                        }`}
                      >
                        {item.stock === 0 ? "Hết hàng" : `Còn ${item.stock}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {showBottomRow && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {perms.orders && (
            <div
              className={`${
                perms.history ? "xl:col-span-7" : "xl:col-span-12"
              } p-5 rounded-md border border-line bg-surface`}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-display font-bold text-ink m-0">
                  Đơn hàng gần đây
                </h2>
                <Link
                  to={ADMIN_ROUTES.INVOICES.LIST}
                  className="text-xs font-semibold text-ink-secondary hover:text-brand"
                >
                  Xem tất cả →
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center m-0">
                  Chưa có đơn hàng nào được ghi nhận.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-line text-[11px] font-mono uppercase tracking-[0.06em] text-ink-muted">
                        <th className="py-2.5 pr-3 font-semibold">Mã đơn</th>
                        <th className="py-2.5 pr-3 font-semibold">Khách hàng</th>
                        <th className="py-2.5 pr-3 font-semibold">Trạng thái</th>
                        <th className="py-2.5 text-right font-semibold">Tổng tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-subtle">
                      {recentOrders.map((o) => (
                        <tr
                          key={o.invoiceId || o.id}
                          className="hover:bg-canvas/70 transition-colors"
                        >
                          <td className="py-3 pr-3 font-mono font-bold text-ink whitespace-nowrap">
                            {o.invoiceId || `#${o.id}`}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar
                                name={o.customerName || "K"}
                                size="xs"
                                className="bg-surface-subtle text-ink border border-line shrink-0"
                              />
                              <span className="text-ink-secondary truncate max-w-[150px]">
                                {o.customerName || "Khách hàng"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge status={o.status} size="xs" />
                          </td>
                          <td className="py-3 text-right font-mono font-bold text-ink tabular-nums whitespace-nowrap">
                            {formatVND(o.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {perms.history && (
            <div
              className={`${
                perms.orders ? "xl:col-span-5" : "xl:col-span-12"
              } p-5 rounded-md border border-line bg-surface`}
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-display font-bold text-ink m-0">
                    {isAdmin ? "Hoạt động quản trị gần nhất" : "Lịch sử đăng nhập gần nhất"}
                  </h2>
                  <p className="text-[11px] text-ink-muted mt-0.5 m-0">
                    {isAdmin
                      ? "Thao tác hệ thống mới nhất trên toàn bộ vai trò"
                      : highestRole === "MANAGER"
                      ? "Phạm vi: Quản lý (cá nhân), Nhân viên & Khách hàng"
                      : "Phạm vi: Tài khoản của bạn & Khách hàng"}
                  </p>
                </div>
                <Link
                  to={ADMIN_ROUTES.USERS.HISTORY}
                  className="text-xs font-semibold text-ink-secondary hover:text-brand shrink-0"
                >
                  {isAdmin ? "Xem nhật ký →" : "Xem lịch sử →"}
                </Link>
              </div>
              {activities.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center m-0">
                  Chưa có bản ghi nào trong phạm vi quyền của bạn.
                </p>
              ) : (
                <ul className="divide-y divide-line-subtle m-0 p-0 list-none">
                  {activities.map((act, idx) => {
                    const summary = buildReadableActivitySummary(act);
                    const avatarSrc = act.userAvatar
                      ? resolveProductImage(act.userAvatar)
                      : null;
                    return (
                      <li
                        key={act.idHistory || idx}
                        onClick={() => setSelectedActivity(act)}
                        className="py-2.5 px-2 -mx-2 rounded-sm first:pt-1.5 last:pb-1.5 flex items-start gap-2.5 cursor-pointer hover:bg-canvas/80 transition-colors"
                      >
                        <Avatar
                          src={avatarSrc}
                          name={summary.actorName}
                          size="xs"
                          className="shrink-0 mt-0.5 border border-line"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-ink truncate m-0">
                              {summary.headline}
                            </p>
                            <span className="text-[10px] font-mono text-ink-muted shrink-0">
                              {formatRelativeTimeVi(act.historyDateTime)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${summary.roleMeta.pillClass}`}
                            >
                              {summary.roleMeta.label}
                            </span>
                            {act.status !== 1 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                                Thất bại
                              </span>
                            )}
                            <span className="text-[11px] text-ink-muted truncate">
                              {summary.detailLine}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <NotificationDetailModal
        visible={Boolean(selectedActivity)}
        notification={selectedActivity}
        onClose={() => setSelectedActivity(null)}
      />
    </div>
  );
};

export default AdminIndex;
