import React from "react";
import { Select, Button } from "antd";
import PaginationComponent from "components/User/PaginationComponent";

const DEFAULT_PAGE_SIZES = [5, 10, 20, 50];

/**
 * Unified Admin Pagination + Page Size Selector bar.
 * Replaces duplicated BrandsPagination, CategoryPagination, ProductAttributesPagination, and SizePagination.
 */
const AdminPaginationBar = ({
  totalPages = 1,
  currentPage = 1,
  setCurrentPage,
  pageSize = 10,
  handlePageSizeChange,
  pageSizes = DEFAULT_PAGE_SIZES,
  showMobileLoadMore = false,
  className = "",
}) => (
  <div
    className={className || undefined}
    style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      flexWrap: "wrap",
      marginTop: 16,
      gap: 10,
    }}
  >
    <PaginationComponent
      totalPages={totalPages}
      currentPage={currentPage}
      setCurrentPage={setCurrentPage}
    />

    {typeof handlePageSizeChange === "function" && (
      <Select
        value={pageSize}
        style={{ width: 120 }}
        onChange={handlePageSizeChange}
      >
        {pageSizes.map((size) => (
          <Select.Option key={size} value={size}>
            {size} hàng
          </Select.Option>
        ))}
      </Select>
    )}

    {showMobileLoadMore && currentPage < totalPages && (
      <Button
        type="primary"
        className="mobile-load-more"
        onClick={() => setCurrentPage(currentPage + 1)}
      >
        Xem thêm
      </Button>
    )}
  </div>
);

export default AdminPaginationBar;
