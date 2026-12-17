import React from "react";
import { Modal, Button, Typography, Row, Col, Table, Divider, Tag } from "antd";
import { Printer } from "lucide-react";
import dayjs from "dayjs";
import { formatVND } from "context/ShopContext";

const { Title, Text } = Typography;

const PrintReceiptModal = ({ visible, onClose, receipt, onPrint, printRef }) => {
  const items = Array.isArray(receipt?.receiptProducts) ? receipt.receiptProducts : [];

  const totalQuantity = items.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0),
    0
  );

  const totalAmount = items.reduce((sum, item) => {
    const lineTotal =
      Number(item?.totalAmount) > 0
        ? Number(item.totalAmount)
        : (Number(item?.quantity) || 0) * (Number(item?.price) || 0);
    return sum + lineTotal;
  }, 0);

  const handlePrintAction = () => {
    if (typeof window === "undefined") return;
    document.body.classList.add("ss-printing");
    const cleanup = () => {
      document.body.classList.remove("ss-printing");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);

    if (typeof onPrint === "function") {
      onPrint();
    } else {
      window.print();
    }
    setTimeout(cleanup, 1500);
  };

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
      width: "17%",
      render: (_, item) => (
        <span
          className="font-mono text-xs"
          style={{ whiteSpace: "nowrap", color: "#52525b" }}
        >
          {item.sku ||
            (item.productId ? `SP-${String(item.productId).padStart(4, "0")}` : "—")}
        </span>
      ),
    },
    {
      title: "Sản phẩm · Biến thể",
      dataIndex: "productName",
      key: "productName",
      width: "37%",
      render: (name, item) => (
        <div
          style={{
            wordBreak: "normal",
            overflowWrap: "break-word",
            whiteSpace: "normal",
            lineHeight: 1.45,
          }}
        >
          <div style={{ fontWeight: 600, color: "#141413" }}>{name || "—"}</div>
          {(item.sizeName || item.colorName) && (
            <div style={{ fontSize: 12, color: "#71717a", marginTop: 2 }}>
              {[item.sizeName ? `Size ${item.sizeName}` : null, item.colorName]
                .filter(Boolean)
                .join(" · ")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Số lượng",
      dataIndex: "quantity",
      key: "quantity",
      width: "10%",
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
      title: "Đơn giá nhập",
      dataIndex: "price",
      key: "price",
      width: "14%",
      align: "right",
      render: (price) => (
        <span className="font-mono tabular-nums" style={{ whiteSpace: "nowrap" }}>
          {formatVND(price)}
        </span>
      ),
    },
    {
      title: "Thành tiền",
      key: "totalAmount",
      width: "16%",
      align: "right",
      render: (_, item) => {
        const line =
          Number(item?.totalAmount) > 0
            ? Number(item.totalAmount)
            : (Number(item?.quantity) || 0) * (Number(item?.price) || 0);
        return (
          <span
            className="font-mono font-bold tabular-nums"
            style={{ whiteSpace: "nowrap", color: "#141413" }}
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
      width={980}
      style={{ top: 24 }}
      footer={
        <div
          className="no-print"
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 10,
            paddingTop: 4,
          }}
        >
          <Button
            key="close"
            onClick={onClose}
            style={{
              height: 40,
              paddingInline: 20,
              backgroundColor: "#ffffff",
              borderColor: "#d6d3cd",
              color: "#141413",
              fontWeight: 600,
            }}
          >
            Đóng
          </Button>
          <Button
            key="print"
            type="primary"
            onClick={handlePrintAction}
            style={{
              height: 40,
              paddingInline: 22,
              backgroundColor: "#141413",
              borderColor: "#141413",
              color: "#ffffff",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Printer size={16} strokeWidth={2} aria-hidden="true" />
            <span>In phiếu nhập</span>
          </Button>
        </div>
      }
    >
      {receipt && (
        <div
          ref={printRef}
          className="ss-print-receipt-area"
          style={{ padding: "12px 16px" }}
        >
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#71717a",
              }}
            >
              STYLESTORE WAREHOUSE · CHỨNG TỪ KHO HÀNG
            </Text>
            <Title
              level={3}
              style={{
                margin: "6px 0 0",
                color: "#141413",
                letterSpacing: "-0.02em",
              }}
            >
              PHIẾU NHẬP KHO #{String(receipt.id).padStart(4, "0")}
            </Title>
          </div>

          {/* General Info Card */}
          <div
            style={{
              marginBottom: 18,
              padding: "16px 20px",
              background: "#fafaf8",
              border: "1px solid #e6e4df",
              borderRadius: 8,
            }}
          >
            <Row gutter={[20, 10]}>
              <Col xs={24} sm={8}>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Mã phiếu nhập:{" "}
                </Text>
                <Text strong className="font-mono" style={{ color: "#141413" }}>
                  PNK-{String(receipt.id).padStart(4, "0")}
                </Text>
              </Col>
              <Col xs={24} sm={8}>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Ngày nhập kho:{" "}
                </Text>
                <Text strong style={{ color: "#141413" }}>
                  {receipt.orderDate
                    ? dayjs(receipt.orderDate).format("DD/MM/YYYY")
                    : "—"}
                </Text>
              </Col>
              <Col xs={24} sm={8}>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Người lập phiếu:{" "}
                </Text>
                <Text strong style={{ color: "#141413" }}>
                  {receipt.createdByName || receipt.createdById || "Hệ thống"}
                </Text>
              </Col>

              <Col xs={24} sm={receipt.brandName ? 16 : 24}>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Nhà cung cấp:{" "}
                </Text>
                <Text
                  strong
                  style={{
                    color: "#141413",
                    wordBreak: "normal",
                    overflowWrap: "break-word",
                  }}
                >
                  {receipt.supplierName || "—"}
                </Text>
              </Col>
              {receipt.brandName && (
                <Col xs={24} sm={8}>
                  <Text type="secondary" style={{ fontSize: 13 }}>
                    Thương hiệu:{" "}
                  </Text>
                  <Tag
                    style={{
                      margin: 0,
                      fontWeight: 600,
                      borderRadius: 4,
                    }}
                  >
                    {receipt.brandName}
                  </Tag>
                </Col>
              )}

              {receipt.note && (
                <Col xs={24}>
                  <Text type="secondary" style={{ fontSize: 13 }}>
                    Ghi chú:{" "}
                  </Text>
                  <Text style={{ color: "#3f3f46" }}>{receipt.note}</Text>
                </Col>
              )}
            </Row>
          </div>

          {/* Detail Table with Balanced A4 Column Proportions */}
          <Table
            columns={columns}
            dataSource={items}
            pagination={false}
            size="middle"
            bordered
            tableLayout="fixed"
            scroll={{ x: 680 }}
            rowKey={(record, idx) =>
              `${record.variantId || record.productId || record.productName || idx}`
            }
            summary={() => (
              <Table.Summary fixed>
                <Table.Summary.Row style={{ background: "#fafaf8" }}>
                  <Table.Summary.Cell index={0} colSpan={3} align="right">
                    <Text strong style={{ color: "#141413" }}>
                      Tổng cộng phiếu nhập:
                    </Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">
                    <Text
                      strong
                      className="font-mono tabular-nums"
                      style={{ whiteSpace: "nowrap", color: "#141413" }}
                    >
                      {totalQuantity.toLocaleString("vi-VN")}
                    </Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={2} />
                  <Table.Summary.Cell index={3} align="right">
                    <Text
                      strong
                      style={{
                        color: "#b83b23",
                        fontSize: 15,
                        fontFamily: "var(--ss-font-mono, monospace)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatVND(totalAmount)}
                    </Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              </Table.Summary>
            )}
          />

          <Divider style={{ margin: "24px 0 20px" }} />

          {/* Signature Block */}
          <Row
            gutter={24}
            style={{ marginTop: 12, textAlign: "center", minHeight: 96 }}
          >
            <Col span={8}>
              <Text strong style={{ color: "#141413" }}>
                Người lập phiếu
              </Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
            <Col span={8}>
              <Text strong style={{ color: "#141413" }}>
                Đại diện giao hàng
              </Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
            <Col span={8}>
              <Text strong style={{ color: "#141413" }}>
                Thủ kho xác nhận
              </Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
          </Row>
        </div>
      )}
    </Modal>
  );
};

export default PrintReceiptModal;
