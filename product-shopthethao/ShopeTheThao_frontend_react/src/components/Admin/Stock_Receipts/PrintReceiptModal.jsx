import React from "react";
import { Modal, Button, Typography, Row, Col, Table, Divider, Card } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPrint } from "@fortawesome/free-solid-svg-icons";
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

  const columns = [
    {
      title: "STT",
      key: "index",
      width: 60,
      align: "center",
      render: (_, __, index) => index + 1,
    },
    {
      title: "Mã SKU",
      key: "sku",
      width: 140,
      render: (_, item) => (
        <span className="font-mono text-xs">
          {item.sku || (item.productId ? `SP-${String(item.productId).padStart(4, "0")}` : "—")}
        </span>
      ),
    },
    {
      title: "Sản phẩm · Biến thể",
      dataIndex: "productName",
      key: "productName",
      render: (name, item) => (
        <div>
          <Text strong>{name || "—"}</Text>
          {(item.sizeName || item.colorName) && (
            <div style={{ fontSize: 12, color: "#71717a" }}>
              {[item.sizeName ? `Size ${item.sizeName}` : null, item.colorName].filter(Boolean).join(" · ")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Số lượng",
      dataIndex: "quantity",
      key: "quantity",
      width: 110,
      align: "right",
      render: (qty) => (
        <span className="font-mono font-semibold tabular-nums">
          {Number(qty || 0).toLocaleString("vi-VN")}
        </span>
      ),
    },
    {
      title: "Đơn giá nhập",
      dataIndex: "price",
      key: "price",
      width: 150,
      align: "right",
      render: (price) => (
        <span className="font-mono tabular-nums">{formatVND(price)}</span>
      ),
    },
    {
      title: "Thành tiền",
      key: "totalAmount",
      width: 165,
      align: "right",
      render: (_, item) => {
        const line =
          Number(item?.totalAmount) > 0
            ? Number(item.totalAmount)
            : (Number(item?.quantity) || 0) * (Number(item?.price) || 0);
        return (
          <span className="font-mono font-bold tabular-nums">{formatVND(line)}</span>
        );
      },
    },
  ];

  return (
    <Modal
      title={null}
      open={visible}
      onCancel={onClose}
      footer={[
        <Button key="print" type="primary" onClick={onPrint}>
          <FontAwesomeIcon icon={faPrint} style={{ marginRight: 6 }} />
          In phiếu nhập
        </Button>,
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
      ]}
      width={920}
    >
      {receipt && (
        <div ref={printRef} style={{ padding: "16px 20px" }}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#71717a",
              }}
            >
              STYLESTORE WAREHOUSE · CHỨNG TỪ KHO HÀNG
            </Text>
            <Title level={3} style={{ margin: "4px 0 0" }}>
              PHIẾU NHẬP KHO #{String(receipt.id).padStart(4, "0")}
            </Title>
          </div>

          <Card size="small" style={{ marginBottom: 18, background: "#fafaf8" }}>
            <Row gutter={[24, 12]}>
              <Col xs={24} sm={12}>
                <Text type="secondary">Mã phiếu nhập: </Text>
                <Text strong className="font-mono">
                  PNK-{String(receipt.id).padStart(4, "0")}
                </Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text type="secondary">Ngày nhập kho: </Text>
                <Text strong>
                  {receipt.orderDate ? dayjs(receipt.orderDate).format("DD/MM/YYYY") : "—"}
                </Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text type="secondary">Nhà cung cấp: </Text>
                <Text strong>{receipt.supplierName || "—"}</Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text type="secondary">Người lập phiếu: </Text>
                <Text strong>{receipt.createdByName || receipt.createdById || "Hệ thống"}</Text>
              </Col>
              {receipt.note && (
                <Col xs={24}>
                  <Text type="secondary">Ghi chú: </Text>
                  <Text>{receipt.note}</Text>
                </Col>
              )}
            </Row>
          </Card>

          <Table
            columns={columns}
            dataSource={items}
            pagination={false}
            size="middle"
            bordered
            rowKey={(record) => `${record.variantId || record.productId || record.productName}`}
            summary={() => (
              <Table.Summary fixed>
                <Table.Summary.Row style={{ background: "#fafaf8" }}>
                  <Table.Summary.Cell index={0} colSpan={3} align="right">
                    <Text strong>Tổng cộng phiếu nhập:</Text>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">
                    <Text strong className="font-mono">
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
                      }}
                    >
                      {formatVND(totalAmount)}
                    </Text>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              </Table.Summary>
            )}
          />

          <Divider />

          <Row gutter={24} style={{ marginTop: 28, textAlign: "center" }}>
            <Col span={8}>
              <Text strong>Người lập phiếu</Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
            <Col span={8}>
              <Text strong>Đại diện giao hàng</Text>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                (Ký, ghi rõ họ tên)
              </Text>
            </Col>
            <Col span={8}>
              <Text strong>Thủ kho xác nhận</Text>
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
