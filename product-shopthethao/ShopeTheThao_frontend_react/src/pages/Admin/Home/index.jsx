import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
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
  Sparkles,
} from "lucide-react";
import axiosClient from "api/global/axiosClient";
import userHistoryApi from "api/Admin/UserHistory/userHistoryApi";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { fetchAllInvoicePages } from "constants/orderStatus";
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
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";
import {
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
          ? fetchAllInvoicePages(axiosClient, "/invoice/pending", 100, 10)
          : Promise.resolve(null),
        needsOrderData
          ? fetchAllInvoicePages(axiosClient, "/invoice/shipping", 100, 10)
          : Promise.resolve(null),
        needsOrderData
          ? fetchAllInvoicePages(axiosClient, "/invoice/delivered", 100, 10)
          : Promise.resolve(null),
        needsOrderData
          ? fetchAllInvoicePages(axiosClient, "/invoice/cancelled", 100, 10)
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
        const hasNetworkDrop = activeCoreChecks.some(
          (r) => r.status === "rejected" && r.reason?.isNetworkError
        );
        setError(
          hasNetworkDrop
            ? CONNECTING_MESSAGE
            : "Không thể tải số liệu tổng quan. Vui lòng thử lại hoặc đăng nhập lại."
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
        r?.status === "fulfilled" && Array.isArray(r.value?.items)
          ? r.value.items
          : [];
      const extractTotal = (r) =>
        r?.status === "fulfilled" ? Number(r.value?.totalItems ?? 0) : 0;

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
    } catch (err) {
      setError(getFriendlyApiError(err, CONNECTING_MESSAGE));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, perms, roles, user?.id]);

  useEffect(() => {
    loadDashboard();
    const onReconnected = () => loadDashboard();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => window.removeEventListener("ss:be-reconnected", onReconnected);
  }, [loadDashboard]);

  const kpiCards = useMemo(() => {
    const cards = [];
    if (perms.charts) {
      cards.push({
        label: "Doanh thu ghi nhận",
        value: formatVND(stats.totalRevenue),
        chip: `${stats.deliveredOrders} đã giao`,
        chipTone: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
        sub: `${stats.shippingOrders} đơn đang giao`,
        Icon: Banknote,
        iconTone: "bg-[#fef2f2] text-[#b91c1c] border border-[#fecaca]",
        glow: "none",
        to: ADMIN_ROUTES.ANALYTICS.CHARTS,
      });
    }
    if (perms.orders) {
      cards.push({
        label: "Tổng đơn hàng",
        value: stats.totalOrders.toLocaleString("vi-VN"),
        chip: stats.pendingOrders > 0 ? `${stats.pendingOrders} chờ duyệt` : "Ổn định",
        chipTone:
          stats.pendingOrders > 0
            ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
            : "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
        sub: `${stats.cancelledOrders} đơn đã hủy`,
        Icon: Receipt,
        iconTone: "bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]",
        glow: "none",
        to: ADMIN_ROUTES.INVOICES.LIST,
      });
    }
    if (perms.products) {
      cards.push({
        label: "Danh mục sản phẩm",
        value: stats.totalProducts.toLocaleString("vi-VN"),
        chip:
          stats.lowStockProducts > 0
            ? `${stats.lowStockProducts} sắp hết`
            : "Đủ hàng",
        chipTone:
          stats.lowStockProducts > 0
            ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
            : "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
        sub: "Ngưỡng cảnh báo ≤ 15",
        Icon: Package,
        iconTone:
          stats.lowStockProducts > 0
            ? "bg-[#FFFBEB] text-[#B45309] ring-1 ring-[#FDE68A]"
            : "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#A7F3D0]",
        glow:
          stats.lowStockProducts > 0
            ? "radial-gradient(circle at top right, rgba(217,119,6,0.10), transparent 62%)"
            : "radial-gradient(circle at top right, rgba(4,120,87,0.09), transparent 62%)",
        to: ADMIN_ROUTES.CATALOG.PRODUCTS,
      });
    }
    if (perms.accounts) {
      cards.push({
        label: "Khách hàng đăng ký",
        value: stats.totalCustomers.toLocaleString("vi-VN"),
        chip: "Hoạt động",
        chipTone: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
        sub: "Tài khoản khách hàng",
        Icon: Users,
        iconTone: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
        glow: "radial-gradient(circle at top right, rgba(29,78,216,0.09), transparent 62%)",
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
        bar: "bg-amber-500",
        dot: "bg-amber-500",
        soft: "bg-[#FFFBEB] border-[#FDE68A]/80",
        iconColor: "text-amber-700",
        Icon: Clock,
      },
      {
        label: "Đang vận chuyển",
        count: stats.shippingOrders,
        pct: Math.round((stats.shippingOrders / total) * 100),
        bar: "bg-blue-600",
        dot: "bg-blue-600",
        soft: "bg-[#EFF6FF] border-[#BFDBFE]/80",
        iconColor: "text-blue-700",
        Icon: Truck,
      },
      {
        label: "Giao thành công",
        count: stats.deliveredOrders,
        pct: Math.round((stats.deliveredOrders / total) * 100),
        bar: "bg-emerald-600",
        dot: "bg-emerald-600",
        soft: "bg-[#ECFDF5] border-[#A7F3D0]/80",
        iconColor: "text-emerald-700",
        Icon: CheckCircle2,
      },
      {
        label: "Đã hủy",
        count: stats.cancelledOrders,
        pct: Math.round((stats.cancelledOrders / total) * 100),
        bar: "bg-rose-600",
        dot: "bg-rose-600",
        soft: "bg-[#FEF2F2] border-[#FECACA]/80",
        iconColor: "text-rose-700",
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
    return (
      <div className="ss-bento-card p-6">
        <ErrorState description={error} onRetry={loadDashboard} />
      </div>
    );
  }

  const showMiddleRow = perms.orders || perms.products;
  const showBottomRow = perms.orders || perms.history;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Executive Obsidian Command Hero Banner */}
      <section className="ss-obsidian-hero px-5 py-5 sm:px-7 sm:py-6 text-white">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white backdrop-blur-sm">
                <Sparkles className="w-3 h-3 text-rose-400" aria-hidden="true" />
                {roleLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[10.5px] font-mono font-medium text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ss-live-dot" aria-hidden="true" />
                {todayFormatted}
              </span>
            </div>
            <h1 className="text-2xl sm:text-[28px] font-display font-extrabold text-white m-0 tracking-[-0.03em] leading-tight">
              Bảng điều khiển vận hành
            </h1>
            <p className="text-xs sm:text-[13px] text-white/65 mt-1.5 m-0 max-w-xl leading-relaxed">
              Xin chào <strong className="text-white font-semibold">{user?.fullname || user?.id || roleLabel}</strong> — toàn bộ số liệu đơn hàng, tồn kho và hoạt động cập nhật trực tiếp từ hệ thống StyleStore.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 backdrop-blur-sm"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-white/80 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Làm mới</span>
            </button>
            {perms.createProduct && (
              <Link
                to={ADMIN_ROUTES.CATALOG.PRODUCTS}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-colors no-underline backdrop-blur-sm"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Thêm sản phẩm</span>
              </Link>
            )}
            {!perms.charts && perms.createStockReceipt && (
              <Link
                to={ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-white hover:bg-[#f4f4f5] text-[#09090b] text-xs font-semibold transition-colors no-underline shadow-sm"
              >
                <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Phiếu nhập kho</span>
              </Link>
            )}
            {perms.charts && (
              <Link
                to={ADMIN_ROUTES.ANALYTICS.CHARTS}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-white hover:bg-[#f4f4f5] text-[#09090b] text-xs font-semibold transition-colors no-underline shadow-sm"
              >
                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Phân tích doanh thu</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {partialWarning && !loading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-medium text-[#92400E]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {partialWarning}
          </span>
          <button
            type="button"
            onClick={loadDashboard}
            className="font-bold underline hover:opacity-80 bg-transparent border-0 cursor-pointer text-[#92400E]"
          >
            Tải lại
          </button>
        </div>
      )}

      {/* Bento KPI Grid — Elevated Clean Surfaces (no harsh top border stripes) */}
      {kpiCards.length > 0 && (
        <div className={`grid ${kpiGridCols} gap-4`}>
          {loading
            ? kpiCards.map((c) => (
                <div key={c.label} className="ss-bento-card p-5">
                  <Skeleton className="h-3.5 w-28 mb-4" />
                  <Skeleton className="h-8 w-36 mb-3" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))
            : kpiCards.map(({ label, value, chip, chipTone, sub, Icon, iconTone, to }, idx) => (
                <Link
                  key={label}
                  to={to}
                  className="ss-bento-card ss-bento-card--interactive group p-5 flex flex-col gap-3.5 no-underline relative overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#71717a]">
                        {label}
                      </span>
                      <div className="mt-2.5 text-2xl sm:text-[26px] font-mono font-extrabold text-[#09090b] ss-price tracking-tight tabular-nums leading-none">
                        {value}
                      </div>
                    </div>
                    <span
                      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 shadow-sm ${
                        iconTone || "bg-[#f4f4f5] text-[#18181b] border border-[#e4e4e7]"
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
                    </span>
                  </div>

                  {/* Subtle proportional accent meter */}
                  <div className="flex items-end gap-1 h-5 opacity-70 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                    {[35, 52, 44, 68, 58, 76, 88].map((h, bIdx) => (
                      <span
                        key={bIdx}
                        style={{ height: `${Math.max(24, (h + idx * 7) % 100)}%` }}
                        className={`flex-1 rounded-sm ${
                          bIdx === 6 ? "bg-[#18181b]" : "bg-[#e4e4e7] group-hover:bg-[#d4d4d8]"
                        } transition-colors`}
                      />
                    ))}
                  </div>

                  <div className="pt-3 mt-auto border-t border-[#f4f4f5] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold border whitespace-nowrap ${chipTone}`}
                      >
                        {chip}
                      </span>
                      <span className="text-[11px] text-[#71717a] truncate">{sub}</span>
                    </div>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 text-[#a1a1aa] group-hover:text-[#09090b] shrink-0 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))}
        </div>
      )}

      {/* Middle Analytics & Low-Stock Row */}
      {showMiddleRow && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {perms.orders && (
            <div
              className={`${
                perms.products ? "lg:col-span-7" : "lg:col-span-12"
              } ss-bento-card p-5 sm:p-6 flex flex-col gap-5`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-display font-bold text-ink m-0">
                    Tiến độ xử lý đơn hàng
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5 m-0">
                    Phân bổ trực tiếp trên tổng{" "}
                    <strong className="font-mono text-ink">{stats.totalOrders}</strong> đơn hàng
                  </p>
                </div>
                <Link
                  to={ADMIN_ROUTES.INVOICES.LIST}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-medium text-[#09090b] transition-colors shrink-0 no-underline"
                >
                  Quản lý đơn
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#71717a]" aria-hidden="true" />
                </Link>
              </div>

              {/* Multi-segment proportional bar */}
              <div
                className="w-full h-3 rounded-full bg-[#f4f4f5] overflow-hidden flex gap-0.5 p-0.5"
                role="img"
                aria-label={`Tỷ lệ trạng thái trên ${stats.totalOrders} đơn hàng`}
              >
                {statusBars.map(({ label, count, pct, bar }) =>
                  count > 0 ? (
                    <div
                      key={label}
                      title={`${label}: ${count} đơn (${pct}%)`}
                      className={`h-full rounded-full transition-all duration-slow ease-editorial ${bar}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  ) : null
                )}
              </div>

              {/* Mini Donut Visual + 2×2 Interactive Status Breakdown Tiles */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
                <div className="xl:col-span-4 flex flex-col items-center justify-center">
                  {stats.totalOrders > 0 ? (
                    <div className="w-full max-w-[200px]">
                      <ReactApexChart
                        type="donut"
                        height={190}
                        series={[
                          stats.pendingOrders,
                          stats.shippingOrders,
                          stats.deliveredOrders,
                          stats.cancelledOrders,
                        ]}
                        options={{
                          labels: ["Chờ xác nhận", "Đang giao", "Đã giao", "Đã hủy"],
                          colors: ["#f59e0b", "#2563eb", "#059669", "#e11d48"],
                          stroke: { width: 2, colors: ["#ffffff"] },
                          legend: { show: false },
                          dataLabels: { enabled: false },
                          plotOptions: {
                            pie: {
                              customScale: 0.94,
                              donut: {
                                size: "70%",
                                labels: {
                                  show: true,
                                  total: {
                                    show: true,
                                    label: "Tổng đơn",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    color: "#71717a",
                                  },
                                  value: {
                                    fontSize: "20px",
                                    fontWeight: 800,
                                    fontFamily: "JetBrains Mono, monospace",
                                    color: "#09090b",
                                  },
                                },
                              },
                            },
                          },
                          tooltip: { theme: "dark" },
                        }}
                      />
                    </div>
                  ) : (
                    <div className="py-8 text-xs text-[#71717a]">Chưa có dữ liệu đơn</div>
                  )}
                </div>

                <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {statusBars.map(({ label, count, pct, bar, dot, soft, iconColor, Icon }) => (
                    <Link
                      key={label}
                      to={ADMIN_ROUTES.INVOICES.LIST}
                      className={`group rounded-xl border p-3.5 flex flex-col gap-2.5 transition-all duration-fast hover:shadow-ss-xs no-underline ${soft}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                          <span className={`w-2 h-2 rounded-full ${dot}`} aria-hidden="true" />
                          <Icon className={`w-3.5 h-3.5 ${iconColor}`} aria-hidden="true" />
                          {label}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-ink-secondary tabular-nums">
                          {pct}%
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xl font-mono font-extrabold text-ink tabular-nums leading-none">
                          {count}
                          <span className="ml-1 text-[11px] font-sans font-medium text-ink-muted">
                            đơn
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full origin-left transition-transform duration-base ease-editorial ${bar}`}
                          style={{ transform: `scaleX(${pct / 100})` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {quickShortcuts.length > 0 && (
                <div
                  className={`grid gap-2 pt-4 mt-auto border-t border-line-subtle ${
                    quickShortcuts.length <= 2
                      ? "grid-cols-2"
                      : quickShortcuts.length === 3
                      ? "grid-cols-1 sm:grid-cols-3"
                      : "grid-cols-2 sm:grid-cols-4"
                  }`}
                >
                  {quickShortcuts.map(({ label, to, Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className="group flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#e4e4e7] bg-[#fafafa] hover:bg-[#18181b] hover:border-[#18181b] hover:text-[#fafafa] text-xs font-medium text-[#09090b] transition-colors no-underline"
                    >
                      <Icon
                        className="w-3.5 h-3.5 text-[#71717a] group-hover:text-[#fafafa] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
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
              } ss-bento-card p-5 sm:p-6 flex flex-col gap-4`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-display font-bold text-ink m-0">
                    Cảnh báo tồn kho thấp
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5 m-0">
                    Sản phẩm có tổng tồn kho ≤ 15 đơn vị
                  </p>
                </div>
                {perms.stockReceipts && (
                  <Link
                    to={ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-medium text-[#09090b] transition-colors shrink-0 no-underline"
                  >
                    Nhập kho
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#71717a]" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {loading ? (
                <div className="flex flex-col gap-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-xl" />
                  ))}
                </div>
              ) : lowStockItems.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0]/60 text-xs text-ink-secondary">
                  <span className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] inline-flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-6 h-6 text-[#047857]" aria-hidden="true" />
                  </span>
                  <p className="font-bold text-ink text-sm m-0">Kho hàng đều ở mức an toàn</p>
                  <p className="text-ink-muted mt-1 m-0">
                    Không có sản phẩm nào dưới ngưỡng cảnh báo tồn kho.
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-2.5 m-0 p-0 list-none">
                  {lowStockItems.map((item) => (
                    <li
                      key={item.id}
                      className="p-2.5 rounded-lg bg-[#fafafa] border border-[#e4e4e7] hover:border-[#d4d4d8] hover:bg-white transition-colors flex items-center gap-3"
                    >
                      <div className="w-11 h-11 rounded-md overflow-hidden bg-white border border-[#e4e4e7] shrink-0">
                        <ProductImage
                          src={item.thumbnail}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-ink truncate m-0">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate m-0 mt-0.5">
                          {item.category}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold shrink-0 ${
                          item.stock === 0
                            ? "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                            : "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.stock === 0 ? "bg-[#DC2626]" : "bg-[#D97706]"
                          }`}
                          aria-hidden="true"
                        />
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

      {/* Bottom Orders & Activity Timeline Row */}
      {showBottomRow && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {perms.orders && (
            <div
              className={`${
                perms.history ? "xl:col-span-7" : "xl:col-span-12"
              } ss-bento-card overflow-hidden flex flex-col`}
            >
              <div className="flex items-center justify-between gap-2 px-5 py-4 sm:px-6 border-b border-line-subtle">
                <div>
                  <h2 className="text-[15px] font-display font-bold text-ink m-0">
                    Đơn hàng gần đây
                  </h2>
                  <p className="text-[11px] text-ink-muted mt-0.5 m-0">
                    Cập nhật các giao dịch mới nhất từ Storefront
                  </p>
                </div>
                <Link
                  to={ADMIN_ROUTES.INVOICES.LIST}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#52525b] hover:text-[#09090b] transition-colors shrink-0 no-underline"
                >
                  Xem tất cả →
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center m-0">
                  Chưa có đơn hàng nào được ghi nhận.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="bg-[#fafafa] border-b border-[#e4e4e7] text-[11px] font-medium uppercase tracking-[0.04em] text-[#71717a]">
                        <th className="py-2.5 pl-5 sm:pl-6 pr-3">Mã đơn</th>
                        <th className="py-2.5 pr-3">Khách hàng</th>
                        <th className="py-2.5 pr-3">Trạng thái</th>
                        <th className="py-2.5 pr-5 sm:pr-6 text-right">Tổng tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f4f4f5]">
                      {recentOrders.map((o) => (
                        <tr
                          key={o.invoiceId || o.id}
                          className="hover:bg-[#fafafa] transition-colors"
                        >
                          <td className="py-3 pl-5 sm:pl-6 pr-3 whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#f4f4f5] border border-[#e4e4e7] font-mono text-xs font-medium text-[#09090b]">
                              {o.invoiceId || `#${o.id}`}
                            </span>
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar
                                name={o.customerName || "K"}
                                size="xs"
                                className="bg-[#f4f4f5] text-[#09090b] font-semibold border border-[#e4e4e7] shrink-0"
                              />
                              <span className="text-ink font-medium truncate max-w-[160px]">
                                {o.customerName || "Khách hàng"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 pr-3">
                            <StatusBadge status={o.status} size="xs" />
                          </td>
                          <td className="py-3.5 pr-5 sm:pr-6 text-right font-mono font-bold text-ink tabular-nums whitespace-nowrap">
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
              } ss-bento-card p-5 sm:p-6 flex flex-col`}
            >
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-line-subtle">
                <div>
                  <h2 className="text-[15px] font-display font-bold text-ink m-0">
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
                  className="text-xs font-medium text-[#52525b] hover:text-[#09090b] transition-colors shrink-0 no-underline"
                >
                  {isAdmin ? "Xem nhật ký →" : "Xem lịch sử →"}
                </Link>
              </div>
              {activities.length === 0 ? (
                <p className="text-xs text-ink-muted py-10 text-center m-0">
                  Chưa có bản ghi nào trong phạm vi quyền của bạn.
                </p>
              ) : (
                <ul className="relative m-0 p-0 pt-3 list-none flex flex-col gap-1 before:content-[''] before:absolute before:left-[18px] before:top-6 before:bottom-6 before:w-px before:bg-[#e4e4e7]">
                  {activities.map((act, idx) => {
                    const summary = buildReadableActivitySummary(act);
                    const avatarSrc = act.userAvatar
                      ? resolveProductImage(act.userAvatar)
                      : null;
                    return (
                      <li
                        key={act.idHistory || idx}
                        onClick={() => setSelectedActivity(act)}
                        className="relative py-2.5 px-2.5 -mx-2.5 rounded-lg flex items-start gap-3 cursor-pointer hover:bg-[#f4f4f5] transition-colors"
                      >
                        <div className="relative z-10 shrink-0 rounded-full ring-2 ring-white bg-white mt-0.5">
                          <Avatar
                            src={avatarSrc}
                            name={summary.actorName}
                            size="xs"
                            className="border border-[#e4e4e7]"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12.5px] font-semibold text-[#09090b] truncate m-0">
                              {summary.headline}
                            </p>
                            <span className="text-[10.5px] font-mono text-[#71717a] shrink-0 tabular-nums">
                              {formatRelativeTimeVi(act.historyDateTime)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium border ${summary.roleMeta.pillClass}`}
                            >
                              {summary.roleMeta.label}
                            </span>
                            {act.status !== 1 && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                                Thất bại
                              </span>
                            )}
                          </div>
                          {summary.detailLine && (
                            <p className="text-[11px] font-mono text-[#71717a] truncate m-0 mt-1 px-2 py-0.5 rounded-md bg-[#fafafa] border border-[#e4e4e7]">
                              {summary.detailLine}
                            </p>
                          )}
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
