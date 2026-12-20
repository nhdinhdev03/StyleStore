import React, { useState } from "react";
import { Form, message } from "antd";
import { FolderOpen } from "lucide-react";
import "../index.scss";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  CategoryTable,
  CategoryModal,
} from "components/Admin";
import useCategories from "hooks/useCategories";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import { matchesVietnamese } from "utils/vietnameseSearch";

const Categories = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [mobileDetailCategory, setMobileDetailCategory] = useState(null);
  const [submitting, setSubmitting] = useState(false);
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

  const filteredCategories = categories.filter((item) =>
    matchesVietnamese(searchText, item?.name, item?.description, item?.slug)
  );

  return (
    <div className="categories-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý danh mục</h2>
        </div>

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm danh mục theo tên, slug, mô tả..."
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
