import React, { useState } from "react";
import { Form } from "antd";
import { Ruler } from "lucide-react";
import { useSizeManagement } from "hooks/useSizeManagement";
import { useIsMobileViewport } from "hooks/useIsMobileViewport";
import "./size.scss";
import {
  AdminMobileList,
  AdminMobileSheet,
  AdminPageToolbar,
  AdminPaginationBar,
  SizeModal,
  SizeTable,
} from "components/Admin";

const Sizes = () => {
  const isMobile = useIsMobileViewport(768);
  const [open, setOpen] = useState(false);
  const [editSize, setEditSize] = useState(null);
  const [mobileDetailSize, setMobileDetailSize] = useState(null);
  const [form] = Form.useForm();

  const {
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
    handleSearch
  } = useSizeManagement();

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const success = editSize 
        ? await updateSize(editSize.id, values)
        : await createSize(values);
      
      if (success) {
        setOpen(false);
        form.resetFields();
        setEditSize(null);
      }
    } catch (error) {
      // Form validation error will be handled by antd
    }
  };

  const handleEditData = (category) => {
    setEditSize(category);
    form.setFieldsValue(category);
    setOpen(true);
  };

  return (
    <div className="size-page">
      <div className="content-wrapper">
        <div className="header-container">
          <h2 className="page-title">Quản lý kích thước sản phẩm</h2>
        </div>

        <AdminPageToolbar
          searchValue={searchText}
          onSearchChange={handleSearch}
          searchPlaceholder="Tìm kiếm theo ID hoặc tên kích thước..."
          actionLabel="Thêm kích thước"
          onAction={() => {
            setEditSize(null);
            form.resetFields();
            setOpen(true);
          }}
        />

        <SizeModal
          form={form}
          open={open}
          handleModalOk={handleModalOk}
          handleResetForm={() => form.resetFields()}
          handleCancel={() => {
            setOpen(false);
            form.resetFields();
            setEditSize(null);
          }}
          editSize={editSize}
        />

        {isMobile ? (
          <AdminMobileList
            items={size}
            loading={loading}
            emptyText="Không có kích thước nào phù hợp."
            hint="Chạm vào kích thước để xem chi tiết, chỉnh sửa hoặc xóa."
            onItemClick={setMobileDetailSize}
            renderLeading={(item) => (
              <div className="min-w-[44px] h-10 px-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <span className="font-mono text-[12px] font-bold text-[#0B1324]">
                  {item.name}
                </span>
              </div>
            )}
            renderTitle={(item) => item.name}
            renderSubtitle={(item) =>
              `Mã kích cỡ: #${item.id}${item.description ? ` · ${item.description}` : ""}`
            }
          />
        ) : (
          <div className="table-container">
            <SizeTable
              sizeData={size}
              handleEditData={handleEditData}
              handleDelete={deleteSize}
              loading={loading}
            />
          </div>
        )}

        <AdminMobileSheet
          open={Boolean(mobileDetailSize)}
          onClose={() => setMobileDetailSize(null)}
          code={mobileDetailSize?.id}
          badge={
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0B1324] text-[11px] font-semibold">
              <Ruler className="w-3 h-3" aria-hidden="true" />
              Kích cỡ
            </span>
          }
          title={mobileDetailSize?.name}
          fields={[
            { label: "Mã kích cỡ", value: mobileDetailSize?.id ? `#${mobileDetailSize.id}` : "—", mono: true },
            { label: "Tên kích cỡ", value: mobileDetailSize?.name || "—", mono: true },
            {
              label: "Mô tả",
              value: mobileDetailSize?.description || "Chưa có mô tả",
              fullWidth: true,
              hidden: !mobileDetailSize?.description,
            },
          ]}
          onEdit={mobileDetailSize ? () => handleEditData(mobileDetailSize) : null}
          onDelete={mobileDetailSize ? () => deleteSize(mobileDetailSize.id) : null}
          deleteTitle={`Xóa kích cỡ "${mobileDetailSize?.name}"?`}
        />

        <AdminPaginationBar
          totalPages={totalPages}
          totalItems={totalItems}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          pageSize={pageSize}
          handlePageSizeChange={handlePageSizeChange}
          itemLabel="kích cỡ"
        />
      </div>
    </div>
  );
};

export default Sizes;
