import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import verifications from 'api/Admin/Verifications/verificationsApi';
import accountsUserApi from 'api/Admin/AccountsUsers/accountsUserApi';

export const useVerificationsManagement = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [refreshKey, setRefreshKey] = useState(0);

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  const refetch = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchVerifications = async () => {
      setLoading(true);
      setSummaryLoading(true);

      const [pageResult, summaryResult] = await Promise.allSettled([
        verifications.getByPage(currentPage, pageSize, searchText),
        accountsUserApi.getSummary(),
      ]);

      if (!isMounted) return;

      if (pageResult.status === "fulfilled") {
        const res = pageResult.value;
        setData(Array.isArray(res?.data) ? res.data : []);
        setTotalItems(res?.totalItems ?? 0);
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
  }, [currentPage, pageSize, searchText, refreshKey]);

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
