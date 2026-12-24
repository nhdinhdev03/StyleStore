import React from "react";
import { ChevronRight } from "lucide-react";

/**
 * Reusable zero-horizontal-scroll mobile list for Admin management pages.
 * Each item is a clean tappable row that opens AdminMobileSheet for full details & actions.
 */
const AdminMobileList = ({
  items = [],
  loading = false,
  emptyText = "Không có dữ liệu phù hợp.",
  hint = "Chạm vào mục để xem đầy đủ thông tin và thao tác.",
  getKey,
  onItemClick,
  renderLeading,
  renderTitle,
  renderSubtitle,
  renderMeta,
  renderTrailing,
}) => {
  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        <div className="py-10 text-center text-sm text-[#71717a] bg-white border border-[#e4e4e7] rounded-lg">
          Đang tải dữ liệu...
        </div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#71717a] bg-white border border-[#e4e4e7] rounded-lg">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {hint && (
        <p className="text-[12px] text-[#71717a] m-0 px-0.5">{hint}</p>
      )}
      <div className="bg-white border border-[#e4e4e7] rounded-lg divide-y divide-[#f4f4f5] overflow-hidden">
        {items.map((item, idx) => {
          const key = getKey ? getKey(item, idx) : item.id ?? idx;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onItemClick?.(item, idx)}
              className="w-full p-3 flex items-center gap-3 text-left bg-white hover:bg-[#fafafa] active:bg-[#f4f4f5] border-0 cursor-pointer transition-colors"
            >
              {renderLeading && (
                <div className="shrink-0">{renderLeading(item, idx)}</div>
              )}

              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-semibold text-[#09090b] leading-snug line-clamp-2">
                  {renderTitle ? renderTitle(item, idx) : item.name || `#${item.id}`}
                </div>
                {renderSubtitle && (
                  <div className="text-[11.5px] text-[#71717a] truncate mt-0.5">
                    {renderSubtitle(item, idx)}
                  </div>
                )}
                {renderMeta && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {renderMeta(item, idx)}
                  </div>
                )}
              </div>

              {renderTrailing && (
                <div className="shrink-0 text-right">{renderTrailing(item, idx)}</div>
              )}

              <ChevronRight
                className="w-4 h-4 text-[#a1a1aa] shrink-0"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AdminMobileList;
