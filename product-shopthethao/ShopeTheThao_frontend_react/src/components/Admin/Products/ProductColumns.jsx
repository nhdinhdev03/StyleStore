import React, { useState } from "react";
import { Tooltip, Space, Image } from "components/ui/shadcn";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "components/ui";
import ActionColumn from "components/Admin/tableColumns/ActionColumn";
import { getUploadImageUrl } from "config/env";
import { formatVND } from "context/ShopContext";

const COLLAPSED_VARIANT_LIMIT = 3;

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

const VariantSummaryCell = ({ sizes, record }) => {
  const [expanded, setExpanded] = useState(false);

  if (!Array.isArray(sizes) || sizes.length === 0) {
    return (
      <span className="text-xs font-mono text-ink-muted whitespace-nowrap">
        Mặc định · {resolveTotalStock(record)} SP · {formatVND(record.price || 0)}
      </span>
    );
  }

  const colorMap = new Map();
  sizes.forEach((s) => {
    if (s.color?.id !== undefined && s.color?.id !== null) {
      const k = String(s.color.id);
      if (!colorMap.has(k)) {
        colorMap.set(k, {
          name: s.color.name || "",
          hex: s.color.hexCode || "#111827",
        });
      }
    }
  });
  const distinctColors = Array.from(colorMap.values());
  const visibleSizes = expanded ? sizes : sizes.slice(0, COLLAPSED_VARIANT_LIMIT);
  const hiddenCount = Math.max(0, sizes.length - COLLAPSED_VARIANT_LIMIT);

  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      {/* Compact overview line */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
        <span className="font-mono font-bold text-[#09090b] bg-[#f4f4f5] px-1.5 py-0.5 rounded">
          {sizes.length} biến thể
        </span>
        {distinctColors.length > 0 && (
          <span className="inline-flex items-center gap-1 bg-[#fafafa] border border-[#e4e4e7] px-1.5 py-0.5 rounded">
            <span className="inline-flex items-center -space-x-1">
              {distinctColors.slice(0, 5).map((col, idx) => (
                <span
                  key={`${col.name}-${idx}`}
                  title={col.name}
                  className="w-2.5 h-2.5 rounded-full border border-white ring-1 ring-black/15 shrink-0"
                  style={{ backgroundColor: col.hex }}
                />
              ))}
            </span>
            <span className="font-medium text-ink-secondary">
              {distinctColors.length} màu
            </span>
          </span>
        )}
      </div>

      {/* Preview rows (collapsed = 3 rows max; expanded = scrollable compact list) */}
      <div
        className={`flex flex-col gap-1 ${
          expanded && sizes.length > 6 ? "max-h-[240px] overflow-y-auto pr-1 ss-scrollbar" : ""
        }`}
      >
        {visibleSizes.map((size, index) => (
          <div
            key={size.id || index}
            className="flex items-center justify-between gap-2 text-[11.5px] font-mono tabular-nums leading-snug py-1 px-2 rounded-md bg-[#fafafa] border border-[#E8EDF4]"
          >
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {size.color?.hexCode && (
                <span
                  className="w-2 h-2 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: size.color.hexCode }}
                  title={size.color.name || ""}
                />
              )}
              <strong className="text-ink truncate">
                {size.size?.name || "Size"}
                {size.color?.name ? ` · ${size.color.name}` : ""}
              </strong>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
              <span
                className={
                  Number(size.quantity ?? 0) <= 0
                    ? "text-[#DC2626] font-semibold"
                    : "text-ink-muted"
                }
              >
                {size.quantity} SP
              </span>
              <span className="text-[#e4e4e7]">|</span>
              <span className="font-semibold text-ink">
                {formatVND(size.price ?? record.price ?? 0)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Inline Expand / Collapse Toggle */}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
          className="w-fit inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] transition-colors cursor-pointer"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Thu gọn</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Xem thêm {hiddenCount} biến thể</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};

const ProductColumns = (handleEditData, handleDelete, options = {}) => {
  const actionCol = ActionColumn(handleEditData, handleDelete, options);
  return [
  {
    title: "ID",
    dataIndex: "id",
    key: "id",
    width: 64,
  },
  {
    title: "Tên sản phẩm",
    dataIndex: "name",
    key: "name",
    width: 210,
    render: (text) => (
      <Tooltip title={text || "Không có tên"} placement="top">
        <span className="ellipsis-text font-semibold">
          {text?.length > 42
            ? `${text.substring(0, 39)}...`
            : text || "Không có tên sản phẩm"}
        </span>
      </Tooltip>
    ),
  },
  {
    title: "Tổng tồn kho",
    key: "quantity",
    width: 108,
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
    width: 112,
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
    width: 196,
    render: (_, record) => {
      const imgs = Array.isArray(record?.images) ? record.images : [];
      const extraCount = Math.max(0, imgs.length - 3);
      return (
        <Space size={6} wrap={false}>
          {imgs.length > 0 ? (
            <>
              {imgs.slice(0, 3).map((image, index) => (
                <Image
                  key={index}
                  width={46}
                  height={46}
                  style={{ objectFit: "cover", borderRadius: 6 }}
                  src={getUploadImageUrl(image.imageUrl)}
                  alt={record.name || "Ảnh sản phẩm"}
                />
              ))}
              {extraCount > 0 && (
                <Tooltip title={`Tổng ${imgs.length} hình ảnh`}>
                  <span className="w-[34px] h-[46px] rounded-md bg-[#f4f4f5] border border-[#e4e4e7] text-[11px] font-mono font-bold text-[#52525b] inline-flex items-center justify-center shrink-0">
                    +{extraCount}
                  </span>
                </Tooltip>
              )}
            </>
          ) : (
            <span className="text-xs text-ink-muted">Chưa có ảnh</span>
          )}
        </Space>
      );
    },
  },
  {
    title: "Giá hiển thị",
    key: "price",
    width: 185,
    align: "right",
    render: (_, record) => (
      <span className="font-mono font-bold text-[13px] ss-price whitespace-nowrap block">
        {resolvePriceDisplay(record)}
      </span>
    ),
  },
  {
    title: "Biến thể (Size · Màu · Tồn · Giá)",
    dataIndex: "sizes",
    key: "sizes",
    width: 315,
    render: (sizes, record) => <VariantSummaryCell sizes={sizes} record={record} />,
  },
  ...(actionCol ? [{ ...actionCol, fixed: "right" }] : []),
];
};

export default ProductColumns;
