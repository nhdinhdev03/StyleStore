import React from "react";
import { Tag, Tooltip, Space, Image } from "antd";
import { CheckCircleOutlined, CloseCircleOutlined } from "@ant-design/icons";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { getUploadImageUrl } from "config/env";
import { formatVND } from "context/ShopContext";

const resolveTotalStock = (record) => {
  if (Array.isArray(record?.sizes) && record.sizes.length > 0) {
    return record.sizes.reduce((sum, s) => sum + Math.max(0, Number(s.quantity ?? 0)), 0);
  }
  return Math.max(0, Number(record?.quantity ?? record?.totalQuantity ?? 0));
};

const resolvePriceDisplay = (record) => {
  const sizePrices = Array.isArray(record?.sizes)
    ? record.sizes.map((s) => Number(s.price ?? 0)).filter((p) => p > 0)
    : [];
  if (sizePrices.length > 0) {
    const min = Math.min(...sizePrices);
    const max = Math.max(...sizePrices);
    return min === max ? formatVND(min) : `${formatVND(min)} – ${formatVND(max)}`;
  }
  return formatVND(record?.price || 0);
};

const ProductColumns = (handleEditData, handleDelete) => [
  {
    title: "ID",
    dataIndex: "id",
    key: "id",
    width: 68,
  },
  {
    title: "Tên sản phẩm",
    dataIndex: "name",
    key: "name",
    render: (text) => (
      <Tooltip title={text || "Không có tên"} placement="top">
        <span className="ellipsis-text font-semibold">
          {text?.length > 35
            ? `${text.substring(0, 32)}...`
            : text || "Không có tên sản phẩm"}
        </span>
      </Tooltip>
    ),
  },
  {
    title: "Tổng tồn kho",
    key: "quantity",
    align: "right",
    render: (_, record) => (
      <span className="font-mono font-bold tabular-nums">
        {resolveTotalStock(record)}
      </span>
    ),
  },
  {
    title: "Danh mục",
    dataIndex: ["categorie", "name"],
    key: "categorie",
    render: (text) => (
      <Tooltip title={text || "Chưa phân loại"} placement="top">
        <span className="ellipsis-text">
          {text?.length > 25
            ? `${text.substring(0, 22)}...`
            : text || "Chưa phân loại"}
        </span>
      </Tooltip>
    ),
  },
  {
    title: "Trạng thái",
    key: "status",
    render: (_, record) => {
      const stock = resolveTotalStock(record);
      const active = stock > 0 && record.status !== false;
      return (
        <Tag
          icon={active ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
          color={active ? "green" : "red"}
          style={{ borderRadius: "6px", padding: "2px 10px" }}
        >
          {active ? "Còn hàng" : "Hết hàng"}
        </Tag>
      );
    },
  },
  {
    title: "Ảnh sản phẩm",
    dataIndex: "images",
    key: "images",
    render: (_, record) => (
      <Space size="small">
        {record.images && record.images.length > 0 ? (
          record.images.slice(0, 3).map((image, index) => (
            <Image
              key={index}
              width={52}
              height={52}
              style={{ objectFit: "cover", borderRadius: 4 }}
              src={getUploadImageUrl(image.imageUrl)}
              alt={record.name || "Ảnh sản phẩm"}
            />
          ))
        ) : (
          <span className="text-xs text-ink-muted">Chưa có ảnh</span>
        )}
      </Space>
    ),
  },
  {
    title: "Giá hiển thị",
    key: "price",
    align: "right",
    render: (_, record) => (
      <span className="font-mono font-bold tabular-nums">
        {resolvePriceDisplay(record)}
      </span>
    ),
  },
  {
    title: "Kích cỡ · Tồn kho · Đơn giá",
    dataIndex: "sizes",
    key: "sizes",
    render: (sizes, record) =>
      Array.isArray(sizes) && sizes.length > 0 ? (
        <Space direction="vertical" size={4}>
          {sizes.map((size, index) => (
            <div key={size.id || index} className="text-xs font-mono tabular-nums">
              <strong>{size.size?.name || "Size"}</strong> · {size.quantity} SP ·{" "}
              <span className="font-semibold">
                {formatVND(size.price ?? record.price ?? 0)}
              </span>
            </div>
          ))}
        </Space>
      ) : (
        <span className="text-xs font-mono text-ink-muted">
          Mặc định · {resolveTotalStock(record)} SP · {formatVND(record.price || 0)}
        </span>
      ),
  },
  ActionColumn(handleEditData, handleDelete),
];

export default ProductColumns;
