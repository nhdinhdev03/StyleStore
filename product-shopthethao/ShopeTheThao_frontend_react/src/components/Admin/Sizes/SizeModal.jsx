import React from "react";
import { Modal, Form, Input, InputNumber } from "components/ui/shadcn";
import { Ruler, Pencil } from "lucide-react";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";

const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Freesize", "38", "39", "40", "41", "42", "43", "44"];

const SizeModal = ({
  form,
  open,
  handleModalOk,
  handleCancel,
  editSize,
  submitting = false,
}) => {
  return (
    <Modal
      title={
        <AdminModalTitle
          icon={editSize ? Pencil : Ruler}
          tone={editSize ? "edit" : "primary"}
          title={editSize ? "Cập nhật kích thước" : "Thêm kích thước mới"}
          subtitle={
            editSize
              ? `Đang chỉnh sửa #${editSize.id}`
              : "Chọn nhanh gợi ý hoặc nhập kích cỡ tùy chỉnh"
          }
        />
      }
      open={open}
      onOk={handleModalOk}
      onCancel={submitting ? undefined : handleCancel}
      okText={editSize ? "Lưu thay đổi" : "Thêm kích thước"}
      cancelText="Hủy"
      confirmLoading={submitting}
      maskClosable={!submitting}
      destroyOnClose
      width={540}
      centered
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleModalOk}
        requiredMark={false}
      >
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-3 items-start">
          <Form.Item
            name="name"
            label={
              <span>
                Tên kích thước <span className="text-[#DC2626]">*</span>
              </span>
            }
            rules={[
              { required: true, message: "Vui lòng nhập tên kích thước!" },
              {
                validator: (_, value) =>
                  value && !value.trim()
                    ? Promise.reject(new Error("Không được chỉ gồm khoảng trắng!"))
                    : Promise.resolve(),
              },
              { min: 1, max: 50, message: "Tên kích thước từ 1–50 ký tự!" },
            ]}
            className="!mb-0"
          >
            <Input
              placeholder="Ví dụ: S, M, L, XL, 42, Freesize"
              maxLength={50}
              autoFocus
            />
          </Form.Item>

          <Form.Item
            name="sortOrder"
            label="Thứ tự hiển thị"
            initialValue={0}
            rules={[
              { type: "number", min: 0, max: 9999, message: "Từ 0 đến 9999!" },
            ]}
            className="!mb-0"
          >
            <InputNumber
              min={0}
              max={9999}
              style={{ width: "100%" }}
              placeholder="0, 1, 2..."
            />
          </Form.Item>
        </div>

        {!editSize && (
          <div className="mt-4 p-3 rounded-xl bg-[#fafafa] border border-[#e4e4e7]">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#71717a] mb-2">
              Gợi ý chọn nhanh
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SIZES.map((preset, idx) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    form.setFieldsValue({
                      name: preset,
                      sortOrder: (idx + 1) * 10,
                    })
                  }
                  className="px-2.5 py-1 rounded-md text-[12px] font-mono font-semibold bg-white border border-[#e4e4e7] text-[#09090b] hover:bg-[#18181b] hover:text-white hover:border-[#18181b] transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}
      </Form>
    </Modal>
  );
};

export default SizeModal;
