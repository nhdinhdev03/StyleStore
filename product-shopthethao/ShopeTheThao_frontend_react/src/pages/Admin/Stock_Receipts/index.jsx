import React, { useEffect, useMemo, useRef, useState } from "react";
import TrashShortcutButton from "components/Admin/common/TrashShortcutButton";
import {
  Table,
  message,
  Button,
  Row,
  Select,
  Modal,
  Form,
  Col,
  Input,
  Tag,
} from "antd";
import { Plus } from "lucide-react";
import { SearchOutlined, ReloadOutlined } from "@ant-design/icons";
import { productsApi, suppliersApi, stock_ReceiptsAPi } from "api/Admin";
import "./stock_receipts.scss";
import PaginationComponent from "components/User/PaginationComponent";
import brandsApi from "api/Admin/Brands/Brands";
import dayjs from "dayjs";
import { useShop, formatVND } from "context/ShopContext";
import {
  PrintReceiptModal,
  StockReceiptForm,
  TableActions,
} from "components/Admin";
import { ADMIN_ACTIONS } from "hooks/roles";
import { canPerformAction, getStoredRoles } from "utils/roleManager";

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
  const printRef = useRef(null);
  const searchTimerRef = useRef(null);
  const { refreshCatalog } = useShop();

  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(null);
  const [form] = Form.useForm();

  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [brands, setBrands] = useState([]);
  const [stockReceipts, setStockReceipts] = useState([]);

  const [searchText, setSearchText] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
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
        const res = await stock_ReceiptsAPi.getByPage(
          currentPage,
          pageSize,
          searchText
        );
        if (active) {
          setStockReceipts(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems || 0));
        }
      } catch (error) {
        if (active) {
          message.error("Không thể tải danh sách phiếu nhập kho từ máy chủ.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchReceipts();
    return () => {
      active = false;
    };
  }, [currentPage, pageSize, searchText, refreshTick]);

  useEffect(() => {
    let active = true;
    const fetchLookups = async () => {
      try {
        const [productsRes, suppliersRes, brandsRes] = await Promise.all([
          productsApi.getAll(),
          suppliersApi.getAll(),
          brandsApi.getAll(),
        ]);
        if (!active) return;
        setProducts(Array.isArray(productsRes?.data) ? productsRes.data : []);
        setSuppliers(Array.isArray(suppliersRes?.data) ? suppliersRes.data : []);
        setBrands(Array.isArray(brandsRes?.data) ? brandsRes.data : []);
      } catch (error) {
        if (active) {
          message.error("Không thể tải danh mục nhà cung cấp / thương hiệu / sản phẩm.");
        }
      }
    };

    fetchLookups();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const pageSummary = useMemo(() => {
    return stockReceipts.reduce(
      (acc, r) => {
        const { totalQty, totalValue } = computeReceiptTotals(r);
        acc.qty += totalQty;
        acc.value += totalValue;
        return acc;
      },
      { qty: 0, value: 0 }
    );
  }, [stockReceipts]);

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

  const handleSearch = (e) => {
    const searchValue = e.target.value.trim();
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
      width: Math.max(84, 34 + actionBtnCount * 40),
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
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h2 className="page-title" style={{ marginBottom: 4 }}>
              Quản lý Phiếu nhập kho
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#71717a" }}>
              Theo dõi chứng từ nhập hàng, đơn giá nhập và tổng giá trị theo nhà cung cấp & thương hiệu
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <TrashShortcutButton module="STOCK_RECEIPTS" />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => setRefreshTick((t) => t + 1)}
            >
              Làm mới
            </Button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
          <Col xs={24} sm={8}>
            <div
              style={{
                padding: "14px 18px",
                background: "#ffffff",
                border: "1px solid #e6e4df",
                borderRadius: 8,
              }}
            >
              <div style={{ fontSize: 12, color: "#71717a" }}>Tổng số phiếu nhập</div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  fontFamily: "var(--ss-font-mono, monospace)",
                  marginTop: 4,
                }}
              >
                {totalItems.toLocaleString("vi-VN")} phiếu
              </div>
            </div>
          </Col>
          <Col xs={24} sm={8}>
            <div
              style={{
                padding: "14px 18px",
                background: "#ffffff",
                border: "1px solid #e6e4df",
                borderRadius: 8,
              }}
            >
              <div style={{ fontSize: 12, color: "#71717a" }}>
                Tổng số lượng nhập (trang hiện tại)
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  fontFamily: "var(--ss-font-mono, monospace)",
                  marginTop: 4,
                }}
              >
                {pageSummary.qty.toLocaleString("vi-VN")} sản phẩm
              </div>
            </div>
          </Col>
          <Col xs={24} sm={8}>
            <div
              style={{
                padding: "14px 18px",
                background: "#ffffff",
                border: "1px solid #e6e4df",
                borderRadius: 8,
              }}
            >
              <div style={{ fontSize: 12, color: "#71717a" }}>
                Tổng giá trị nhập (trang hiện tại)
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: "#b83b23",
                  fontFamily: "var(--ss-font-mono, monospace)",
                  marginTop: 4,
                }}
              >
                {formatVND(pageSummary.value)}
              </div>
            </div>
          </Col>
        </Row>

        <Row gutter={[16, 16]} className="header-actions">
          <Col xs={24} sm={14} md={16} lg={18}>
            <Form.Item style={{ marginBottom: 0 }}>
              <Input
                placeholder="Tìm theo mã phiếu, nhà cung cấp, thương hiệu, tên sản phẩm, ngày (dd/MM/yyyy)..."
                allowClear
                prefix={<SearchOutlined />}
                onChange={handleSearch}
                className="search-input"
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={10} md={8} lg={6} className="add-button-container">
            <Button
              type="primary"
              icon={<Plus size={16} strokeWidth={2.2} />}
              onClick={handleAddNew}
              className="add-btn"
            >
              Nhập Phiếu Mới
            </Button>
          </Col>
        </Row>

        <Modal
          title={editMode ? `Cập nhật Phiếu nhập kho #${editMode.id}` : "Tạo Phiếu nhập kho mới"}
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            setEditMode(null);
          }}
          onOk={handleModalOk}
          confirmLoading={submitting}
          okText={editMode ? "Lưu cập nhật" : "Tạo phiếu nhập"}
          cancelText="Hủy"
          width={960}
          centered
        >
          <StockReceiptForm
            form={form}
            suppliers={suppliers}
            brands={brands}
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

        <div className="table-container">
          <Table
            columns={columns}
            pagination={false}
            loading={loading}
            scroll={{ x: 1220 }}
            dataSource={stockReceipts.map((receipt) => {
              const { totalQty, totalValue } = computeReceiptTotals(receipt);
              return {
                ...receipt,
                key: receipt.id,
                computedTotalQty: totalQty,
                computedTotalValue: totalValue,
              };
            })}
          />
        </div>

        <div className="pagination-container">
          <PaginationComponent
            totalPages={totalPages}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
          />
          <Select
            value={pageSize}
            style={{ width: 120 }}
            onChange={handlePageSizeChange}
          >
            <Select.Option value={5}>5 hàng</Select.Option>
            <Select.Option value={10}>10 hàng</Select.Option>
            <Select.Option value={20}>20 hàng</Select.Option>
            <Select.Option value={50}>50 hàng</Select.Option>
          </Select>
        </div>
      </div>
    </div>
  );
};

export default Stock_Receipts;
