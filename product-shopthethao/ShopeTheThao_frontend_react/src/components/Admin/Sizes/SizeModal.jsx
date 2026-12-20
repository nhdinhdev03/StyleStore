import React from "react";
import { Modal, Form, Input, InputNumber, Row, Col } from "antd";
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
      width={500}
      centered
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleModalOk}
        requiredMark="optional"
      >
        <Row gutter={12}>
          <Col xs={24} sm={14}>
            <Form.Item
              name="name"
              label="Tên kích thước"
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
            >
              <Input
                placeholder="Ví dụ: S, M, L, XL, 42, Freesize"
                maxLength={50}
                autoFocus
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={10}>
            <Form.Item
              name="sortOrder"
              label="Thứ tự hiển thị"
              initialValue={0}
              rules={[
                { type: "number", min: 0, max: 9999, message: "Từ 0 đến 9999!" },
              ]}
            >
              <InputNumber
                min={0}
                max={9999}
                style={{ width: "100%" }}
                placeholder="1, 2, 3..."
              />
            </Form.Item>
          </Col>
        </Row>

        {!editSize && (
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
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
                  className="px-2.5 py-1 rounded-md text-[12px] font-mono font-semibold bg-white border border-[#CBD5E1] text-[#0B1324] hover:bg-[#0B1324] hover:text-white hover:border-[#0B1324] transition-colors cursor-pointer"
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
