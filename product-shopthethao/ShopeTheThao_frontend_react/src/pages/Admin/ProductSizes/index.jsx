import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button as AntButton, Select, Tooltip } from "components/ui/shadcn";
import { RefreshCw, ExternalLink, PackagePlus, Boxes, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import axiosClient from "api/global/axiosClient";
import { formatVND } from "context/ShopContext";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { DataTable, Button, StatusBadge, ErrorState } from "components/ui";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { matchesVietnamese } from "utils/vietnameseSearch";

const ProductSizes = () => {
  const isMobile = useIsMobileViewport(768);
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("DEFAULT");
  const [mobileDetailVariant, setMobileDetailVariant] = useState(null);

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
              sku: ps.sku || `SS-${String(p.id).padStart(4, "0")}`,
              productId: p.id,
              productName: p.name,
              brand: p.brand?.name || "—",
              category: p.categorie?.name || "—",
              sizeName: ps.size?.name || "Tiêu chuẩn",
              colorId: ps.color?.id ?? null,
              colorName: ps.color?.name || "—",
              colorHex: ps.color?.hexCode || null,
              quantity: Number(ps.quantity ?? 0),
              price: Number(ps.price ?? p.price ?? 0),
              compareAtPrice: Number(ps.compareAtPrice ?? 0),
              isActive: ps.isActive !== false,
            });
          });
        } else {
          flattened.push({
            id: `prod-${p.id}`,
            sku: `SS-${String(p.id).padStart(4, "0")}`,
            productId: p.id,
            productName: p.name,
            brand: p.brand?.name || "—",
            category: p.categorie?.name || "—",
            sizeName: "Mặc định",
            colorId: null,
            colorName: "—",
            colorHex: null,
            quantity: Number(p.quantity ?? 0),
            price: Number(p.price ?? 0),
            compareAtPrice: Number(p.compareAtPrice ?? 0),
            isActive: true,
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

  const brandOptions = useMemo(() => {
    const names = Array.from(
      new Set(rows.map((r) => r.brand).filter((b) => b && b !== "—"))
    ).sort((a, b) => a.localeCompare(b));
    return [
      { value: "ALL", label: "Tất cả thương hiệu" },
      ...names.map((n) => ({ value: n, label: n })),
    ];
  }, [rows]);

  const categoryOptions = useMemo(() => {
    const names = Array.from(
      new Set(rows.map((r) => r.category).filter((c) => c && c !== "—"))
    ).sort((a, b) => a.localeCompare(b));
    return [
      { value: "ALL", label: "Tất cả danh mục" },
      ...names.map((n) => ({ value: n, label: n })),
    ];
  }, [rows]);

  const variantFilterCount =
    (stockFilter !== "all" ? 1 : 0) +
    (brandFilter !== "ALL" ? 1 : 0) +
    (categoryFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "DEFAULT" ? 1 : 0);

  const filtered = useMemo(() => {
    let list = rows;
    if (search.trim()) {
      list = list.filter((r) =>
        matchesVietnamese(
          search,
          r.productName,
          r.sku,
          r.brand,
          r.category,
          r.sizeName,
          r.colorName
        )
      );
    }
    if (brandFilter !== "ALL") {
      list = list.filter((r) => r.brand === brandFilter);
    }
    if (categoryFilter !== "ALL") {
      list = list.filter((r) => r.category === categoryFilter);
    }
    if (stockFilter === "low") {
      list = list.filter((r) => r.quantity > 0 && r.quantity <= 10);
    } else if (stockFilter === "out") {
      list = list.filter((r) => r.quantity <= 0);
    } else if (stockFilter === "in") {
      list = list.filter((r) => r.quantity > 10);
    }
    if (sortBy !== "DEFAULT") {
      list = [...list].sort((a, b) => {
        if (sortBy === "QTY_ASC") return a.quantity - b.quantity;
        if (sortBy === "QTY_DESC") return b.quantity - a.quantity;
        if (sortBy === "PRICE_ASC") return a.price - b.price;
        if (sortBy === "PRICE_DESC") return b.price - a.price;
        if (sortBy === "NAME_ASC") return (a.productName || "").localeCompare(b.productName || "");
        if (sortBy === "SKU_ASC") return (a.sku || "").localeCompare(b.sku || "");
        return 0;
      });
    }
    return list;
  }, [rows, search, stockFilter, brandFilter, categoryFilter, sortBy]);

  const handleResetVariantFilters = () => {
    setSearch("");
    setStockFilter("all");
    setBrandFilter("ALL");
    setCategoryFilter("ALL");
    setSortBy("DEFAULT");
    resetPage();
  };

  const stockStats = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outStock = 0;
    rows.forEach((r) => {
      if (r.quantity <= 0) outStock += 1;
      else if (r.quantity <= 10) lowStock += 1;
      else inStock += 1;
    });
    return { total: rows.length, inStock, lowStock, outStock };
  }, [rows]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData: paged,
    resetPage,
  } = useClientPagination(filtered, 10);

  const goToProductDetail = useCallback(
    (row) => {
      if (!row?.productId) {
        navigate(ADMIN_ROUTES.CATALOG.PRODUCTS);
        return;
      }
      const params = new URLSearchParams();
      params.set("productId", String(row.productId));
      if (typeof row.id === "number") params.set("variantId", String(row.id));
      if (row.colorId !== null && row.colorId !== undefined) {
        params.set("colorId", String(row.colorId));
      }
      if (row.sku) params.set("sku", String(row.sku));
      navigate(`${ADMIN_ROUTES.CATALOG.PRODUCTS}?${params.toString()}`);
    },
    [navigate]
  );

  if (error) return <ErrorState description={error} onRetry={fetchInventory} />;

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div className="header-container !mb-0">
        <div>
          <h2 className="page-title">
            Tồn kho theo kích cỡ sản phẩm
          </h2>
          <p className="text-xs text-ink-muted mt-1 m-0">
            Theo dõi số lượng tồn kho và đơn giá từng biến thể kích cỡ
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchInventory}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Làm mới
          </Button>
        </div>
      </div>

      <AdminStatStrip
        activeKey={stockFilter}
        loading={loading && rows.length === 0}
        className="!mb-0"
        items={[
          {
            key: "all",
            label: "Tổng biến thể SKU",
            value: stockStats.total,
            hint: "Toàn bộ sản phẩm & size",
            icon: Boxes,
            tone: "neutral",
            onClick: () => {
              setStockFilter("all");
              resetPage();
            },
          },
          {
            key: "in",
            label: "Còn hàng ổn định",
            value: stockStats.inStock,
            hint: "Số lượng tồn > 10 SP",
            icon: CheckCircle2,
            tone: "green",
            onClick: () => {
              setStockFilter("in");
              resetPage();
            },
          },
          {
            key: "low",
            label: "Sắp hết hàng (≤10)",
            value: stockStats.lowStock,
            hint: "Nên lên phiếu nhập thêm",
            icon: AlertTriangle,
            tone: "amber",
            dot: stockStats.lowStock > 0,
            pulse: stockStats.lowStock > 0,
            onClick: () => {
              setStockFilter("low");
              resetPage();
            },
          },
          {
            key: "out",
            label: "Đã hết hàng (0)",
            value: stockStats.outStock,
            hint: "Cần nhập kho bổ sung ngay",
            icon: XCircle,
            tone: "red",
            dot: stockStats.outStock > 0,
            onClick: () => {
              setStockFilter("out");
              resetPage();
            },
          },
        ]}
      />

      <AdminPageToolbar
        className="!mb-0"
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          resetPage();
        }}
        searchPlaceholder="Tìm sản phẩm, mã SKU, thương hiệu, danh mục, size, màu..."
        extra={
          <>
            <Select
              aria-label="Lọc tình trạng tồn kho"
              value={stockFilter}
              onChange={(val) => {
                setStockFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[175px] !h-[42px]"
              options={[
                { value: "all", label: "Tất cả mức tồn" },
                { value: "in", label: "Còn ổn định (>10)" },
                { value: "low", label: "Sắp hết hàng (≤10)" },
                { value: "out", label: "Đã hết hàng (0)" },
              ]}
            />
            <Select
              aria-label="Lọc theo thương hiệu"
              value={brandFilter}
              onChange={(val) => {
                setBrandFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[165px] !h-[42px]"
              showSearch
              optionFilterProp="label"
              options={brandOptions}
            />
            <Select
              aria-label="Lọc theo danh mục"
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[165px] !h-[42px]"
              showSearch
              optionFilterProp="label"
              options={categoryOptions}
            />
          </>
        }
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          resetPage();
        }}
        sortOptions={[
          { value: "DEFAULT", label: "Mặc định" },
          { value: "QTY_ASC", label: "Tồn kho tăng dần" },
          { value: "QTY_DESC", label: "Tồn kho giảm dần" },
          { value: "PRICE_ASC", label: "Giá thấp → cao" },
          { value: "PRICE_DESC", label: "Giá cao → thấp" },
          { value: "NAME_ASC", label: "Tên sản phẩm A → Z" },
          { value: "SKU_ASC", label: "Mã SKU A → Z" },
        ]}
        activeFilterCount={variantFilterCount}
        onResetFilters={handleResetVariantFilters}
        resultText={
          variantFilterCount > 0 || search.trim()
            ? `Tìm thấy ${filtered.length} / ${rows.length} biến thể SKU phù hợp`
            : null
        }
        onRefresh={fetchInventory}
        refreshLoading={loading}
      />

      {isMobile ? (
        <>
          <AdminMobileList
            items={paged}
            loading={loading}
            emptyText="Không tìm thấy biến thể tồn kho nào phù hợp."
            hint="Chạm vào biến thể để xem SKU, giá và thao tác nhanh."
            onItemClick={setMobileDetailVariant}
            renderLeading={(row) => (
              <div className="min-w-[46px] h-11 px-2 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex flex-col items-center justify-center shrink-0">
                <span className="font-mono text-[11px] font-bold text-[#09090b] leading-tight">
                  {row.sizeName}
                </span>
                {row.colorHex && (
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-[#e4e4e7] mt-0.5"
                    style={{ backgroundColor: row.colorHex }}
                  />
                )}
              </div>
            )}
            renderTitle={(row) => row.productName}
            renderSubtitle={(row) =>
              `${row.sku}${row.colorName && row.colorName !== "—" ? ` · ${row.colorName}` : ""}${row.brand !== "—" ? ` · ${row.brand}` : ""}`
            }
            renderMeta={(row) => (
              <>
                <span className="text-[12px] font-mono font-bold text-[#09090b] tabular-nums">
                  {formatVND(row.price)}
                </span>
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
                <span className="text-[11px] font-mono font-semibold text-[#52525b]">
                  Tồn: {row.quantity}
                </span>
              </>
            )}
          />
          <AdminMobileSheet
            open={Boolean(mobileDetailVariant)}
            onClose={() => setMobileDetailVariant(null)}
            code={mobileDetailVariant?.sku}
            badge={
              mobileDetailVariant ? (
                <StatusBadge
                  size="xs"
                  status={
                    mobileDetailVariant.quantity <= 0
                      ? "OUT_OF_STOCK"
                      : mobileDetailVariant.quantity <= 10
                      ? "LOW_STOCK"
                      : "IN_STOCK"
                  }
                />
              ) : null
            }
            title={mobileDetailVariant?.productName}
            subtitle={
              mobileDetailVariant
                ? `${mobileDetailVariant.brand !== "—" ? `${mobileDetailVariant.brand} · ` : ""}${mobileDetailVariant.category}`
                : undefined
            }
            fields={[
              { label: "Kích cỡ", value: mobileDetailVariant?.sizeName || "—", mono: true },
              {
                label: "Màu sắc",
                value: mobileDetailVariant?.colorName && mobileDetailVariant.colorName !== "—" ? (
                  <span className="inline-flex items-center gap-1.5">
                    {mobileDetailVariant.colorHex && (
                      <span
                        className="w-3 h-3 rounded-full border border-[#e4e4e7]"
                        style={{ backgroundColor: mobileDetailVariant.colorHex }}
                      />
                    )}
                    {mobileDetailVariant.colorName}
                  </span>
                ) : (
                  "Mặc định"
                ),
              },
              {
                label: "Giá bán",
                value: mobileDetailVariant ? formatVND(mobileDetailVariant.price) : "—",
                mono: true,
              },
              {
                label: "Tồn kho",
                value: mobileDetailVariant ? `${mobileDetailVariant.quantity} SP` : "—",
                mono: true,
                valueClassName:
                  mobileDetailVariant?.quantity <= 0
                    ? "text-[#B91C1C]"
                    : mobileDetailVariant?.quantity <= 10
                    ? "text-[#B45309]"
                    : "text-[#047857]",
              },
              {
                label: "Giá gốc (so sánh)",
                value:
                  mobileDetailVariant?.compareAtPrice > mobileDetailVariant?.price
                    ? formatVND(mobileDetailVariant.compareAtPrice)
                    : "—",
                mono: true,
                fullWidth: true,
              },
            ]}
            footerContent={
              <div className="flex items-center gap-2 w-full">
                <AntButton
                  icon={<Boxes className="w-4 h-4" />}
                  onClick={() => {
                    const target = mobileDetailVariant;
                    setMobileDetailVariant(null);
                    goToProductDetail(target);
                  }}
                  className="flex-1 !h-[42px] !rounded-lg !font-semibold"
                >
                  Chi tiết SP
                </AntButton>
                <AntButton
                  type="primary"
                  icon={<PackagePlus className="w-4 h-4" />}
                  onClick={() => {
                    const targetVariantId = mobileDetailVariant?.id;
                    setMobileDetailVariant(null);
                    navigate(
                      `${ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS}${
                        targetVariantId && typeof targetVariantId === "number"
                          ? `?variantId=${targetVariantId}`
                          : ""
                      }`
                    );
                  }}
                  className="flex-1 !h-[42px] !rounded-lg !font-semibold !bg-[#18181b] !border-[#18181b]"
                >
                  Nhập thêm kho
                </AntButton>
              </div>
            }
          />
        </>
      ) : (
        <DataTable
          loading={loading}
          data={paged}
          rowKey="id"
          columns={[
            {
              key: "sku",
              title: "Mã SKU",
              render: (_, row) => (
                <span className="font-mono text-xs font-semibold text-ink-secondary">
                  {row.sku}
                </span>
              ),
            },
            {
              key: "product",
              title: "Sản phẩm · Thương hiệu",
              render: (_, row) => (
                <div>
                  <button
                    type="button"
                    onClick={() => goToProductDetail(row)}
                    className="text-left font-semibold text-ink hover:text-[#1D4ED8] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                    title="Bấm để mở chi tiết sản phẩm & biến thể này"
                  >
                    {row.productName}
                  </button>
                  <p className="text-xs text-ink-muted m-0">
                    {row.brand !== "—" ? `${row.brand} · ` : ""}
                    {row.category}
                  </p>
                </div>
              ),
            },
            {
              key: "size",
              title: "Kích cỡ · Màu sắc",
              render: (_, row) => (
                <div className="inline-flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-xs bg-surface-subtle border border-line font-mono text-xs font-semibold">
                    {row.sizeName}
                  </span>
                  {row.colorName && row.colorName !== "—" && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xs bg-surface border border-line text-xs">
                      {row.colorHex && (
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-line-strong inline-block"
                          style={{ backgroundColor: row.colorHex }}
                        />
                      )}
                      {row.colorName}
                    </span>
                  )}
                </div>
              ),
            },
            {
              key: "price",
              title: "Giá bán / Giá gốc",
              align: "right",
              render: (_, row) => (
                <div className="flex flex-col items-end">
                  <span className="font-mono font-semibold tabular-nums text-ink">
                    {formatVND(row.price)}
                  </span>
                  {row.compareAtPrice > row.price && (
                    <span className="font-mono text-[11px] text-ink-muted line-through tabular-nums">
                      {formatVND(row.compareAtPrice)}
                    </span>
                  )}
                </div>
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
            {
              key: "actions",
              title: "Thao tác",
              fixed: "right",
              align: "center",
              width: "108px",
              render: (_, row) => (
                <div className="inline-flex items-center justify-center gap-1.5">
                  <Tooltip title="Mở chi tiết sản phẩm & đúng biến thể này">
                    <button
                      type="button"
                      onClick={() => goToProductDetail(row)}
                      aria-label={`Mở chi tiết sản phẩm ${row.productName} (${row.sku})`}
                      className="ss-action-btn ss-action-btn--primary"
                    >
                      <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </Tooltip>
                  <Tooltip title="Tạo phiếu nhập kho cho biến thể này">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `${ADMIN_ROUTES.INVENTORY.STOCK_RECEIPTS}${
                            typeof row.id === "number" ? `?variantId=${row.id}` : ""
                          }`
                        )
                      }
                      aria-label={`Nhập thêm kho cho ${row.productName}`}
                      className="ss-action-btn ss-action-btn--edit"
                    >
                      <PackagePlus size={15} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </Tooltip>
                </div>
              ),
            },
          ]}
        />
      )}

      <AdminPaginationBar
        totalPages={totalPages}
        totalItems={totalItems}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        handlePageSizeChange={handlePageSizeChange}
        itemLabel="biến thể"
      />
    </div>
  );
};

export default ProductSizes;
