import React from "react";
import { Modal, Form, Input } from "components/ui/shadcn";
import { SlidersHorizontal, Pencil } from "lucide-react";
import { Tags as TagsOutlined } from "lucide-react";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";

const ProductAttributesModal = ({
  open,
  form,
  handleModalOk,
  handleCancel,
  editProductAttributes,
  submitting = false,
}) => {
  return (
    <Modal
      className="product-attributes-modal"
      title={
        <AdminModalTitle
          icon={editProductAttributes ? Pencil : SlidersHorizontal}
          tone={editProductAttributes ? "edit" : "primary"}
          title={
            editProductAttributes
              ? "Cập nhật thuộc tính"
              : "Thêm thuộc tính mới"
          }
          subtitle={
            editProductAttributes
              ? `Đang chỉnh sửa #${editProductAttributes.id}`
              : "Ví dụ: Chất liệu, Công nghệ vải, Kiểu dáng..."
          }
        />
      }
      open={open}
      onOk={handleModalOk}
      onCancel={submitting ? undefined : handleCancel}
      okText={editProductAttributes ? "Lưu thay đổi" : "Thêm thuộc tính"}
      cancelText="Hủy"
      confirmLoading={submitting}
      maskClosable={!submitting}
      destroyOnClose
      centered
      width={480}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleModalOk}
        requiredMark="optional"
      >
        <Form.Item
          name="name"
          label="Tên thuộc tính"
          rules={[
            { required: true, message: "Vui lòng nhập tên thuộc tính!" },
            {
              validator: (_, value) =>
                value && !value.trim()
                  ? Promise.reject(new Error("Không được chỉ gồm khoảng trắng!"))
                  : Promise.resolve(),
            },
            { max: 120, message: "Tên thuộc tính tối đa 120 ký tự!" },
          ]}
          className="!mb-1"
        >
          <Input
            prefix={<TagsOutlined className="text-[#94A3B8]" />}
            placeholder="Ví dụ: Polyester, Chống thấm, Co giãn 4 chiều..."
            maxLength={120}
            autoFocus
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ProductAttributesModal;
