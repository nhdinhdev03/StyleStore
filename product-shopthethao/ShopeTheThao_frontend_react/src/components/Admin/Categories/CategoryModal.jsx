import React from "react";
import { Modal, Form, Input } from "components/ui/shadcn";
import { FolderOpen as FolderOpenOutlined } from "lucide-react";
import { FolderPlus, Pencil } from "lucide-react";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";
import "pages/Admin/Categories/Categories.scss";

const toSlugPreview = (text = "") =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const CategoryModal = ({
  open,
  setOpen,
  form,
  handleModalOk,
  handleResetForm,
  editingCategory,
  submitting = false,
}) => {
  const watchedName = Form.useWatch("name", form);
  const slugPreview = toSlugPreview(watchedName || editingCategory?.slug || "");

  const handleCancel = () => {
    if (submitting) return;
    setOpen(false);
    handleResetForm?.();
  };

  return (
    <Modal
      title={
        <AdminModalTitle
          icon={editingCategory ? Pencil : FolderPlus}
          tone={editingCategory ? "edit" : "primary"}
          title={editingCategory ? "Cập nhật danh mục" : "Thêm danh mục mới"}
          subtitle={
            editingCategory
              ? `Đang chỉnh sửa #${editingCategory.id}`
              : "Tạo nhóm sản phẩm hiển thị trên menu cửa hàng"
          }
        />
      }
      open={open}
      onOk={handleModalOk}
      onCancel={handleCancel}
      okText={editingCategory ? "Lưu thay đổi" : "Thêm danh mục"}
      cancelText="Hủy"
      confirmLoading={submitting}
      maskClosable={!submitting}
      destroyOnClose
      width={520}
      centered
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleModalOk}
        requiredMark="optional"
      >
        <Form.Item
          name="name"
          label="Tên danh mục"
          rules={[
            { required: true, message: "Vui lòng nhập tên danh mục!" },
            {
              validator: (_, value) =>
                value && !value.trim()
                  ? Promise.reject(new Error("Tên danh mục không được chỉ gồm khoảng trắng!"))
                  : Promise.resolve(),
            },
            { max: 120, message: "Tên danh mục tối đa 120 ký tự!" },
          ]}
        >
          <Input
            prefix={<FolderOpenOutlined className="text-[#94A3B8]" />}
            placeholder="Ví dụ: Áo bóng đá, Giày chạy bộ..."
            maxLength={120}
            autoFocus
          />
        </Form.Item>

        {slugPreview && (
          <div className="-mt-2 mb-4 px-3 py-2 rounded-lg bg-[#fafafa] border border-[#e4e4e7] text-[12px] text-[#71717a]">
            Đường dẫn dự kiến:{" "}
            <span className="font-mono font-semibold text-[#09090b]">
              /danh-muc/{slugPreview}
            </span>
          </div>
        )}

        <Form.Item
          name="description"
          label="Mô tả danh mục"
          rules={[
            { required: true, message: "Vui lòng nhập mô tả!" },
            { max: 500, message: "Mô tả tối đa 500 ký tự!" },
          ]}
          className="!mb-1"
        >
          <Input.TextArea
            placeholder="Mô tả ngắn gọn về nhóm sản phẩm trong danh mục..."
            autoSize={{ minRows: 3, maxRows: 6 }}
            maxLength={500}
            showCount
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default CategoryModal;
