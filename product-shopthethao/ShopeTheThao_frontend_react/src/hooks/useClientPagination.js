import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Reusable client-side pagination hook for Admin tables.
 * Handles slicing, page-size changes, and clamping when filters reduce item count.
 */
export const useClientPagination = (items = [], initialPageSize = 10) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const safeItems = Array.isArray(items) ? items : [];
  const totalItems = safeItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handlePageSizeChange = useCallback((nextSize) => {
    setPageSize(Number(nextSize) || 10);
    setCurrentPage(1);
  }, []);

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const paginatedData = useMemo(() => {
    const safePage = Math.min(totalPages, Math.max(1, currentPage));
    const start = (safePage - 1) * pageSize;
    return safeItems.slice(start, start + pageSize);
  }, [safeItems, currentPage, pageSize, totalPages]);

  return {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  };
};

export default useClientPagination;
