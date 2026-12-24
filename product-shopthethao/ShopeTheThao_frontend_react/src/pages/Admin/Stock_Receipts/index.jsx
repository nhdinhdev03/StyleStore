import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Table, Button, Modal, Form, Select, Tag } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { FileText, Pencil, Plus, Printer, Package, Truck, Wallet } from "lucide-react";
import { productsApi, suppliersApi, stock_ReceiptsAPi } from "api/Admin";
import "./stock_receipts.scss";
import dayjs from "dayjs";
import { useShop, formatVND } from "context/ShopContext";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  PrintReceiptModal,
  StockReceiptForm,
  TableActions,
} from "components/Admin";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";
import { getFriendlyApiError } from "utils/networkStatus";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";

const computeReceiptTotals = (receipt) => {
  const items = Array.isArray(receipt?.receiptProducts) ? receipt.receiptProducts : [];
  let totalQty = 0;
  let totalValue = 0;
  items.forEach((p) => {
    const qty = Number(p?.quantity) || 0;
    const line =
      Number(p?.totalAmount) > 0
        ? Number(p.totalAmount)
        : qty * (Number(p?.price) || 0);
    totalQty += qty;
    totalValue += line;
  });
  return { totalQty, totalValue };
};

const Stock_Receipts = () => {
  const isMobile = useIsMobileViewport(768);
  const [searchParams, setSearchParams] = useSearchParams();
  const printRef = useRef(null);
  const searchTimerRef = useRef(null);
  const prefillHandledRef = useRef(false);
  const { refreshCatalog } = useShop();

  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [mobileDetailReceipt, setMobileDetailReceipt] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(null);
  const [form] = Form.useForm();

  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stockReceipts, setStockReceipts] = useState([]);

  const [searchText, setSearchText] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("DATE_DESC");
  const [refreshTick, setRefreshTick] = useState(0);
  const [globalStats, setGlobalStats] = useState({ total: 0, qty: 0, value: 0 });
  const [statsLoading, setStatsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchReceipts = async () => {
      setLoading(true);
      try {
        const extraParams = {};
        if (supplierFilter !== "ALL") extraParams.supplierId = Number(supplierFilter);
        if (sortBy && sortBy !== "DATE_DESC") extraParams.sortBy = sortBy;
        const res = await stock_ReceiptsAPi.getByPage(
          currentPage,
          pageSize,
          searchText,
          extraParams
        );
        if (active) {
          setStockReceipts(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems || 0));
        }
      } catch (error) {
        if (active && !error?.isNetworkError) {
          message.error(getFriendlyApiError(error, "Không thể tải danh sách phiếu nhập kho."));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchReceipts();
    return () => {
      active = false;
    };
  }, [currentPage, pageSize, searchText, supplierFilter, sortBy, refreshTick]);

  useEffect(() => {
    let active = true;
    const fetchLookups = async () => {
      try {
        const [productsRes, suppliersRes] = await Promise.all([
          productsApi.getAll(),
          suppliersApi.getAll(),
        ]);
        if (!active) return;
        setProducts(Array.isArray(productsRes?.data) ? productsRes.data : []);
        setSuppliers(Array.isArray(suppliersRes?.data) ? suppliersRes.data : []);
      } catch (error) {
        if (active) {
          message.error("Không thể tải danh mục nhà cung cấp / sản phẩm.");
        }
      }
    };

    fetchLookups();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  useEffect(() => {
    let active = true;
    setStatsLoading(true);
    stock_ReceiptsAPi
      .getAll()
      .then((res) => {
        if (!active) return;
        const all = Array.isArray(res?.data) ? res.data : [];
        const summary = all.reduce(
          (acc, r) => {
            const { totalQty, totalValue } = computeReceiptTotals(r);
            acc.qty += totalQty;
            acc.value += totalValue;
            return acc;
          },
          { total: all.length, qty: 0, value: 0 }
        );
        setGlobalStats(summary);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  // Support jumping from ProductSizes with ?variantId=... to pre-fill a stock receipt
  useEffect(() => {
    const variantParam = searchParams.get("variantId");
    if (!variantParam || prefillHandledRef.current || products.length === 0) return;
    const targetId = Number(variantParam);
    let matchedProduct = null;
    let matchedVariant = null;
    for (const p of products) {
      const found = (p.sizes || []).find((s) => Number(s.id) === targetId);
      if (found) {
        matchedProduct = p;
        matchedVariant = found;
        break;
      }
    }
    if (matchedProduct && matchedVariant) {
      prefillHandledRef.current = true;
      setEditMode(null);
      form.resetFields();
      const basePrice = Number(matchedVariant.price || matchedProduct.price || 0);
      form.setFieldsValue({
        orderDate: dayjs(),
        receiptProducts: [
          {
            variantId: matchedVariant.id,
            productId: matchedProduct.id,
            quantity: 10,
            price: basePrice > 0 ? Math.round(basePrice * 0.7) : undefined,
          },
        ],
      });
      setModalVisible(true);
      setSearchParams({}, { replace: true });
    }
  }, [products, searchParams, form, setSearchParams]);

  const receiptFilterCount =
    (supplierFilter !== "ALL" ? 1 : 0) + (sortBy !== "DATE_DESC" ? 1 : 0);

  const displayedReceipts = useMemo(() => {
    return (stockReceipts || []).map((receipt) => {
      const { totalQty, totalValue } = computeReceiptTotals(receipt);
      return {
        ...receipt,
        key: receipt.id,
        computedTotalQty: totalQty,
        computedTotalValue: totalValue,
      };
    });
  }, [stockReceipts]);

  const handleResetReceiptFilters = () => {
    setSearchInput("");
    setSearchText("");
    setSupplierFilter("ALL");
    setSortBy("DATE_DESC");
    setCurrentPage(1);
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAddNew = () => {
    setEditMode(null);
    form.resetFields();
    form.setFieldsValue({
      orderDate: dayjs(),
      receiptProducts: [{ quantity: 10 }],
    });
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditMode(record);
    form.setFieldsValue({
      id: record.id,
      supplierId: record.supplierId,
      note: record.note || "",
      orderDate: record.orderDate ? dayjs(record.orderDate) : dayjs(),
      receiptProducts: (record.receiptProducts || []).map((item) => ({
        variantId: item.variantId,
        productId: item.productId,
        quantity: Number(item.quantity) || 1,
        price: Number(item.price) || 0,
      })),
    });
    setModalVisible(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const { receiptProducts = [], supplierId, note, orderDate } = values;

      const parsedSupplierId = parseInt(supplierId, 10);

      if (isNaN(parsedSupplierId)) {
        message.error("Vui lòng chọn nhà cung cấp hợp lệ!");
        return;
      }

      const seenVariants = new Set();
      for (const item of receiptProducts) {
        const keyId = item?.variantId || item?.productId;
        if (!keyId || Number(item.quantity) <= 0 || Number(item.price) <= 0) {
          message.error("Biến thể sản phẩm, số lượng và đơn giá nhập phải lớn hơn 0!");
          return;
        }
        if (seenVariants.has(keyId)) {
          message.error("Không được chọn trùng cùng một biến thể SKU trong một phiếu nhập!");
          return;
        }
        seenVariants.add(keyId);
      }

      const processedProducts = receiptProducts.map((product) => {
        const qty = Number(product.quantity);
        const unitPrice = Number(product.price);
        return {
          variantId: product.variantId ? Number(product.variantId) : null,
          productId: product.productId ? Number(product.productId) : null,
          quantity: qty,
          price: unitPrice,
          totalAmount: qty * unitPrice,
        };
      });

      const payload = {
        supplierId: parsedSupplierId,
        note: note ? String(note).trim() : null,
        orderDate: orderDate ? dayjs(orderDate).format("YYYY-MM-DD") : dayjs().format("YYYY-MM-DD"),
        receiptProducts: processedProducts,
      };

      setSubmitting(true);
      if (editMode) {
        await stock_ReceiptsAPi.update(editMode.id, payload);
        message.success("Cập nhật phiếu nhập kho thành công!");
      } else {
        await stock_ReceiptsAPi.create(payload);
        message.success("Tạo phiếu nhập kho thành công!");
      }

      setRefreshTick((t) => t + 1);
      refreshCatalog?.();
      setEditMode(null);
      setModalVisible(false);
      form.resetFields();
    } catch (error) {
      if (error?.errorFields) return;
      const serverMsg =
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message;
      message.error(serverMsg || "Lỗi khi lưu phiếu nhập kho!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewReceipt = (record) => {
    setSelectedReceipt(record);
    setPrintModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      const response = await stock_ReceiptsAPi.delete(id);
      message.success(
        typeof response?.data === "string"
          ? response.data
          : "Xóa phiếu nhập kho thành công!"
      );
      setRefreshTick((t) => t + 1);
      refreshCatalog?.();
    } catch (error) {
      const serverMsg =
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message;
      message.error(serverMsg || "Không thể xóa phiếu nhập kho!");
    }
  };

  const handleSearch = (value) => {
    setSearchInput(value);
    const searchValue = String(value || "").trim();
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setSearchText(searchValue);
      setCurrentPage(1);
    }, 300);
  };

  const userRoles = getStoredRoles();
  const canEditReceipt = canPerformAction(userRoles, ADMIN_ACTIONS.STOCK_RECEIPTS_EDIT);
  const canDeleteReceipt = canPerformAction(userRoles, ADMIN_ACTIONS.STOCK_RECEIPTS_DELETE);
  const actionBtnCount = 1 + (canEditReceipt ? 1 : 0) + (canDeleteReceipt ? 1 : 0);

  const columns = [
    {
      title: "Mã phiếu",
      dataIndex: "id",
      key: "id",
      width: 108,
      render: (id) => (
        <span className="font-mono font-bold whitespace-nowrap">
          PNK-{String(id).padStart(4, "0")}
        </span>
      ),
    },
    {
      title: "Ngày nhập",
      dataIndex: "orderDate",
      key: "orderDate",
      width: 106,
      render: (orderDate) => (
        <span className="font-mono text-xs whitespace-nowrap">
          {orderDate ? dayjs(orderDate).format("DD/MM/YYYY") : "—"}
        </span>
      ),
    },
    {
      title: "Nhà cung cấp · Người lập",
      dataIndex: "supplierName",
      key: "supplierName",
      width: 220,
      render: (name, record) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className="font-semibold">{name || "—"}</span>
          <span style={{ fontSize: 12, color: "#71717a" }}>
            Lập bởi: {record.createdByName || record.createdById || "Hệ thống"}
          </span>
        </div>
      ),
    },
    {
      title: "Thương hiệu / Ghi chú",
      dataIndex: "brandName",
      key: "brandName",
      width: 170,
      render: (brand, record) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {brand ? (
            <Tag color="default" style={{ fontWeight: 600, borderRadius: 4, width: "fit-content" }}>
              {brand}
            </Tag>
          ) : null}
          {record.note ? (
            <span style={{ fontSize: 12, color: "#52525b" }}>{record.note}</span>
          ) : !brand ? (
            "—"
          ) : null}
        </div>
      ),
    },
    {
      title: "Chi tiết biến thể SKU & Đơn giá nhập",
      key: "receiptProducts",
      width: 340,
      render: (_, record) => (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {(record.receiptProducts || []).map((p, idx) => (
            <div
              key={`${p.variantId || p.productId || idx}`}
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 10,
                fontSize: 13,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <span style={{ fontWeight: 500 }}>{p.productName}</span>
                {(p.sizeName || p.colorName || p.sku) && (
                  <span
                    style={{
                      marginLeft: 6,
                      fontSize: 11,
                      fontFamily: "var(--ss-font-mono, monospace)",
                      color: "#71717a",
                    }}
                  >
                    [{[p.sizeName, p.colorName, p.sku].filter(Boolean).join(" · ")}]
                  </span>
                )}
              </div>
              <span
                style={{
                  fontFamily: "var(--ss-font-mono, monospace)",
                  fontSize: 12,
                  color: "#52525b",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {p.quantity} × {formatVND(p.price)}
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: "Tổng SL",
      key: "totalQty",
      width: 84,
      align: "right",
      render: (_, record) => (
        <span className="font-mono font-semibold tabular-nums">
          {record.computedTotalQty.toLocaleString("vi-VN")}
        </span>
      ),
    },
    {
      title: "Tổng giá trị",
      key: "totalValue",
      width: 138,
      align: "right",
      render: (_, record) => (
        <span
          className="font-mono font-bold tabular-nums whitespace-nowrap"
          style={{ color: "#b83b23" }}
        >
          {formatVND(record.computedTotalValue)}
        </span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      width: isMobile
        ? actionBtnCount >= 2
          ? 92
          : 68
        : Math.max(84, 34 + actionBtnCount * 40),
      align: "center",
      render: (_, record) => (
        <TableActions
          record={record}
          onEdit={canEditReceipt ? handleEdit : undefined}
          onDelete={canDeleteReceipt ? handleDelete : undefined}
          onView={handleViewReceipt}
        />
      ),
    },
  ];

  return (
    <div className="stock-receipts-page">
      <div className="content-wrapper">
        <div className="mb-3">
          <h2 className="page-title" style={{ marginBottom: 4 }}>
            Quản lý Phiếu nhập kho
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#71717a" }}>
            Theo dõi chứng từ nhập hàng, đơn giá nhập và tổng giá trị theo nhà cung cấp &amp; thương hiệu
          </p>
        </div>

        {/* Summary KPI Strip */}
        <AdminStatStrip
          loading={statsLoading && globalStats.total === 0}
          items={[
            {
              key: "total",
              label: "Tổng số phiếu nhập",
              value: globalStats.total || totalItems,
              hint: "Toàn bộ chứng từ kho",
              icon: FileText,
              tone: "neutral",
            },
            {
              key: "qty",
              label: "Tổng SL đã nhập",
              value: `${globalStats.qty.toLocaleString("vi-VN")} SP`,
              hint: "Toàn bộ phiếu nhập kho",
              icon: Package,
              tone: "blue",
            },
            {
              key: "value",
              label: "Tổng giá trị nhập",
              value: formatVND(globalStats.value),
              valueSize: "md",
              hint: "Toàn bộ phiếu nhập kho",
              icon: Wallet,
              tone: "amber",
            },
            {
              key: "suppliers",
              label: "Nhà cung cấp",
              value: suppliers.length,
              hint: "Đối tác cung ứng liên kết",
              icon: Truck,
              tone: "green",
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchInput}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm mã phiếu, nhà cung cấp, thương hiệu, sản phẩm, ngày..."
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            setCurrentPage(1);
          }}
          sortOptions={[
            { value: "DATE_DESC", label: "Mới nhất" },
            { value: "DATE_ASC", label: "Cũ nhất" },
            { value: "VALUE_DESC", label: "Giá trị cao → thấp" },
            { value: "VALUE_ASC", label: "Giá trị thấp → cao" },
            { value: "QTY_DESC", label: "SL nhập nhiều nhất" },
          ]}
          activeFilterCount={receiptFilterCount}
          onResetFilters={handleResetReceiptFilters}
          resultText={
            receiptFilterCount > 0 || searchText
              ? `Tìm thấy ${totalItems} / ${globalStats.total || totalItems} phiếu nhập phù hợp`
              : null
          }
          extra={
            <Select
              value={supplierFilter}
              onChange={(val) => {
                setSupplierFilter(val);
                setCurrentPage(1);
              }}
              showSearch
              optionFilterProp="label"
              className="w-full sm:w-[190px] !h-[42px]"
              options={[
                { value: "ALL", label: "Tất cả nhà cung cấp" },
                ...suppliers.map((s) => ({
                  value: String(s.id),
                  label: s.name,
                })),
              ]}
            />
          }
          onRefresh={() => setRefreshTick((t) => t + 1)}
          refreshLoading={loading}
          actionLabel="Nhập phiếu mới"
          actionIcon={<Plus size={16} strokeWidth={2.2} />}
          onAction={handleAddNew}
        />

        <Modal
          title={
            <AdminModalTitle
              icon={editMode ? Pencil : FileText}
              tone={editMode ? "edit" : "primary"}
              title={
                editMode
                  ? `Cập nhật Phiếu nhập kho #${editMode.id}`
                  : "Tạo Phiếu nhập kho mới"
              }
              subtitle="Số lượng tồn kho của các biến thể SKU sẽ được tự động cập nhật"
            />
          }
          open={modalVisible}
          onCancel={() => {
            if (submitting) return;
            setModalVisible(false);
            setEditMode(null);
            form.resetFields();
          }}
          onOk={handleModalOk}
          confirmLoading={submitting}
          maskClosable={!submitting}
          destroyOnClose
          okText={editMode ? "Lưu cập nhật" : "Tạo phiếu nhập"}
          cancelText="Hủy"
          width={980}
          centered
        >
          <StockReceiptForm
            form={form}
            suppliers={suppliers}
            products={products}
            editMode={editMode}
          />
        </Modal>

        <PrintReceiptModal
          visible={printModalVisible}
          onClose={() => setPrintModalVisible(false)}
          receipt={selectedReceipt}
          onPrint={handlePrint}
          printRef={printRef}
        />

        {isMobile ? (
          <AdminMobileList
            items={displayedReceipts}
            loading={loading}
            emptyText="Không có phiếu nhập kho nào phù hợp."
            hint="Chạm vào phiếu nhập để xem chi tiết SKU, in phiếu hoặc thao tác."
            onItemClick={setMobileDetailReceipt}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-[#09090b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(r) => `PNK-${String(r.id).padStart(4, "0")} · ${r.supplierName || "—"}`}
            renderSubtitle={(r) =>
              `${r.orderDate ? dayjs(r.orderDate).format("DD/MM/YYYY") : "—"} · ${r.computedTotalQty} SP`
            }
            renderMeta={(r) => (
              <>
                <span className="text-[12px] font-mono font-bold text-[#b83b23] tabular-nums">
                  {formatVND(r.computedTotalValue)}
                </span>
                {r.brandName && (
                  <Tag className="!m-0 !text-[10.5px] !rounded">{r.brandName}</Tag>
                )}
              </>
            )}
          />
        ) : (
          <div className="table-container">
            <Table
              columns={columns}
              pagination={false}
              loading={loading}
              scroll={{ x: 1340 }}
              dataSource={displayedReceipts}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailReceipt)}
          onClose={() => setMobileDetailReceipt(null)}
          code={
            mobileDetailReceipt
              ? `PNK-${String(mobileDetailReceipt.id).padStart(4, "0")}`
              : ""
          }
          badge={
            mobileDetailReceipt?.brandName
              ? { label: mobileDetailReceipt.brandName, color: "default" }
              : { label: "Phiếu nhập", color: "blue" }
          }
          title={mobileDetailReceipt?.supplierName || "Phiếu nhập kho"}
          subtitle={
            mobileDetailReceipt
              ? `Ngày nhập: ${mobileDetailReceipt.orderDate ? dayjs(mobileDetailReceipt.orderDate).format("DD/MM/YYYY") : "—"}`
              : undefined
          }
          fields={[
            {
              label: "Tổng SL nhập",
              value: mobileDetailReceipt
                ? `${mobileDetailReceipt.computedTotalQty.toLocaleString("vi-VN")} SP`
                : "—",
              mono: true,
            },
            {
              label: "Tổng giá trị",
              value: mobileDetailReceipt
                ? formatVND(mobileDetailReceipt.computedTotalValue)
                : "—",
              mono: true,
              valueClassName: "text-[#b83b23]",
            },
            {
              label: "Người lập",
              value:
                mobileDetailReceipt?.createdByName ||
                mobileDetailReceipt?.createdById ||
                "Hệ thống",
              fullWidth: true,
            },
            {
              label: "Ghi chú",
              value: mobileDetailReceipt?.note || "—",
              fullWidth: true,
              hidden: !mobileDetailReceipt?.note,
            },
          ]}
          extraActions={
            <Button
              icon={<Printer className="w-4 h-4" />}
              onClick={() => {
                const target = mobileDetailReceipt;
                setMobileDetailReceipt(null);
                handleViewReceipt(target);
              }}
              className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
            >
              In phiếu
            </Button>
          }
          onEdit={
            mobileDetailReceipt && canEditReceipt
              ? () => handleEdit(mobileDetailReceipt)
              : null
          }
          onDelete={
            mobileDetailReceipt && canDeleteReceipt
              ? () => handleDelete(mobileDetailReceipt.id)
              : null
          }
          deleteTitle={
            mobileDetailReceipt
              ? `Xóa phiếu PNK-${String(mobileDetailReceipt.id).padStart(4, "0")}?`
              : "Xóa phiếu nhập?"
          }
        >
          {Array.isArray(mobileDetailReceipt?.receiptProducts) &&
            mobileDetailReceipt.receiptProducts.length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#71717a] m-0 mb-2">
                  Chi tiết biến thể ({mobileDetailReceipt.receiptProducts.length})
                </p>
                <div className="rounded-lg border border-[#e4e4e7] divide-y divide-[#e4e4e7] overflow-hidden">
                  {mobileDetailReceipt.receiptProducts.map((p, idx) => (
                    <div
                      key={`${p.variantId || p.productId || idx}`}
                      className="p-2.5 bg-white flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-[#09090b] m-0 leading-snug">
                          {p.productName}
                        </p>
                        {(p.sizeName || p.colorName || p.sku) && (
                          <p className="text-[11px] font-mono text-[#71717a] m-0 mt-0.5">
                            {[p.sizeName, p.colorName, p.sku].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      <span className="text-[12px] font-mono font-semibold text-[#52525b] whitespace-nowrap shrink-0 tabular-nums">
                        {p.quantity} × {formatVND(p.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </AdminMobileSheet>

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="phiếu nhập"
        />
      </div>
    </div>
  );
};

export default Stock_Receipts;
