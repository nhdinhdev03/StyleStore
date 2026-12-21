import React, { useMemo, useState } from "react";
import { Form, message, Select } from "antd";
import { FolderOpen, FileText, Layers } from "lucide-react";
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
import useCategories from "hooks/useCategories";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { matchesVietnamese } from "utils/vietnameseSearch";

const Categories = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [mobileDetailCategory, setMobileDetailCategory] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [descFilter, setDescFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("ID_DESC");
  const [form] = Form.useForm();


  const {
    categories,
    loading,
    totalItems,
    currentPage,
    pageSize,
    totalPages,
    searchText,
    createCategory,
    updateCategory,
    deleteCategory,
    handlePageSizeChange,
    setCurrentPage,
    handleSearch,
    refetch,
  } = useCategories();

  const handleModalOk = async () => {
    if (submitting) return;
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        name: values.name?.trim(),
        description: values.description?.trim(),
      };

      const isDuplicate = categories.some(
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
    let list = categories.filter((item) =>
      matchesVietnamese(searchText, item?.name, item?.description, item?.slug)
    );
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
  }, [categories, searchText, descFilter, sortBy]);

  const handleResetFilters = () => {
    handleSearch("");
    setDescFilter("ALL");
    setSortBy("ID_DESC");
  };

  return (
    <div className="categories-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý danh mục</h2>
        </div>

        <AdminStatStrip
          loading={loading && categories.length === 0}
          items={[
            {
              key: "total",
              label: "Tổng danh mục",
              value: totalItems,
              hint: "Đồng bộ trên menu cửa hàng",
              icon: FolderOpen,
              tone: "neutral",
            },
            {
              key: "described",
              label: "Có mô tả (trang này)",
              value: categories.filter((c) => Boolean(c?.description?.trim())).length,
              hint: "Tối ưu hiển thị & SEO",
              icon: FileText,
              tone: "green",
            },
            {
              key: "page",
              label: "Hiển thị trang này",
              value: filteredCategories.length,
              hint: `Trang ${currentPage} / ${totalPages}`,
              icon: Layers,
              tone: "blue",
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
              onChange={setDescFilter}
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
          onSortChange={setSortBy}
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
              ? `Hiển thị ${filteredCategories.length} / ${categories.length} danh mục trên trang này`
              : null
          }
          onRefresh={refetch}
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
            items={filteredCategories}
            loading={loading}
            emptyText="Không có danh mục nào phù hợp."
            hint="Chạm vào danh mục để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailCategory}
            renderLeading={() => (
              <div className="w-10 h-10 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <FolderOpen className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `#${item.id}${item.slug ? ` · ${item.slug}` : ""}`
            }
            renderMeta={(item) =>
              item.description ? (
                <span className="text-[11px] text-[#64748B] truncate max-w-[200px]">
                  {item.description}
                </span>
              ) : null
            }
          />
        ) : (
          <CategoryTable
            categories={filteredCategories}
            loading={loading}
            handleEditData={handleEditData}
            handleDelete={deleteCategory}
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
          onDelete={mobileDetailCategory ? () => deleteCategory(mobileDetailCategory.id) : null}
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
