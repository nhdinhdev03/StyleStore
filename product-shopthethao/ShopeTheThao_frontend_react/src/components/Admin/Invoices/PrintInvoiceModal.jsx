import React, { useEffect, useRef } from "react";
import { Modal, Button, Typography, Row, Col, Table, Divider, Tag, Spin } from "antd";
import { Printer, Receipt, MapPin, Phone, User, CreditCard, Calendar } from "lucide-react";
import dayjs from "dayjs";
import { formatVND } from "context/ShopContext";

const { Title, Text } = Typography;

const STATUS_META = {
  PENDING: { label: "Chờ xác nhận", color: "gold" },
  SHIPPING: { label: "Đang giao hàng", color: "blue" },
  DELIVERED: { label: "Đã giao hàng", color: "green" },
  CANCELLED: { label: "Đã hủy", color: "red" },
};

const PAYMENT_STATUS_META = {
  PAID: { label: "Đã thanh toán", color: "green" },
  PENDING: { label: "Chưa thanh toán", color: "orange" },
  FAILED: { label: "Thanh toán thất bại", color: "red" },
  REFUNDED: { label: "Đã hoàn tiền", color: "purple" },
};

const PrintInvoiceModal = ({
  visible,
  loading = false,
  onClose,
  invoice,
  autoPrint = false,
  onAutoPrintDone,
}) => {
  const autoPrintFiredRef = useRef(false);

  const items = Array.isArray(invoice?.detailedInvoices)
    ? invoice.detailedInvoices
    : [];

  const totalQuantity = items.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0),
    0
  );

  const computedSubtotal = items.reduce((sum, item) => {
    const line =
      Number(item?.lineTotal) > 0
        ? Number(item.lineTotal)
        : (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0);
    return sum + line;
  }, 0);

  const subtotal =
    Number(invoice?.subtotal) > 0 ? Number(invoice.subtotal) : computedSubtotal;
  const discountAmount = Math.max(0, Number(invoice?.discountAmount) || 0);
  const shippingFee = Math.max(0, Number(invoice?.shippingFee) || 0);
  const totalAmount =
    Number(invoice?.totalAmount) > 0
      ? Number(invoice.totalAmount)
      : Math.max(0, subtotal - discountAmount + shippingFee);

  const handlePrintAction = () => {
    if (typeof window === "undefined") return;
    document.body.classList.add("ss-printing");
    const cleanup = () => {
      document.body.classList.remove("ss-printing");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  useEffect(() => {
    if (!visible) {
      autoPrintFiredRef.current = false;
      return;
    }
    if (autoPrint && !loading && invoice && !autoPrintFiredRef.current) {
      autoPrintFiredRef.current = true;
      const timer = setTimeout(() => {
        handlePrintAction();
        onAutoPrintDone?.();
      }, 260);
      return () => clearTimeout(timer);
    }
  }, [visible, autoPrint, loading, invoice, onAutoPrintDone]);

  const statusInfo = STATUS_META[invoice?.status] || {
    label: invoice?.status || "Đang xử lý",
    color: "default",
  };
  const paymentStatusInfo = PAYMENT_STATUS_META[invoice?.paymentStatus] || {
    label: invoice?.paymentStatus || "Chưa thanh toán",
    color: "default",
  };

  const customerName =
    invoice?.recipientName || invoice?.fullnames || invoice?.Fullnames || invoice?.userId || "Khách hàng";

  const columns = [
    {
      title: "STT",
      key: "index",
      width: "6%",
      align: "center",
      render: (_, __, index) => (
        <span className="font-mono text-xs">{index + 1}</span>
      ),
    },
    {
      title: "Mã SKU",
      key: "sku",
      width: "16%",
      render: (_, item) => (
        <span
          className="font-mono text-xs"
          style={{ whiteSpace: "nowrap", color: "#556070" }}
        >
          {item.sku ||
            (item.productId
              ? `SP-${String(item.productId).padStart(4, "0")}`
              : "—")}
        </span>
      ),
    },
    {
      title: "Sản phẩm · Biến thể",
      dataIndex: "productName",
      key: "productName",
      width: "38%",
      render: (name, item) => {
        const sizeLabel =
          item.selectedSize ||
          (Array.isArray(item.productSizes) && item.productSizes[0]?.name) ||
          "";
        return (
          <div
            style={{
              wordBreak: "normal",
              overflowWrap: "break-word",
              whiteSpace: "normal",
              lineHeight: 1.45,
            }}
          >
            <div style={{ fontWeight: 600, color: "#0b1324" }}>
              {name || "—"}
            </div>
            {(sizeLabel || item.colorName) && (
              <div style={{ fontSize: 12, color: "#556070", marginTop: 2 }}>
                {[sizeLabel ? `Size ${sizeLabel}` : null, item.colorName]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "SL",
      dataIndex: "quantity",
      key: "quantity",
      width: "9%",
      align: "right",
      render: (qty) => (
        <span
          className="font-mono font-semibold tabular-nums"
          style={{ whiteSpace: "nowrap" }}
        >
          {Number(qty || 0).toLocaleString("vi-VN")}
        </span>
      ),
    },
    {
      title: "Đơn giá",
      dataIndex: "unitPrice",
      key: "unitPrice",
      width: "15%",
      align: "right",
      render: (price) => (
        <span className="font-mono tabular-nums" style={{ whiteSpace: "nowrap" }}>
          {formatVND(price)}
        </span>
      ),
    },
    {
      title: "Thành tiền",
      key: "lineTotal",
      width: "16%",
      align: "right",
      render: (_, item) => {
        const line =
          Number(item?.lineTotal) > 0
            ? Number(item.lineTotal)
            : (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0);
        return (
          <span
            className="font-mono font-bold tabular-nums"
            style={{ whiteSpace: "nowrap", color: "#0b1324" }}
          >
            {formatVND(line)}
          </span>
        );
      },
    },
  ];

  return (
    <Modal
      title={null}
      open={visible}
      onCancel={onClose}
      wrapClassName="ss-print-receipt-modal"
      width={940}
      style={{ top: 24 }}
      footer={
        <div className="no-print flex justify-between items-center gap-3 pt-1 flex-wrap">
          <span className="text-xs text-ink-muted">
            Khổ in chuẩn A4 · Tự động ẩn nút điều khiển khi in
          </span>
          <div className="flex items-center gap-2.5">
            <Button key="close" onClick={onClose} className="h-10 px-5 font-semibold">
              Đóng
            </Button>
            <Button
              key="print"
              type="primary"
              disabled={loading || !invoice}
              onClick={handlePrintAction}
              className="h-10 px-5 font-semibold inline-flex items-center gap-2"
              style={{ background: "#0b1324", borderColor: "#0b1324" }}
            >
              <Printer size={16} strokeWidth={2} aria-hidden="true" />
              <span>In hóa đơn (A4)</span>
            </Button>
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3">
          <Spin size="large" />
          <Text type="secondary">Đang tải chi tiết hóa đơn...</Text>
        </div>
      ) : !invoice ? (
        <div className="py-12 text-center">
          <Text type="secondary">Không có dữ liệu hóa đơn để hiển thị.</Text>
        </div>
      ) : (
        <div className="ss-print-receipt-area" style={{ padding: "8px 4px" }}>
          {/* Flagship Invoice Brand Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 16,
              paddingBottom: 18,
              borderBottom: "2px solid #0b1324",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 6,
                  background: "#0b1324",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: 16,
                  letterSpacing: "-0.04em",
                  flexShrink: 0,
                }}
              >
                SS
              </div>
              <div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    letterSpacing: "-0.03em",
                    color: "#0b1324",
                    lineHeight: 1.1,
                  }}
                >
                  STYLE<span style={{ color: "#c81e2b" }}>STORE</span>
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "#556070",
                    marginTop: 3,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  Athletic Studio · Hệ thống Thời trang & Phụ kiện Thể thao
                </div>
                <div style={{ fontSize: 12, color: "#556070", marginTop: 2 }}>
                  Hotline: 1900 6868 · Website: stylestore.vn
                </div>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#c81e2b",
                }}
              >
                <Receipt size={14} aria-hidden="true" />
                <span>Hóa đơn bán hàng</span>
              </div>
              <Title
                level={3}
                style={{
                  margin: "4px 0 4px",
                  color: "#0b1324",
                  fontFamily: "monospace",
                }}
              >
                #INV-{String(invoice.id || 0).padStart(5, "0")}
              </Title>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, flexWrap: "wrap" }}>
                <Tag color={statusInfo.color} style={{ margin: 0 }}>
                  {statusInfo.label}
                </Tag>
                <Tag color={paymentStatusInfo.color} style={{ margin: 0 }}>
                  {paymentStatusInfo.label}
                </Tag>
              </div>
            </div>
          </div>

          {/* Customer & Order Metadata Box */}
          <div
            style={{
              background: "#f8f9fb",
              border: "1px solid #e2e7ef",
              borderRadius: 8,
              padding: "16px 20px",
              marginTop: 18,
              marginBottom: 18,
            }}
          >
            <Row gutter={[20, 12]}>
              <Col xs={24} md={12}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <User size={14} style={{ color: "#556070", flexShrink: 0 }} aria-hidden="true" />
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Khách hàng:
                    </Text>
                    <Text strong style={{ color: "#0b1324" }}>
                      {customerName}
                    </Text>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Phone size={14} style={{ color: "#556070", flexShrink: 0 }} aria-hidden="true" />
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Điện thoại:
                    </Text>
                    <Text className="font-mono" style={{ color: "#0b1324" }}>
                      {invoice.recipientPhone || "Chưa cập nhật"}
                    </Text>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <MapPin
                      size={14}
                      style={{ color: "#556070", flexShrink: 0, marginTop: 3 }}
                      aria-hidden="true"
                    />
                    <Text type="secondary" style={{ fontSize: 13, flexShrink: 0 }}>
                      Địa chỉ:
                    </Text>
                    <Text style={{ color: "#0b1324", lineHeight: 1.45 }}>
                      {invoice.address || "Nhận tại cửa hàng"}
                    </Text>
                  </div>
                </div>
              </Col>

              <Col xs={24} md={12}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Calendar size={14} style={{ color: "#556070", flexShrink: 0 }} aria-hidden="true" />
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Ngày lập đơn:
                    </Text>
                    <Text className="font-mono" style={{ color: "#0b1324" }}>
                      {invoice.orderDate
                        ? dayjs(invoice.orderDate).format("DD/MM/YYYY HH:mm")
                        : "—"}
                    </Text>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <CreditCard size={14} style={{ color: "#556070", flexShrink: 0 }} aria-hidden="true" />
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      Thanh toán:
                    </Text>
                    <Tag color={invoice.paymentMethod === "COD" ? "orange" : "purple"} style={{ margin: 0 }}>
                      {invoice.paymentMethod || "COD"}
                    </Tag>
                  </div>
                  {invoice.voucherCode && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        Mã ưu đãi:
                      </Text>
                      <Tag color="volcano" style={{ margin: 0, fontFamily: "monospace" }}>
                        {invoice.voucherCode}
                      </Tag>
                    </div>
                  )}
                  {invoice.note && (
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                      <Text type="secondary" style={{ fontSize: 13, flexShrink: 0 }}>
                        Ghi chú:
                      </Text>
                      <Text style={{ color: "#3d4654", lineHeight: 1.4 }}>
                        {invoice.note}
                      </Text>
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </div>

          {/* Balanced A4 Line Items Table */}
          <Table
            columns={columns}
            dataSource={items}
            pagination={false}
            size="middle"
            bordered
            tableLayout="fixed"
            scroll={{ x: 640 }}
            rowKey={(record, idx) => `${record.id || record.variantId || idx}`}
          />

          {/* Financial Summary Box */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 18,
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 340,
                background: "#f8f9fb",
                border: "1px solid #e2e7ef",
                borderRadius: 8,
                padding: "14px 18px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <Text type="secondary">Tổng số lượng sản phẩm:</Text>
                <Text strong className="font-mono tabular-nums">
                  {totalQuantity.toLocaleString("vi-VN")} sản phẩm
                </Text>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <Text type="secondary">Tạm tính:</Text>
                <Text className="font-mono tabular-nums">{formatVND(subtotal)}</Text>
              </div>
              {discountAmount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <Text type="secondary">
                    Giảm giá{invoice.voucherCode ? ` (${invoice.voucherCode})` : ""}:
                  </Text>
                  <Text className="font-mono tabular-nums" style={{ color: "#047857" }}>
                    -{formatVND(discountAmount)}
                  </Text>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <Text type="secondary">Phí vận chuyển:</Text>
                <Text className="font-mono tabular-nums">
                  {shippingFee > 0 ? formatVND(shippingFee) : "Miễn phí"}
                </Text>
              </div>
              <Divider style={{ margin: "6px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <Text strong style={{ fontSize: 14, color: "#0b1324" }}>
                  Tổng thanh toán:
                </Text>
                <Text
                  strong
                  className="font-mono tabular-nums"
                  style={{ fontSize: 18, color: "#c81e2b" }}
                >
                  {formatVND(totalAmount)}
                </Text>
              </div>
            </div>
          </div>

          <Divider style={{ margin: "22px 0 18px" }} />

          {/* Signature & Thank-You Footer */}
          <Row gutter={24} style={{ textAlign: "center", minHeight: 88 }}>
            <Col span={12}>
              <Text strong style={{ color: "#0b1324" }}>
                Đại diện cửa hàng StyleStore
              </Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
            <Col span={12}>
              <Text strong style={{ color: "#0b1324" }}>
                Khách hàng xác nhận
              </Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
          </Row>

          <div
            style={{
              marginTop: 18,
              paddingTop: 12,
              borderTop: "1px dashed #cbd5e1",
              textAlign: "center",
              fontSize: 12,
              color: "#556070",
            }}
          >
            Cảm ơn quý khách đã mua sắm tại StyleStore! Hỗ trợ đổi size trong 30 ngày kể từ ngày nhận hàng.
          </div>
        </div>
      )}
    </Modal>
  );
};

export default PrintInvoiceModal;
