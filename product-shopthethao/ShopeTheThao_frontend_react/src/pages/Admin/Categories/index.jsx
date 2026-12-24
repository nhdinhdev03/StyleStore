import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Form, Select } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { FolderOpen, FileText, AlertCircle } from "lucide-react";
import { categoriesApi } from "api/Admin";
import "../index.scss";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  CategoryTable,
  CategoryModal,
} from "components/Admin";
import AdminStatStrip from "components/Admin/common/AdminStatStrip";
import useClientPagination from "hooks/useClientPagination";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { normalizeVietnamese } from "utils/vietnameseSearch";
import { getFriendlyApiError } from "utils/networkStatus";

const Categories = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [mobileDetailCategory, setMobileDetailCategory] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [allCategories, setAllCategories] = useState([]);
  const [searchText, setSearchText] = useState("");
  const deferredSearch = useDeferredValue(searchText);
  const [descFilter, setDescFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");
  const [form] = Form.useForm();

  const fetchAllCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await categoriesApi.getAll();
      const raw = Array.isArray(res?.data) ? res.data : [];
      // Pre-compute normalized search text once for instant filtering
      setAllCategories(
        raw.map((item) => ({
          ...item,
          _searchIndex: normalizeVietnamese(
            `${item?.id ?? ""} ${item?.name ?? ""} ${item?.slug ?? ""} ${item?.description ?? ""}`
          ),
        }))
      );
    } catch (err) {
      if (!err?.isNetworkError) {
        message.error(getFriendlyApiError(err, "Không thể tải danh sách danh mục."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllCategories();
  }, [fetchAllCategories]);

  const globalStats = useMemo(() => {
    const described = allCategories.filter((c) => Boolean(c?.description?.trim())).length;
    return {
      total: allCategories.length,
      described,
      missingDesc: allCategories.length - described,
    };
  }, [allCategories]);

  const createCategory = async (payload) => {
    try {
      await categoriesApi.create(payload);
      message.success("Thêm danh mục thành công!");
      await fetchAllCategories();
      return true;
    } catch {
      message.error("Không thể thêm danh mục. Vui lòng thử lại!");
      return false;
    }
  };

  const updateCategory = async (id, payload) => {
    try {
      await categoriesApi.update(id, payload);
      message.success("Cập nhật danh mục thành công!");
      await fetchAllCategories();
      return true;
    } catch {
      message.error("Không thể cập nhật danh mục. Vui lòng thử lại!");
      return false;
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      const response = await categoriesApi.delete(id);
      message.success(response?.data || "Xóa danh mục thành công!");
      await fetchAllCategories();
    } catch (error) {
      if (error.response?.status === 409) {
        message.error(error.response.data || "Không thể xóa danh mục do dữ liệu tham chiếu!");
      } else if (error.response?.status === 404) {
        message.error("Danh mục không tồn tại hoặc đã bị xóa!");
      } else {
        message.error("Không thể xóa danh mục. Vui lòng thử lại!");
      }
    }
  };

  const handleModalOk = async () => {
    if (submitting) return;
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        name: values.name?.trim(),
        description: values.description?.trim(),
      };

      const isDuplicate = allCategories.some(
        (category) =>
          (category.name || "").trim().toLowerCase() === payload.name.toLowerCase() &&
          (!editingCategory || category.id !== editingCategory.id)
      );

      if (isDuplicate) {
        message.error("Tên danh mục đã tồn tại, vui lòng chọn tên khác!");
        return;
      }

      setSubmitting(true);
      const success = editingCategory
        ? await updateCategory(editingCategory.id, payload)
        : await createCategory(payload);

      if (success) {
        setOpen(false);
        form.resetFields();
        setEditingCategory(null);
      }
    } catch (error) {
      if (error?.errorFields) return;
      console.error("Form validation failed:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditData = (category) => {
    setEditingCategory(category);
    form.setFieldsValue(category);
    setOpen(true);
  };

  const activeFilterCount =
    (descFilter !== "ALL" ? 1 : 0) + (sortBy !== "ID_DESC" ? 1 : 0);

  const filteredCategories = useMemo(() => {
    const needle = normalizeVietnamese(deferredSearch);
    let list = needle
      ? allCategories.filter((item) => item._searchIndex.includes(needle))
      : allCategories;
    if (descFilter === "HAS") {
      list = list.filter((item) => Boolean(item?.description?.trim()));
    } else if (descFilter === "EMPTY") {
      list = list.filter((item) => !item?.description?.trim());
    }
    return [...list].sort((a, b) => {
      if (sortBy === "ID_ASC") return Number(a?.id || 0) - Number(b?.id || 0);
      if (sortBy === "NAME_ASC") return (a?.name || "").localeCompare(b?.name || "", "vi");
      if (sortBy === "NAME_DESC") return (b?.name || "").localeCompare(a?.name || "", "vi");
      return Number(b?.id || 0) - Number(a?.id || 0);
    });
  }, [allCategories, deferredSearch, descFilter, sortBy]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedData,
    resetPage,
  } = useClientPagination(filteredCategories, 10);

  const handleSearch = (val) => {
    setSearchText(val);
    resetPage();
  };

  const handleResetFilters = () => {
    setSearchText("");
    setDescFilter("ALL");
    setSortBy("ID_DESC");
    resetPage();
  };

  return (
    <div className="categories-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý danh mục</h2>
        </div>

        <AdminStatStrip
          activeKey={descFilter === "ALL" ? null : descFilter}
          loading={loading && allCategories.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng danh mục",
              value: globalStats.total,
              hint: "Toàn bộ danh mục cửa hàng",
              icon: FolderOpen,
              tone: "neutral",
              onClick: () => {
                setDescFilter("ALL");
                resetPage();
              },
            },
            {
              key: "HAS",
              label: "Đã có mô tả",
              value: globalStats.described,
              hint: "Thống kê toàn bộ · Bấm để lọc",
              icon: FileText,
              tone: "green",
              onClick: () => {
                setDescFilter("HAS");
                resetPage();
              },
            },
            {
              key: "EMPTY",
              label: "Chưa có mô tả",
              value: globalStats.missingDesc,
              hint: globalStats.missingDesc > 0 ? "Nên bổ sung mô tả SEO · Bấm để lọc" : "Đầy đủ mô tả toàn bộ",
              icon: AlertCircle,
              tone: globalStats.missingDesc > 0 ? "amber" : "blue",
              dot: globalStats.missingDesc > 0,
              onClick: () => {
                setDescFilter("EMPTY");
                resetPage();
              },
            },
          ]}
        />

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm danh mục theo tên, slug, mô tả..."
          extra={
            <Select
              value={descFilter}
              onChange={(val) => {
                setDescFilter(val);
                resetPage();
              }}
              className="w-full sm:w-[165px] !h-[42px]"
              aria-label="Lọc theo mô tả"
              options={[
                { value: "ALL", label: "Tất cả mô tả" },
                { value: "HAS", label: "Đã có mô tả" },
                { value: "EMPTY", label: "Chưa có mô tả" },
              ]}
            />
          }
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            resetPage();
          }}
          sortOptions={[
            { value: "ID_DESC", label: "Mới nhất" },
            { value: "ID_ASC", label: "Cũ nhất" },
            { value: "NAME_ASC", label: "Tên A → Z" },
            { value: "NAME_DESC", label: "Tên Z → A" },
          ]}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          resultText={
            activeFilterCount > 0 || searchText?.trim()
              ? `Tìm thấy ${filteredCategories.length} / ${allCategories.length} danh mục phù hợp`
              : null
          }
          onRefresh={fetchAllCategories}
          refreshLoading={loading}
          actionLabel="Thêm danh mục"
          onAction={() => {
            setEditingCategory(null);
            form.resetFields();
            setOpen(true);
          }}
        />

        <CategoryModal
          open={open}
          setOpen={setOpen}
          form={form}
          handleModalOk={handleModalOk}
          handleResetForm={() => {
            form.resetFields();
            setEditingCategory(null);
          }}
          editingCategory={editingCategory}
          submitting={submitting}
        />

        {isMobile ? (
          <AdminMobileList
            items={paginatedData}
            loading={loading}
            emptyText="Không có danh mục nào phù hợp."
            hint="Chạm vào danh mục để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailCategory}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-center shrink-0">
                <FolderOpen className="w-4 h-4 text-[#52525b]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `#${item.id}${item.slug ? ` · ${item.slug}` : ""}`
            }
            renderMeta={(item) =>
              item.description ? (
                <span className="text-[11px] text-[#71717a] truncate max-w-[200px]">
                  {item.description}
                </span>
              ) : null
            }
          />
        ) : (
          <CategoryTable
            categories={paginatedData}
            loading={loading}
            handleEditData={handleEditData}
            handleDelete={handleDeleteCategory}
          />
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailCategory)}
          onClose={() => setMobileDetailCategory(null)}
          code={mobileDetailCategory?.id}
          badge={{ label: "Danh mục", color: "blue" }}
          title={mobileDetailCategory?.name}
          subtitle={mobileDetailCategory?.slug ? `Slug: ${mobileDetailCategory.slug}` : undefined}
          fields={[
            { label: "Mã danh mục", value: mobileDetailCategory?.id ? `#${mobileDetailCategory.id}` : "—", mono: true },
            { label: "Đường dẫn (Slug)", value: mobileDetailCategory?.slug || "—", mono: true },
            { label: "Mô tả", value: mobileDetailCategory?.description || "Chưa có mô tả", fullWidth: true },
          ]}
          onEdit={mobileDetailCategory ? () => handleEditData(mobileDetailCategory) : null}
          onDelete={mobileDetailCategory ? () => handleDeleteCategory(mobileDetailCategory.id) : null}
          deleteTitle={`Xóa danh mục "${mobileDetailCategory?.name}"?`}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="danh mục"
        />
      </div>
    </div>
  );
};

export default Categories;
