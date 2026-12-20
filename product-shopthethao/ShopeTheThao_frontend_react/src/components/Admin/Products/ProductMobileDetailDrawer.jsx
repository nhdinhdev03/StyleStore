import React, { useState, useEffect } from "react";
import { Button, Drawer, Image, Popconfirm, Tag } from "antd";
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Package,
  Trash2,
  X,
} from "lucide-react";
import { getUploadImageUrl } from "config/env";
import { formatVND } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";

const resolveTotalStock = (record) => {
  if (Array.isArray(record?.sizes) && record.sizes.length > 0) {
    return record.sizes.reduce(
      (sum, s) => sum + Math.max(0, Number(s.quantity ?? 0)),
      0
    );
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
    return min === max
      ? formatVND(min)
      : `${formatVND(min)} – ${formatVND(max)}`;
  }
  return formatVND(record?.price || 0);
};

const ProductMobileDetailDrawer = ({
  product,
  open,
  onClose,
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
}) => {
  const [showAllVariants, setShowAllVariants] = useState(false);

  useEffect(() => {
    setShowAllVariants(false);
  }, [product?.id, open]);

  if (!product) return null;

  const totalStock = resolveTotalStock(product);
  const isAvailable = totalStock > 0 && product.status !== false;
  const images = Array.isArray(product.images) ? product.images : [];
  const variants = Array.isArray(product.sizes) ? product.sizes : [];
  const visibleVariants = showAllVariants ? variants : variants.slice(0, 4);
  const hiddenVariantCount = Math.max(0, variants.length - 4);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="bottom"
      height="86dvh"
      closable={false}
      destroyOnClose
      styles={{
        wrapper: {
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          overflow: "hidden",
        },
        body: {
          padding: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          background: "#FFFFFF",
        },
      }}
    >
      {/* Top Drag Handle & Header */}
      <div className="shrink-0 px-4 pt-2.5 pb-3 border-b border-[#E2E8F0] bg-white">
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mb-3"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="text-[11px] font-mono font-bold text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded">
                #{product.id}
              </span>
              <Tag
                color={isAvailable ? "success" : "error"}
                className="!m-0 !text-[11px] !font-semibold !leading-tight"
              >
                {isAvailable ? "Còn hàng" : "Hết hàng"}
              </Tag>
              {product.productStatus && product.productStatus !== "ACTIVE" && (
                <Tag color="default" className="!m-0 !text-[11px]">
                  {product.productStatus}
                </Tag>
              )}
            </div>
            <h3 className="text-[16px] font-bold text-[#0B1324] leading-snug m-0 break-words">
              {product.name || "Không có tên sản phẩm"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết sản phẩm"
            className="w-9 h-9 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] border-0 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Detail Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 flex flex-col gap-4">
        {/* Image Gallery Strip */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] mb-2 m-0">
            Hình ảnh ({images.length})
          </p>
          {images.length > 0 ? (
            <Image.PreviewGroup>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <div
                    key={img.id ?? idx}
                    className="relative shrink-0 rounded-lg overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC]"
                  >
                    <Image
                      width={96}
                      height={96}
                      src={getUploadImageUrl(img.imageUrl)}
                      alt={product.name || "Ảnh sản phẩm"}
                      style={{ objectFit: "cover", display: "block" }}
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#0B1324]/80 text-white pointer-events-none">
                        Chính
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Image.PreviewGroup>
          ) : (
            <div className="h-20 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center gap-2 text-xs text-[#64748B]">
              <Package className="w-4 h-4" aria-hidden="true" />
              <span>Chưa có hình ảnh</span>
            </div>
          )}
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
              Giá hiển thị
            </span>
            <span className="block text-[13.5px] font-mono font-extrabold text-[#0B1324] mt-0.5 tabular-nums">
              {resolvePriceDisplay(product)}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
              Tổng tồn kho
            </span>
            <span
              className={`block text-[15px] font-mono font-extrabold mt-0.5 tabular-nums ${
                totalStock === 0
                  ? "text-[#DC2626]"
                  : totalStock <= 5
                  ? "text-[#D97706]"
                  : "text-[#059669]"
              }`}
            >
              {totalStock} SP
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
              Danh mục
            </span>
            <span className="block text-[13px] font-bold text-[#0B1324] mt-0.5 break-words">
              {product.categorie?.name || "Chưa phân loại"}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
              Thương hiệu
            </span>
            <span className="block text-[13px] font-bold text-[#0B1324] mt-0.5 break-words">
              {product.brand?.name || "Không có"}
            </span>
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] mb-1.5 m-0">
              Mô tả sản phẩm
            </p>
            <p className="text-[13px] leading-relaxed text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 m-0 whitespace-pre-wrap break-words">
              {product.description}
            </p>
          </div>
        )}

        {/* Variants Breakdown */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B] mb-2 m-0">
            Biến thể ({variants.length})
          </p>
          {variants.length > 0 ? (
            <div className="flex flex-col gap-2">
              {visibleVariants.map((v, idx) => {
                const qty = Math.max(0, Number(v.quantity ?? 0));
                const price = Number(v.price ?? product.price ?? 0);
                const compareAt = Number(v.compareAtPrice ?? 0);
                return (
                  <div
                    key={v.id || idx}
                    className="p-3 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-[#0B1324] m-0">
                        {v.size?.name || "Size mặc định"}
                        {v.color?.name ? (
                          <span className="font-medium text-[#475569]">
                            {" "}
                            · {v.color.name}
                          </span>
                        ) : null}
                      </p>
                      {v.sku && (
                        <p className="text-[11px] font-mono text-[#64748B] m-0 mt-0.5 truncate">
                          SKU: {v.sku}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex items-baseline justify-end gap-1.5">
                        {compareAt > price && (
                          <span className="text-[11px] font-mono text-[#94A3B8] line-through tabular-nums">
                            {formatVND(compareAt)}
                          </span>
                        )}
                        <span className="text-[13px] font-mono font-bold text-[#0B1324] tabular-nums">
                          {formatVND(price)}
                        </span>
                      </div>
                      <span
                        className={`inline-block text-[11px] font-mono font-bold mt-0.5 ${
                          qty === 0
                            ? "text-[#DC2626]"
                            : qty <= 5
                            ? "text-[#D97706]"
                            : "text-[#059669]"
                        }`}
                      >
                        Kho: {qty} SP
                      </span>
                    </div>
                  </div>
                );
              })}
              {hiddenVariantCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllVariants((prev) => !prev)}
                  className="w-full py-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {showAllVariants ? (
                    <>
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      <span>Thu gọn</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      <span>Xem thêm {hiddenVariantCount} biến thể</span>
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 m-0">
              Chưa có biến thể riêng (tồn kho chung: {totalStock} SP).
            </p>
          )}
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="shrink-0 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E2E8F0] bg-white flex items-center gap-2">
        <a
          href={ROUTES.SHOP.DETAILS(product.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#334155] text-[13px] font-semibold hover:border-[#0B1324] hover:text-[#0B1324] shrink-0 no-underline"
        >
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
          <span>Shop</span>
        </a>

        {canEdit && (
          <Button
            type="primary"
            icon={<Edit3 className="w-4 h-4" />}
            onClick={() => {
              onClose();
              onEdit?.(product);
            }}
            className="flex-1 !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
          >
            Chỉnh sửa
          </Button>
        )}

        {canDelete && (
          <Popconfirm
            title="Xóa sản phẩm này?"
            description="Thao tác sẽ đưa sản phẩm khỏi danh sách đang bán."
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={async () => {
              await onDelete?.(product.id);
              onClose();
            }}
          >
            <Button
              danger
              icon={<Trash2 className="w-4 h-4" />}
              className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
            >
              Xóa
            </Button>
          </Popconfirm>
        )}
      </div>
    </Drawer>
  );
};

export default ProductMobileDetailDrawer;
