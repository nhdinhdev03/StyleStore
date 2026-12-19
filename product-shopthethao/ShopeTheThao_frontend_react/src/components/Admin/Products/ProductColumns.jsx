import React from "react";
import { Tooltip, Space, Image } from "antd";
import { Badge } from "components/ui";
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

const ProductColumns = (handleEditData, handleDelete, options = {}) => {
  const actionCol = ActionColumn(handleEditData, handleDelete, options);
  return [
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
    width: 190,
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
    width: 115,
    align: "right",
    render: (_, record) => (
      <span className="font-mono font-bold tabular-nums">
        {resolveTotalStock(record)}
      </span>
    ),
  },
  {
    title: "Danh mục · Thương hiệu",
    dataIndex: ["categorie", "name"],
    key: "categorie",
    width: 165,
    render: (text, record) => (
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Tooltip title={text || "Chưa phân loại"} placement="top">
          <span className="ellipsis-text font-medium">
            {text?.length > 25
              ? `${text.substring(0, 22)}...`
              : text || "Chưa phân loại"}
          </span>
        </Tooltip>
        {record?.brand?.name && (
          <span className="text-xs text-ink-muted font-semibold">
            {record.brand.name}
          </span>
        )}
      </div>
    ),
  },
  {
    title: "Trạng thái",
    key: "status",
    width: 115,
    render: (_, record) => {
      const stock = resolveTotalStock(record);
      const active = stock > 0 && record.status !== false;
      return (
        <Badge tone={active ? "success" : "danger"} dot size="xs">
          {active ? "Còn hàng" : "Hết hàng"}
        </Badge>
      );
    },
  },
  {
    title: "Ảnh sản phẩm",
    dataIndex: "images",
    key: "images",
    width: 160,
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
    width: 135,
    align: "right",
    render: (_, record) => (
      <span className="font-mono font-bold ss-price">
        {resolvePriceDisplay(record)}
      </span>
    ),
  },
  {
    title: "Biến thể (Size · Màu · Tồn · Giá)",
    dataIndex: "sizes",
    key: "sizes",
    width: 240,
    render: (sizes, record) =>
      Array.isArray(sizes) && sizes.length > 0 ? (
        <Space direction="vertical" size={4}>
          {sizes.map((size, index) => (
            <div key={size.id || index} className="text-xs font-mono tabular-nums">
              <strong>{size.size?.name || "Size"}</strong>
              {size.color?.name ? ` (${size.color.name})` : ""} · {size.quantity} SP ·{" "}
              <span className="font-semibold">
                {formatVND(size.price ?? record.price ?? 0)}
              </span>
              {size.compareAtPrice > (size.price ?? 0) && (
                <span className="line-through text-ink-muted ml-1.5">
                  {formatVND(size.compareAtPrice)}
                </span>
              )}
            </div>
          ))}
        </Space>
      ) : (
        <span className="text-xs font-mono text-ink-muted">
          Mặc định · {resolveTotalStock(record)} SP · {formatVND(record.price || 0)}
        </span>
      ),
  },
  ...(actionCol ? [{ ...actionCol, fixed: "right" }] : []),
];
};

export default ProductColumns;
