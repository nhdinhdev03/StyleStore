import React from "react";
import { Select, Button } from "antd";
import PaginationComponent from "components/User/PaginationComponent";

const DEFAULT_PAGE_SIZES = [5, 10, 20, 50];

/**
 * Unified Admin Pagination + Range Summary + Page Size Selector bar.
 * Single source of truth for all Admin tables across StyleStore.
 */
const AdminPaginationBar = ({
  totalPages,
  totalItems,
  currentPage = 1,
  setCurrentPage,
  onPageChange,
  pageSize = 10,
  handlePageSizeChange,
  onPageSizeChange,
  pageSizes = DEFAULT_PAGE_SIZES,
  showMobileLoadMore = false,
  itemLabel = "bản ghi",
  className = "",
}) => {
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const hasTotalItems =
    totalItems !== undefined && totalItems !== null && !Number.isNaN(Number(totalItems));
  const numericTotalItems = hasTotalItems ? Math.max(0, Number(totalItems)) : null;

  const computedTotalPages = Math.max(
    1,
    totalPages !== undefined && totalPages !== null
      ? Number(totalPages) || 1
      : numericTotalItems !== null
      ? Math.ceil(numericTotalItems / safePageSize)
      : 1
  );

  const safeCurrentPage = Math.min(computedTotalPages, Math.max(1, Number(currentPage) || 1));
  const handlePageChange = setCurrentPage || onPageChange;
  const handleSizeChange = handlePageSizeChange || onPageSizeChange;

  const rangeStart =
    numericTotalItems === null || numericTotalItems === 0
      ? 0
      : (safeCurrentPage - 1) * safePageSize + 1;
  const rangeEnd =
    numericTotalItems === null
      ? 0
      : Math.min(numericTotalItems, safeCurrentPage * safePageSize);

  return (
    <div
      className={`ss-admin-pagination flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 mt-4 border-t border-line-subtle ${className}`.trim()}
    >
      <div className="text-xs text-ink-muted tabular-nums order-2 sm:order-1">
        {numericTotalItems !== null ? (
          numericTotalItems === 0 ? (
            <span>Không có {itemLabel} nào</span>
          ) : (
            <span>
              Hiển thị{" "}
              <strong className="text-ink font-semibold">
                {rangeStart}–{rangeEnd}
              </strong>{" "}
              / <strong className="text-ink font-semibold">{numericTotalItems.toLocaleString("vi-VN")}</strong>{" "}
              {itemLabel}
            </span>
          )
        ) : (
          <span>
            Trang <strong className="text-ink font-semibold">{safeCurrentPage}</strong> /{" "}
            <strong className="text-ink font-semibold">{computedTotalPages}</strong>
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 order-1 sm:order-2">
        <PaginationComponent
          totalPages={computedTotalPages}
          currentPage={safeCurrentPage}
          setCurrentPage={handlePageChange}
        />

        {typeof handleSizeChange === "function" && (
          <Select
            value={safePageSize}
            style={{ width: 112 }}
            onChange={handleSizeChange}
            aria-label="Số hàng mỗi trang"
          >
            {pageSizes.map((size) => (
              <Select.Option key={size} value={size}>
                {size} hàng
              </Select.Option>
            ))}
          </Select>
        )}

        {showMobileLoadMore && safeCurrentPage < computedTotalPages && typeof handlePageChange === "function" && (
          <Button
            type="primary"
            className="mobile-load-more"
            onClick={() => handlePageChange(safeCurrentPage + 1)}
          >
            Xem thêm
          </Button>
        )}
      </div>
    </div>
  );
};

export default AdminPaginationBar;
