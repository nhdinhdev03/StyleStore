import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Table, Tag, Select, message, Input, Row, Col, Space, Tooltip } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { Eye, Printer } from "lucide-react";
import dayjs from "dayjs";
import { getUploadImageUrl } from "config/env";
import detailedInvoicesAPI from "api/Admin/DetailedInvoices/detailedInvoicesAPI";
import invoicesApi from "api/Admin/Invoices/InvoicesApi";
import "./detailedInvoices.scss";
import PaginationComponent from "components/User/PaginationComponent";
import PrintInvoiceModal from "components/Admin/Invoices/PrintInvoiceModal";
import { matchesVietnamese } from "utils/vietnameseSearch";

const ORDER_STATUS_TAG = {
  PENDING: { label: "Chờ xác nhận", color: "gold" },
  SHIPPING: { label: "Đang giao", color: "blue" },
  DELIVERED: { label: "Đã giao", color: "green" },
  CANCELLED: { label: "Đã hủy", color: "red" },
};

const Detailed_Invoices = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [detailedInvoices, setDetailedInvoices] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState(() => searchParams.get("orderId") || "");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  // Full invoice view / print modal state
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalLoading, setInvoiceModalLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [autoPrint, setAutoPrint] = useState(false);

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId");
    if (orderIdParam) {
      setSearchText(orderIdParam);
    }
  }, [searchParams]);

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      try {
        const res = await detailedInvoicesAPI.getByPage(currentPage, pageSize);
        if (isMounted) {
          setDetailedInvoices(Array.isArray(res?.data) ? res.data : []);
          setTotalItems(Number(res?.totalItems) || 0);
        }
      } catch (error) {
        message.error("Không thể lấy danh sách hóa đơn chi tiết. Vui lòng thử lại!");
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize]);

  const openInvoicePreview = useCallback(async (record, triggerPrint = false) => {
    const targetInvoiceId = record?.invoiceId || record?.invoice?.id;
    if (!targetInvoiceId) {
      message.warning("Không tìm thấy mã hóa đơn tương ứng cho dòng sản phẩm này.");
      return;
    }
    setInvoiceModalOpen(true);
    setInvoiceModalLoading(true);
    setSelectedInvoice(null);
    setAutoPrint(triggerPrint);

    try {
      const res = await invoicesApi.getById(targetInvoiceId);
      const data = res?.data || res;
      setSelectedInvoice(data);
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể tải chi tiết hóa đơn để xem/in."
      );
      setInvoiceModalOpen(false);
      setAutoPrint(false);
    } finally {
      setInvoiceModalLoading(false);
    }
  }, []);

  const handleCloseModal = () => {
    setInvoiceModalOpen(false);
    setAutoPrint(false);
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handleSearch = (value) => {
    setSearchText(value);
  };

  const getFilteredInvoiceDetails = () => {
    return detailedInvoices.filter((detail) => {
      if (paymentFilter !== "ALL") {
        const pm = (detail.paymentMethod || detail.invoice?.paymentMethod || "COD").toUpperCase();
        if (paymentFilter === "COD" && pm !== "COD" && pm !== "TIỀN MẶT") return false;
        if (paymentFilter === "ONLINE" && (pm === "COD" || pm === "TIỀN MẶT")) return false;
      }

      if (!searchText) return true;

      return matchesVietnamese(
        searchText,
        detail.productName,
        detail.product?.name,
        detail.productSku,
        detail.sku,
        detail.sizeName,
        detail.colorName,
        detail.size?.name,
        detail.product?.categorie?.name,
        detail.customerName,
        detail.customerPhone,
        detail.id,
        detail.invoiceId,
        detail.invoice?.id,
        `INV-${String(detail.invoiceId || "").padStart(5, "0")}`,
        detail.quantity,
        detail.unitPrice
      );
    });
  };

  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "invoiceId",
      key: "invoiceId",
      width: 118,
      render: (invoiceId, record) => {
        const idVal = invoiceId || record.invoice?.id;
        const statusMeta = ORDER_STATUS_TAG[record.orderStatus];
        return (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => openInvoicePreview(record, false)}
              className="text-left font-mono text-xs font-bold text-ink hover:text-accent bg-transparent border-0 p-0 cursor-pointer underline-offset-2 hover:underline"
              title="Bấm để xem & in hóa đơn chi tiết"
            >
              {idVal ? `#INV-${String(idVal).padStart(5, "0")}` : `#${record.id}`}
            </button>
            {statusMeta && (
              <Tag color={statusMeta.color} style={{ margin: 0, width: "fit-content", fontSize: 11 }}>
                {statusMeta.label}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: "Khách hàng",
      key: "customer",
      width: 185,
      render: (_, record) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-ink truncate">
            {record.customerName || "Khách hàng"}
          </div>
          {record.customerPhone && (
            <div className="text-[11px] font-mono text-ink-muted mt-0.5">
              {record.customerPhone}
            </div>
          )}
          {record.orderDate && (
            <div className="text-[11px] text-ink-muted mt-0.5">
              {dayjs(record.orderDate).format("DD/MM/YYYY HH:mm")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Sản phẩm",
      dataIndex: "product",
      key: "product",
      width: 280,
      render: (product, record) => (
        <div className="product-info-cell">
          <div className="product-image">
            {product?.images && product.images.length > 0 ? (
              <img
                src={getUploadImageUrl(product.images[0].imageUrl)}
                alt={record.productName || product?.name}
                width={48}
                height={48}
                loading="lazy"
              />
            ) : (
              <div className="image-placeholder">N/A</div>
            )}
          </div>
          <div className="product-details">
            <div className="product-name">
              {record.productName || product?.name || "—"}
            </div>
            <div className="product-category">
              {record.productSku || record.sku
                ? `${record.productSku || record.sku} · `
                : ""}
              {product?.categorie?.name || ""}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Biến thể",
      dataIndex: "size",
      key: "size",
      width: 135,
      render: (size, record) => {
        const sName = record.sizeName || size?.name || "—";
        const cName = record.colorName;
        return (
          <Tag color="blue" style={{ margin: 0 }}>
            {cName ? `${sName} · ${cName}` : sName}
          </Tag>
        );
      },
    },
    {
      title: "SL",
      dataIndex: "quantity",
      key: "quantity",
      width: 72,
      align: "center",
      render: (quantity) => (
        <Tag color="green" style={{ margin: 0, fontFamily: "monospace" }}>
          {quantity}
        </Tag>
      ),
    },
    {
      title: "Đơn giá",
      dataIndex: "unitPrice",
      key: "unitPrice",
      width: 130,
      align: "right",
      render: (price) => (
        <span className="price-tag font-mono font-semibold tabular-nums">
          {`${new Intl.NumberFormat("vi-VN").format(Math.round(Number(price || 0)))}₫`}
        </span>
      ),
    },
    {
      title: "Thành tiền",
      key: "lineTotal",
      width: 135,
      align: "right",
      render: (_, record) => (
        <span className="price-tag font-mono font-bold tabular-nums">
          {`${new Intl.NumberFormat("vi-VN").format(
            Math.round(Number(record.unitPrice || 0) * Number(record.quantity || 0))
          )}₫`}
        </span>
      ),
    },
    {
      title: "Thanh toán",
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      width: 120,
      align: "center",
      render: (method, record) => {
        const displayMethod = method || record.invoice?.paymentMethod || "COD";
        return (
          <Tag
            color={
              displayMethod === "Tiền mặt" || displayMethod === "COD"
                ? "orange"
                : "purple"
            }
            style={{ margin: 0 }}
          >
            {displayMethod}
          </Tag>
        );
      },
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 112,
      align: "center",
      fixed: "right",
      render: (_, record) => (
        <Space size={8}>
          <Tooltip title="Xem hóa đơn chi tiết">
            <button
              type="button"
              className="ss-action-btn ss-action-btn--view"
              onClick={() => openInvoicePreview(record, false)}
              aria-label={`Xem hóa đơn #${record.invoiceId || record.id}`}
            >
              <Eye size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip title="In hóa đơn cho khách hàng (A4)">
            <button
              type="button"
              className="ss-action-btn ss-action-btn--primary"
              onClick={() => openInvoicePreview(record, true)}
              aria-label={`In hóa đơn #${record.invoiceId || record.id}`}
            >
              <Printer size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="page-title" style={{ marginBottom: 4 }}>
              Quản Lý Hóa Đơn Chi Tiết
            </h2>
            <p className="text-xs text-ink-muted m-0">
              Tra cứu dòng sản phẩm theo đơn hàng, xem toàn bộ hóa đơn chi tiết và in khổ A4 cho khách hàng.
            </p>
          </div>
          <Tag color="geekblue" style={{ margin: 0, padding: "4px 10px", fontSize: 12 }}>
            Tổng cộng: <strong className="font-mono">{totalItems}</strong> dòng hóa đơn
          </Tag>
        </div>

        <Row gutter={[12, 12]} className="header-actions">
          <Col xs={24} md={18}>
            <Input
              placeholder="Tìm theo mã đơn (#INV...), tên khách hàng, SĐT, sản phẩm, SKU, size..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => handleSearch(e.target.value)}
              className="search-input"
              allowClear
            />
          </Col>
          <Col xs={24} md={6}>
            <Select
              value={paymentFilter}
              onChange={setPaymentFilter}
              style={{ width: "100%" }}
              size="large"
            >
              <Select.Option value="ALL">Tất cả thanh toán</Select.Option>
              <Select.Option value="COD">Thanh toán COD / Tiền mặt</Select.Option>
              <Select.Option value="ONLINE">Chuyển khoản / Trực tuyến</Select.Option>
            </Select>
          </Col>
        </Row>

        <Table
          columns={columns}
          dataSource={getFilteredInvoiceDetails()}
          rowKey="id"
          loading={loading}
          pagination={false}
          scroll={{ x: 1200 }}
          className="detailed-invoices-table"
        />

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            marginTop: 20,
            gap: 10,
            flexWrap: "wrap",
          }}
        >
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

      <PrintInvoiceModal
        visible={invoiceModalOpen}
        loading={invoiceModalLoading}
        invoice={selectedInvoice}
        autoPrint={autoPrint}
        onAutoPrintDone={() => setAutoPrint(false)}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default Detailed_Invoices;
