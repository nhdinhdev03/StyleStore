import { useState, useEffect, useCallback } from 'react';
import { toast as message } from "components/ui/Toast";
import verifications from 'api/Admin/Verifications/verificationsApi';
import accountsUserApi from 'api/Admin/AccountsUsers/accountsUserApi';

export const useVerificationsManagement = (filters = {}) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const effectiveSearch = filters.search !== undefined ? filters.search : searchText;
  const effectiveStatus = filters.status || "all";
  const effectiveFromDate = filters.fromDate || "";
  const effectiveToDate = filters.toDate || "";
  const effectiveSortBy = filters.sortBy || "NEWEST";

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const refetch = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchVerifications = async () => {
      setLoading(true);
      setSummaryLoading(true);

      const extraParams = {};
      if (effectiveStatus && effectiveStatus !== "all") extraParams.status = effectiveStatus;
      if (effectiveFromDate) extraParams.fromDate = effectiveFromDate;
      if (effectiveToDate) extraParams.toDate = effectiveToDate;
      if (effectiveSortBy && effectiveSortBy !== "NEWEST") extraParams.sortBy = effectiveSortBy;

      const [pageResult, summaryResult] = await Promise.allSettled([
        verifications.getByPage(currentPage, pageSize, effectiveSearch, extraParams),
        accountsUserApi.getSummary(),
      ]);

      if (!isMounted) return;

      if (pageResult.status === "fulfilled") {
        const res = pageResult.value;
        setData(Array.isArray(res?.data) ? res.data : []);
        setTotalItems(Number(res?.totalItems ?? 0));
      } else {
        message.error("Không thể lấy danh sách xác thực tài khoản. Vui lòng thử lại!");
      }

      if (summaryResult.status === "fulfilled" && summaryResult.value) {
        setSummary(summaryResult.value);
      }

      setLoading(false);
      setSummaryLoading(false);
    };

    fetchVerifications();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, effectiveSearch, effectiveStatus, effectiveFromDate, effectiveToDate, effectiveSortBy, refreshKey]);

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  return {
    data,
    loading,
    summary,
    summaryLoading,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    searchText,
    setSearchText,
    setCurrentPage,
    handlePageSizeChange,
    refetch,
  };
};
