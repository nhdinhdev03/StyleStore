import React, { useCallback, useEffect, useMemo, useState } from "react";
import ReactApexChart from "react-apexcharts";
import { RefreshCw, TrendingUp, ShoppingBag, CheckCircle2, Package } from "lucide-react";
import axiosClient from "api/global/axiosClient";
import { formatVND } from "context/ShopContext";
import { ErrorState, TableSkeleton } from "components/ui";
import { CONNECTING_MESSAGE, getFriendlyApiError } from "utils/networkStatus";

const Charts = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [products, setProducts] = useState([]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pending, shipping, delivered, cancelled, prodRes] =
        await Promise.allSettled([
          axiosClient.get("/invoice/pending?page=1&limit=100"),
          axiosClient.get("/invoice/shipping?page=1&limit=100"),
          axiosClient.get("/invoice/delivered?page=1&limit=100"),
          axiosClient.get("/invoice/cancelled?page=1&limit=100"),
          axiosClient.get("/products/get/all"),
        ]);

      const results = [pending, shipping, delivered, cancelled, prodRes];
      if (results.every((r) => r.status === "rejected")) {
        const hasNetworkDrop = results.some((r) => r.reason?.isNetworkError);
        setError(
          hasNetworkDrop
            ? CONNECTING_MESSAGE
            : "Không thể tải dữ liệu phân tích. Vui lòng thử lại."
        );
        return;
      }

      const collect = (r) =>
        r.status === "fulfilled" && Array.isArray(r.value?.data?.data)
          ? r.value.data.data
          : [];

      setInvoices([
        ...collect(pending),
        ...collect(shipping),
        ...collect(delivered),
        ...collect(cancelled),
      ]);

      if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value?.data)) {
        setProducts(prodRes.value.data);
      }
    } catch (err) {
      setError(getFriendlyApiError(err, CONNECTING_MESSAGE));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
    const onReconnected = () => loadAnalytics();
    window.addEventListener("ss:be-reconnected", onReconnected);
    return () => window.removeEventListener("ss:be-reconnected", onReconnected);
  }, [loadAnalytics]);

  // Summary metrics
  const kpi = useMemo(() => {
    const valid = invoices.filter(
      (inv) => String(inv.status).toUpperCase() !== "CANCELLED"
    );
    const totalRevenue = valid.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
    const deliveredCount = invoices.filter(
      (inv) => String(inv.status).toUpperCase() === "DELIVERED"
    ).length;
    const avgOrder = valid.length > 0 ? Math.round(totalRevenue / valid.length) : 0;
    const successRate =
      invoices.length > 0 ? Math.round((deliveredCount / invoices.length) * 100) : 0;
    return {
      totalRevenue,
      validOrders: valid.length,
      avgOrder,
      successRate,
      deliveredCount,
    };
  }, [invoices]);

  // Revenue by date (real invoices excluding CANCELLED)
  const revenueByDate = useMemo(() => {
    const map = {};
    invoices
      .filter((inv) => String(inv.status).toUpperCase() !== "CANCELLED")
      .forEach((inv) => {
        const key = inv.orderDate
          ? new Date(inv.orderDate).toLocaleDateString("vi-VN")
          : "Không rõ";
        map[key] = (map[key] || 0) + Number(inv.totalAmount || 0);
      });
    const entries = Object.entries(map).slice(-12);
    return {
      labels: entries.map(([k]) => k),
      values: entries.map(([, v]) => v),
    };
  }, [invoices]);

  // Orders by status
  const statusData = useMemo(() => {
    const counts = { PENDING: 0, SHIPPING: 0, DELIVERED: 0, CANCELLED: 0 };
    invoices.forEach((inv) => {
      const k = String(inv.status || "").toUpperCase();
      if (counts[k] !== undefined) counts[k] += 1;
    });
    return {
      labels: ["Chờ xác nhận", "Đang giao", "Đã giao", "Đã hủy"],
      values: [counts.PENDING, counts.SHIPPING, counts.DELIVERED, counts.CANCELLED],
    };
  }, [invoices]);

  // Products per category
  const categoryData = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const cat = p.categorie?.name || "Khác";
      map[cat] = (map[cat] || 0) + 1;
    });
    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {
      labels: sorted.map(([k]) => k),
      values: sorted.map(([, v]) => v),
    };
  }, [products]);

  if (loading) {
    return (
      <div className="ss-bento-card p-6">
        <TableSkeleton rows={5} cols={4} />
      </div>
    );
  }
  if (error) {
    return (
      <div className="ss-bento-card p-6">
        <ErrorState description={error} onRetry={loadAnalytics} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Executive Analytics Header */}
      <section className="ss-admin-hero rounded-2xl px-5 py-5 sm:px-7 sm:py-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-display font-extrabold text-white m-0 tracking-tight">
              Biểu đồ & Phân tích doanh thu
            </h1>
            <p className="text-xs sm:text-[13px] text-white/70 mt-1 m-0">
              Tổng hợp trực tiếp từ {invoices.length} đơn hàng và {products.length} sản phẩm trên hệ thống StyleStore.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-[10px] border border-white/[0.16] bg-white/[0.08] hover:bg-white/[0.16] text-white text-xs font-semibold transition-all duration-fast cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cập nhật số liệu</span>
          </button>
        </div>
      </section>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Doanh thu hợp lệ",
            value: formatVND(kpi.totalRevenue),
            sub: `${kpi.validOrders} đơn (trừ đơn hủy)`,
            Icon: TrendingUp,
            iconTone: "bg-[#FEF2F2] text-[#C81E2B] ring-1 ring-[#FECDD3]",
          },
          {
            label: "Giá trị đơn TB",
            value: formatVND(kpi.avgOrder),
            sub: "Trung bình mỗi đơn hợp lệ",
            Icon: ShoppingBag,
            iconTone: "bg-[#0B1324]/[0.06] text-[#0B1324] ring-1 ring-[#0B1324]/10",
          },
          {
            label: "Tỷ lệ giao thành công",
            value: `${kpi.successRate}%`,
            sub: `${kpi.deliveredCount}/${invoices.length} đơn đã hoàn tất`,
            Icon: CheckCircle2,
            iconTone: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#A7F3D0]",
          },
          {
            label: "Sản phẩm phân tích",
            value: products.length.toLocaleString("vi-VN"),
            sub: `${categoryData.labels.length} nhóm danh mục`,
            Icon: Package,
            iconTone: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
          },
        ].map(({ label, value, sub, Icon, iconTone }) => (
          <div key={label} className="ss-bento-card p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-ink-muted m-0">
                {label}
              </p>
              <p className="mt-2 text-2xl font-mono font-extrabold text-ink tabular-nums tracking-tight m-0 leading-none">
                {value}
              </p>
              <p className="mt-2 text-[11px] text-ink-muted m-0 truncate">{sub}</p>
            </div>
            <span
              className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${iconTone}`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Revenue Trend */}
        <div className="lg:col-span-8 ss-bento-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15px] font-display font-bold text-ink m-0">
              Doanh thu theo ngày đặt hàng
            </h2>
            <p className="text-xs text-ink-muted mt-0.5 m-0">
              Không bao gồm các đơn hàng đã hủy
            </p>
          </div>
          {revenueByDate.labels.length > 0 ? (
            <ReactApexChart
              type="area"
              height={310}
              series={[{ name: "Doanh thu", data: revenueByDate.values }]}
              options={{
                chart: {
                  toolbar: { show: false },
                  fontFamily: "Be Vietnam Pro, sans-serif",
                  zoom: { enabled: false },
                },
                colors: ["#C81E2B"],
                stroke: { curve: "smooth", width: 3 },
                fill: {
                  type: "gradient",
                  gradient: { shadeIntensity: 1, opacityFrom: 0.24, opacityTo: 0.02, stops: [0, 95, 100] },
                },
                markers: { size: 4, strokeColors: "#ffffff", strokeWidth: 2, hover: { size: 6 } },
                dataLabels: { enabled: false },
                xaxis: {
                  categories: revenueByDate.labels,
                  axisBorder: { show: false },
                  axisTicks: { show: false },
                },
                yaxis: {
                  labels: { formatter: (val) => formatVND(val) },
                },
                tooltip: { theme: "dark", y: { formatter: (val) => formatVND(val) } },
                grid: { borderColor: "#EAEFF6", strokeDashArray: 4 },
              }}
            />
          ) : (
            <p className="text-sm text-ink-muted py-12 text-center m-0">
              Chưa có dữ liệu doanh thu để hiển thị biểu đồ.
            </p>
          )}
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-4 ss-bento-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15px] font-display font-bold text-ink m-0">
              Tỷ trọng trạng thái đơn hàng
            </h2>
            <p className="text-xs text-ink-muted mt-0.5 m-0">
              Phân bổ trên {invoices.length} hóa đơn gần nhất
            </p>
          </div>
          {invoices.length > 0 ? (
            <ReactApexChart
              type="donut"
              height={310}
              series={statusData.values}
              options={{
                labels: statusData.labels,
                colors: ["#D97706", "#2563EB", "#059669", "#E11D48"],
                stroke: { width: 3, colors: ["#ffffff"] },
                legend: { position: "bottom", fontFamily: "Be Vietnam Pro, sans-serif", fontSize: "12px" },
                plotOptions: {
                  pie: {
                    donut: {
                      size: "66%",
                      labels: {
                        show: true,
                        total: {
                          show: true,
                          label: "Tổng đơn",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#5A6577",
                        },
                      },
                    },
                  },
                },
                dataLabels: { enabled: false },
                tooltip: { theme: "dark" },
              }}
            />
          ) : (
            <p className="text-sm text-ink-muted py-12 text-center m-0">
              Chưa có đơn hàng nào.
            </p>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="lg:col-span-12 ss-bento-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-[15px] font-display font-bold text-ink m-0">
              Số lượng sản phẩm theo danh mục
            </h2>
            <p className="text-xs text-ink-muted mt-0.5 m-0">
              Top 8 nhóm danh mục có nhiều mã sản phẩm nhất
            </p>
          </div>
          {categoryData.labels.length > 0 ? (
            <ReactApexChart
              type="bar"
              height={290}
              series={[{ name: "Sản phẩm", data: categoryData.values }]}
              options={{
                chart: { toolbar: { show: false }, fontFamily: "Be Vietnam Pro, sans-serif" },
                colors: ["#0B1324"],
                plotOptions: {
                  bar: { borderRadius: 8, borderRadiusApplication: "end", columnWidth: "42%" },
                },
                dataLabels: {
                  enabled: true,
                  style: { fontSize: "12px", fontWeight: 700, colors: ["#ffffff"] },
                },
                xaxis: {
                  categories: categoryData.labels,
                  axisBorder: { show: false },
                  axisTicks: { show: false },
                },
                tooltip: { theme: "dark" },
                grid: { borderColor: "#EAEFF6", strokeDashArray: 4 },
              }}
            />
          ) : (
            <p className="text-sm text-ink-muted py-12 text-center m-0">
              Chưa có dữ liệu danh mục sản phẩm.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Charts;
