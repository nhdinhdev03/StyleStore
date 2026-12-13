import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import axiosClient from "api/global/axiosClient";
import { formatVND } from "context/ShopContext";
import { DataTable, Button, StatusBadge, ErrorState } from "components/ui";

const ProductSizes = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get("/products/get/all");
      const products = Array.isArray(res.data) ? res.data : [];
      const flattened = [];
      products.forEach((p) => {
        if (Array.isArray(p.sizes) && p.sizes.length > 0) {
          p.sizes.forEach((ps) => {
            flattened.push({
              id: ps.id || `${p.id}-${ps.size?.id}`,
              productId: p.id,
              productName: p.name,
              category: p.categorie?.name || "—",
              sizeName: ps.size?.name || "Tiêu chuẩn",
              quantity: Number(ps.quantity ?? 0),
              price: Number(ps.price ?? p.price ?? 0),
            });
          });
        } else {
          flattened.push({
            id: `prod-${p.id}`,
            productId: p.id,
            productName: p.name,
            category: p.categorie?.name || "—",
            sizeName: "Mặc định",
            quantity: Number(p.quantity ?? 0),
            price: Number(p.price ?? 0),
          });
        }
      });
      setRows(flattened);
    } catch {
      setError("Không thể tải dữ liệu tồn kho theo kích cỡ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const filtered = useMemo(() => {
    let list = rows;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.productName || "").toLowerCase().includes(q) ||
          (r.category || "").toLowerCase().includes(q) ||
          (r.sizeName || "").toLowerCase().includes(q)
      );
    }
    if (stockFilter === "low") {
      list = list.filter((r) => r.quantity > 0 && r.quantity <= 10);
    } else if (stockFilter === "out") {
      list = list.filter((r) => r.quantity <= 0);
    }
    return list;
  }, [rows, search, stockFilter]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  if (error) return <ErrorState description={error} onRetry={fetchInventory} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-extrabold text-ink">
            Tồn kho theo kích cỡ sản phẩm
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Theo dõi số lượng tồn kho và đơn giá từng biến thể kích cỡ
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={fetchInventory}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Làm mới
        </Button>
      </div>

      <DataTable
        loading={loading}
        data={paged}
        rowKey="id"
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Tìm sản phẩm, danh mục hoặc size..."
        filtersSlot={
          <select
            aria-label="Lọc tình trạng tồn kho"
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[40px] px-3 rounded-sm border border-line bg-surface text-xs font-medium text-ink"
          >
            <option value="all">Tất cả mức tồn</option>
            <option value="low">Sắp hết hàng (≤10)</option>
            <option value="out">Đã hết hàng (0)</option>
          </select>
        }
        columns={[
          {
            key: "product",
            title: "Sản phẩm",
            render: (_, row) => (
              <div>
                <p className="font-semibold text-ink">{row.productName}</p>
                <p className="text-xs text-ink-muted">{row.category}</p>
              </div>
            ),
          },
          {
            key: "size",
            title: "Kích cỡ",
            render: (_, row) => (
              <span className="px-2.5 py-1 rounded-xs bg-surface-subtle border border-line font-mono text-xs font-semibold">
                {row.sizeName}
              </span>
            ),
          },
          {
            key: "price",
            title: "Đơn giá",
            align: "right",
            render: (_, row) => (
              <span className="font-mono font-semibold tabular-nums">
                {formatVND(row.price)}
              </span>
            ),
          },
          {
            key: "quantity",
            title: "Tồn kho",
            align: "right",
            render: (_, row) => (
              <span className="font-mono font-bold tabular-nums">
                {row.quantity}
              </span>
            ),
          },
          {
            key: "status",
            title: "Trạng thái",
            render: (_, row) => (
              <StatusBadge
                size="xs"
                status={
                  row.quantity <= 0
                    ? "OUT_OF_STOCK"
                    : row.quantity <= 10
                    ? "LOW_STOCK"
                    : "IN_STOCK"
                }
              />
            ),
          },
        ]}
        pagination={{
          currentPage: page,
          totalPages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
          totalItems: filtered.length,
          pageSize: PAGE_SIZE,
          onPageChange: setPage,
        }}
      />
    </div>
  );
};

export default ProductSizes;
