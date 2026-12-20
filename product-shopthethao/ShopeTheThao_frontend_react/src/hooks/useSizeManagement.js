import { useState, useEffect } from 'react';
import { message } from 'antd';
import sizeApi from 'api/Admin/Sizes/SizesApi';
import { SizeApi } from 'api/Admin';

export const useSizeManagement = () => {
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [size, setSize] = useState([]);
  const [loading, setLoading] = useState(false);
  const [workSomeThing, setWorkSomeThing] = useState(false);
  const [searchText, setSearchText] = useState('');

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1;

  useEffect(() => {
    let isMounted = true;
    const getList = async () => {
      setLoading(true);
      try {
        const res = await sizeApi.getByPage(currentPage, pageSize, searchText);
        if (isMounted) {
          setSize(res.data || []);
          setTotalItems(res.totalItems || 0);
        }
      } catch (error) {
        message.error("Không thể lấy danh sách kích thước. Vui lòng thử lại!");
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    getList();
    return () => {
      isMounted = false;
    };
  }, [currentPage, pageSize, workSomeThing, searchText]);

  const createSize = async (values) => {
    try {
      await sizeApi.create(values);
      message.success("Thêm kích thước thành công!");
      setWorkSomeThing((prev) => !prev);
      return true;
    } catch (error) {
      message.error("Lỗi khi lưu kích thước!");
      return false;
    }
  };

  const updateSize = async (id, values) => {
    try {
      await sizeApi.update(id, values);
      message.success("Cập nhật kích thước thành công!");
      setWorkSomeThing((prev) => !prev);
      return true;
    } catch (error) {
      message.error("Lỗi khi lưu kích thước!");
      return false;
    }
  };

  const deleteSize = async (id) => {
    try {
      await SizeApi.delete(id);
      message.success("Xóa kích thước thành công!");
      setWorkSomeThing((prev) => !prev);
      return true;
    } catch (error) {
      message.error("Không thể xóa kích thước!");
      return false;
    }
  };

  const handlePageSizeChange = (value) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  const handleSearch = (value) => {
    setSearchText(value);
    setCurrentPage(1); // Reset to first page when searching
  };

  const refetch = () => setWorkSomeThing((prev) => !prev);

  return {
    size,
    loading,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    setCurrentPage,
    handlePageSizeChange,
    createSize,
    updateSize,
    deleteSize,
    searchText,
    handleSearch,
    refetch,
  };
};
