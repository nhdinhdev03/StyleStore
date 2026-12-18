import React, { useCallback, useEffect, useMemo, useState } from "react";
import ReactApexChart from "react-apexcharts";
import { RefreshCw } from "lucide-react";
import axiosClient from "api/global/axiosClient";
import { formatVND } from "context/ShopContext";
import { Button, ErrorState, TableSkeleton } from "components/ui";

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
        setError("Không thể tải dữ liệu phân tích từ máy chủ.");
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
    } catch {
      setError("Không thể tải dữ liệu phân tích từ máy chủ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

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

  if (loading) return <TableSkeleton rows={5} cols={4} />;
  if (error) return <ErrorState description={error} onRetry={loadAnalytics} />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-extrabold text-ink">
            Biểu đồ & Phân tích doanh thu
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Tổng hợp trực tiếp từ {invoices.length} đơn hàng và {products.length} sản phẩm trên hệ thống
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={loadAnalytics}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Cập nhật số liệu
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revenue Trend */}
        <div className="lg:col-span-8 p-5 rounded-md border border-line bg-surface">
          <h2 className="text-sm font-display font-bold text-ink mb-4">
            Doanh thu theo ngày đặt hàng (không tính đơn hủy)
          </h2>
          {revenueByDate.labels.length > 0 ? (
            <ReactApexChart
              type="area"
              height={300}
              series={[{ name: "Doanh thu", data: revenueByDate.values }]}
              options={{
                chart: { toolbar: { show: false }, fontFamily: "Be Vietnam Pro, sans-serif" },
                colors: ["#C23B22"],
                stroke: { curve: "smooth", width: 2.5 },
                fill: { type: "gradient", gradient: { opacityFrom: 0.22, opacityTo: 0.02 } },
                dataLabels: { enabled: false },
                xaxis: { categories: revenueByDate.labels },
                yaxis: {
                  labels: { formatter: (val) => formatVND(val) },
                },
                tooltip: { theme: "dark", y: { formatter: (val) => formatVND(val) } },
                grid: { borderColor: "#EEEFF2", strokeDashArray: 4 },
              }}
            />
          ) : (
            <p className="text-sm text-ink-muted py-12 text-center">
              Chưa có dữ liệu doanh thu để hiển thị biểu đồ.
            </p>
          )}
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-4 p-5 rounded-md border border-line bg-surface">
          <h2 className="text-sm font-display font-bold text-ink mb-4">
            Tỷ trọng trạng thái đơn hàng
          </h2>
          {invoices.length > 0 ? (
            <ReactApexChart
              type="donut"
              height={300}
              series={statusData.values}
              options={{
                labels: statusData.labels,
                colors: ["#b45309", "#1d4ed8", "#15803d", "#b91c1c"],
                legend: { position: "bottom", fontFamily: "Be Vietnam Pro, sans-serif" },
                dataLabels: { enabled: true },
              }}
            />
          ) : (
            <p className="text-sm text-ink-muted py-12 text-center">
              Chưa có đơn hàng nào.
            </p>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="lg:col-span-12 p-5 rounded-md border border-line bg-surface">
          <h2 className="text-sm font-display font-bold text-ink mb-4">
            Số lượng sản phẩm theo danh mục
          </h2>
          {categoryData.labels.length > 0 ? (
            <ReactApexChart
              type="bar"
              height={280}
              series={[{ name: "Sản phẩm", data: categoryData.values }]}
              options={{
                chart: { toolbar: { show: false }, fontFamily: "Be Vietnam Pro, sans-serif" },
                colors: ["#0F1115"],
                plotOptions: { bar: { borderRadius: 6, columnWidth: "46%" } },
                dataLabels: { enabled: true },
                xaxis: { categories: categoryData.labels },
                tooltip: { theme: "dark" },
                grid: { borderColor: "#EEEFF2", strokeDashArray: 4 },
              }}
            />
          ) : (
            <p className="text-sm text-ink-muted py-12 text-center">
              Chưa có dữ liệu danh mục sản phẩm.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Charts;
