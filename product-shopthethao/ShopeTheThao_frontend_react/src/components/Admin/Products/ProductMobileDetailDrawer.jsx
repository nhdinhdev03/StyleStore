import React, { useState, useEffect } from "react";
import { Button, Drawer, Image, Popconfirm, Tag } from "components/ui/shadcn";
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Edit3,
  ExternalLink,
  Package,
  Trash2,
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

const resolvePriceRange = (record) => {
  const sizePrices = Array.isArray(record?.sizes)
    ? record.sizes.map((s) => Number(s.price ?? 0)).filter((p) => p > 0)
    : [];
  if (sizePrices.length > 0) {
    const min = Math.min(...sizePrices);
    const max = Math.max(...sizePrices);
    return { min, max, hasRange: min !== max };
  }
  const base = Number(record?.price || 0);
  return { min: base, max: base, hasRange: false };
};

const getColorHex = (color) => {
  const raw = color?.hexCode || color?.hex || color?.colorCode || "";
  if (typeof raw === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw.trim())) {
    return raw.trim();
  }
  return null;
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
  const [expandDescription, setExpandDescription] = useState(false);

  useEffect(() => {
    setShowAllVariants(false);
    setExpandDescription(false);
  }, [product?.id, open]);

  if (!product) return null;

  const totalStock = resolveTotalStock(product);
  const isAvailable = totalStock > 0 && product.status !== false;
  const isLowStock = isAvailable && totalStock <= 10;
  const priceRange = resolvePriceRange(product);
  const images = Array.isArray(product.images) ? product.images : [];
  const variants = Array.isArray(product.sizes) ? product.sizes : [];
  const visibleVariants = showAllVariants ? variants : variants.slice(0, 4);
  const hiddenVariantCount = Math.max(0, variants.length - 4);
  const rawDesc = typeof product.description === "string" ? product.description.trim() : "";
  const isLongDesc = rawDesc.length > 150;
  const displayDesc = isLongDesc && !expandDescription ? `${rawDesc.slice(0, 150).trim()}…` : rawDesc;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="bottom"
      height="100dvh"
      zIndex={1100}
      closable={false}
      destroyOnClose
      rootClassName="ss-admin-mobile-sheet"
      styles={{
        wrapper: {
          borderRadius: 0,
          overflow: "hidden",
          height: "100dvh",
          maxHeight: "100dvh",
          boxShadow: "none",
        },
        content: {
          borderRadius: 0,
          overflow: "hidden",
          background: "#FFFFFF",
        },
        body: {
          padding: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          minHeight: 0,
          background: "#FFFFFF",
        },
      }}
    >
      {/* Compact Sticky Native-Style Top Bar */}
      <div className="ss-admin-mobile-sheet-topbar flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Quay lại danh sách sản phẩm"
          className="h-10 pl-1 pr-3 -ml-1.5 rounded-xl bg-transparent hover:bg-[#f4f4f5] active:scale-95 text-[#09090b] border-0 inline-flex items-center gap-1 text-[14px] font-bold cursor-pointer transition-all shrink-0"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          <span>Quay lại</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-mono font-bold text-[#52525b] bg-[#f4f4f5] border border-[#e4e4e7] px-2 py-0.5 rounded-md shrink-0">
            #{product.id}
          </span>
          <Tag
            color={!isAvailable ? "error" : isLowStock ? "warning" : "success"}
            className="!m-0 !text-[11px] !font-bold !leading-tight !rounded-md !px-2 !py-0.5 shrink-0"
          >
            {!isAvailable ? "Hết hàng" : isLowStock ? "Sắp hết" : "Còn hàng"}
          </Tag>
        </div>
      </div>

      {/* Scrollable Detail Content */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 flex flex-col gap-4">
        {/* Product Title Block (scrolls with content to maximize viewport space) */}
        <div className="pb-3 border-b border-[#e4e4e7]">
          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
            {variants.length > 0 && (
              <span className="text-[11px] font-semibold text-[#52525b] bg-[#f4f4f5] border border-[#e4e4e7] px-2 py-0.5 rounded-md">
                {variants.length} biến thể
              </span>
            )}
            {product.productStatus && product.productStatus !== "ACTIVE" && (
              <Tag color="default" className="!m-0 !text-[11px] !rounded-md">
                {product.productStatus}
              </Tag>
            )}
          </div>
          <h3 className="text-[18px] font-extrabold text-[#09090b] leading-[1.35] m-0 break-words tracking-[-0.02em]">
            {product.name || "Không có tên sản phẩm"}
          </h3>
        </div>
        {/* Image Gallery Strip */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#52525b] m-0">
              Hình ảnh ({images.length})
            </p>
            {images.length > 3 && (
              <span className="text-[11px] font-medium text-[#71717a]">
                Vuốt để xem thêm
              </span>
            )}
          </div>
          {images.length > 0 ? (
            <Image.PreviewGroup>
              <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory ss-no-scrollbar">
                {images.map((img, idx) => (
                  <div
                    key={img.id ?? idx}
                    className="relative shrink-0 snap-start w-[94px] rounded-xl overflow-hidden border border-[#D8E1EC] bg-white shadow-[0_1px_2px_rgba(11,19,36,0.05)]"
                  >
                    <div className="w-[94px] h-[94px] p-1 flex items-center justify-center bg-[#FAFBFD]">
                      <Image
                        width={84}
                        height={84}
                        src={getUploadImageUrl(img.imageUrl)}
                        alt={product.name || "Ảnh sản phẩm"}
                        style={{ objectFit: "contain", display: "block" }}
                      />
                    </div>
                    {idx === 0 && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-[#18181b] text-white shadow-sm pointer-events-none leading-none">
                        Chính
                      </span>
                    )}
                    {img.color?.name && (
                      <div className="px-1.5 py-1 bg-[#f4f4f5] border-t border-[#e4e4e7] text-[10px] font-semibold text-[#52525b] truncate text-center">
                        {img.color.name}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Image.PreviewGroup>
          ) : (
            <div className="h-20 rounded-xl border border-dashed border-[#e4e4e7] bg-[#f4f4f5] flex items-center justify-center gap-2 text-xs font-medium text-[#52525b]">
              <Package className="w-4 h-4" aria-hidden="true" />
              <span>Chưa có hình ảnh</span>
            </div>
          )}
        </div>

        {/* Key Metrics Bento Grid */}
        <div className="grid grid-cols-1 min-[350px]:grid-cols-2 gap-2.5">
          <div className="p-3 sm:p-3.5 rounded-xl bg-[#f4f4f5] border border-[#D8E1EC] min-w-0">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#52525b]">
              Giá hiển thị
            </span>
            {priceRange.hasRange ? (
              <div className="mt-1 flex flex-col">
                <span className="text-[13.5px] sm:text-[14px] font-mono font-extrabold text-[#09090b] tabular-nums leading-tight break-words">
                  {formatVND(priceRange.min)}
                </span>
                <span className="text-[11px] sm:text-[11.5px] font-mono font-semibold text-[#52525b] tabular-nums leading-tight mt-0.5 break-words">
                  đến {formatVND(priceRange.max)}
                </span>
              </div>
            ) : (
              <span className="block text-[14px] sm:text-[14.5px] font-mono font-extrabold text-[#09090b] mt-1 tabular-nums break-words">
                {formatVND(priceRange.min)}
              </span>
            )}
          </div>
          <div className="p-3.5 rounded-xl bg-[#f4f4f5] border border-[#D8E1EC] min-w-0">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#52525b]">
              Tổng tồn kho
            </span>
            <span
              className={`block text-[16px] font-mono font-extrabold mt-1 tabular-nums leading-tight ${
                totalStock === 0
                  ? "text-[#B91C1C]"
                  : totalStock <= 10
                  ? "text-[#B45309]"
                  : "text-[#047857]"
              }`}
            >
              {totalStock.toLocaleString("vi-VN")} SP
            </span>
            <span className="block text-[11px] font-medium text-[#52525b] mt-0.5">
              {totalStock === 0
                ? "Cần nhập thêm"
                : totalStock <= 10
                ? "Tồn kho thấp"
                : "Sẵn sàng bán"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#f4f4f5] border border-[#D8E1EC] min-w-0">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#52525b]">
              Danh mục
            </span>
            <span className="block text-[13.5px] font-bold text-[#09090b] mt-1 break-words leading-snug">
              {product.categorie?.name || "Chưa phân loại"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#f4f4f5] border border-[#D8E1EC] min-w-0">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#52525b]">
              Thương hiệu
            </span>
            <span className="block text-[13.5px] font-bold text-[#09090b] mt-1 break-words leading-snug">
              {product.brand?.name || "Không có"}
            </span>
          </div>
        </div>

        {/* Description */}
        {rawDesc && (
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#52525b] mb-2 m-0">
              Mô tả sản phẩm
            </p>
            <div className="bg-[#f4f4f5] border border-[#D8E1EC] rounded-xl p-3.5">
              <p className="text-[13px] leading-[1.6] text-[#27272a] m-0 whitespace-pre-wrap break-words">
                {displayDesc}
              </p>
              {isLongDesc && (
                <button
                  type="button"
                  onClick={() => setExpandDescription((prev) => !prev)}
                  className="mt-2 p-0 bg-transparent border-0 text-[12px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  {expandDescription ? "Thu gọn mô tả" : "Xem thêm mô tả"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Variants Breakdown */}
        <div className="pb-2">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#52525b] m-0">
              Biến thể ({variants.length})
            </p>
            {hiddenVariantCount > 0 && !showAllVariants && (
              <span className="text-[11px] font-medium text-[#71717a]">
                Hiển thị {visibleVariants.length}/{variants.length}
              </span>
            )}
          </div>
          {variants.length > 0 ? (
            <div className="flex flex-col gap-2">
              {visibleVariants.map((v, idx) => {
                const qty = Math.max(0, Number(v.quantity ?? 0));
                const price = Number(v.price ?? product.price ?? 0);
                const compareAt = Number(v.compareAtPrice ?? 0);
                const colorHex = getColorHex(v.color);
                return (
                  <div
                    key={v.id || idx}
                    className="p-3 rounded-xl border border-[#D8E1EC] bg-white shadow-[0_1px_2px_rgba(11,19,36,0.04)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#f4f4f5] border border-[#e4e4e7] text-[12px] font-extrabold text-[#09090b]">
                          {v.size?.name || "Mặc định"}
                        </span>
                        {v.color?.name && (
                          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#52525b]">
                            {colorHex && (
                              <span
                                className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                                style={{ backgroundColor: colorHex }}
                                aria-hidden="true"
                              />
                            )}
                            {v.color.name}
                          </span>
                        )}
                      </div>
                      {v.sku && (
                        <p className="text-[11px] font-mono font-medium text-[#52525b] m-0 mt-1 truncate">
                          SKU: {v.sku}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end">
                      <div className="flex items-baseline justify-end gap-1.5">
                        {compareAt > price && (
                          <span className="text-[11px] font-mono text-[#71717a] line-through tabular-nums">
                            {formatVND(compareAt)}
                          </span>
                        )}
                        <span className="text-[13px] font-mono font-extrabold text-[#09090b] tabular-nums whitespace-nowrap">
                          {formatVND(price)}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold leading-none ${
                          qty === 0
                            ? "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                            : qty <= 5
                            ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                            : "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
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
                  className="w-full py-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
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
            <p className="text-[12.5px] font-medium text-[#52525b] bg-[#f4f4f5] border border-[#D8E1EC] rounded-xl p-3.5 m-0">
              Chưa có biến thể riêng (tồn kho chung: {totalStock} SP).
            </p>
          )}
        </div>
      </div>

      {/* Sticky Bottom Action Bar with Safe-Area Clearance */}
      <div className="ss-admin-mobile-sheet-footer flex flex-wrap items-center gap-2">
        <a
          href={ROUTES.SHOP.DETAILS(product.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 h-[44px] px-3 rounded-xl border border-[#e4e4e7] bg-white text-[#09090b] text-[13px] font-bold hover:border-[#18181b] hover:bg-[#f4f4f5] active:scale-[0.98] shrink-0 no-underline transition-all"
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden min-[360px]:inline">Shop</span>
        </a>

        {canEdit && (
          <Button
            type="primary"
            icon={<Edit3 className="w-4 h-4" />}
            onClick={() => {
              onClose();
              onEdit?.(product);
            }}
            className="flex-1 min-w-0 !h-[44px] !rounded-xl !text-[13.5px] !font-bold !bg-[#18181b] !border-[#18181b] !text-white shadow-sm"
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
              className="!h-[44px] !px-3.5 !rounded-xl !text-[13px] !font-bold !border-[#FCA5A5] !bg-[#FEF2F2] !text-[#B91C1C] hover:!bg-[#FEE2E2] shrink-0"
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
