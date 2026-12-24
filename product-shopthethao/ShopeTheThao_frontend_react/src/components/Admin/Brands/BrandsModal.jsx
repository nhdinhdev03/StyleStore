import React from "react";
import { Modal, Form, Input, Row, Col } from "components/ui/shadcn";
import { Tag as TagOutlined, Phone as PhoneOutlined, Mail as MailOutlined, Home as HomeOutlined } from "lucide-react";
import { Award, Pencil } from "lucide-react";
import AdminModalTitle from "components/Admin/common/AdminModalTitle";

const BrandsModal = ({
  open,
  editBrand,
  form,
  handleModalOk,
  handleModalCancel,
  submitting = false,
}) => {
  return (
    <Modal
      title={
        <AdminModalTitle
          icon={editBrand ? Pencil : Award}
          tone={editBrand ? "edit" : "primary"}
          title={editBrand ? "Cập nhật thương hiệu" : "Thêm thương hiệu mới"}
          subtitle={
            editBrand
              ? `Đang chỉnh sửa #${editBrand.id} · ${editBrand.name || ""}`
              : "Đồng bộ hiển thị trên bộ lọc cửa hàng & kho hàng"
          }
        />
      }
      open={open}
      onOk={handleModalOk}
      onCancel={submitting ? undefined : handleModalCancel}
      okText={editBrand ? "Lưu thay đổi" : "Thêm thương hiệu"}
      cancelText="Hủy"
      confirmLoading={submitting}
      maskClosable={!submitting}
      destroyOnClose
      centered
      width={580}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleModalOk}
        requiredMark="optional"
      >
        <Form.Item
          name="name"
          label="Tên thương hiệu"
          rules={[
            { required: true, message: "Vui lòng nhập tên thương hiệu!" },
            { max: 200, message: "Tên thương hiệu tối đa 200 ký tự!" },
          ]}
        >
          <Input
            prefix={<TagOutlined className="text-[#94A3B8]" />}
            placeholder="Ví dụ: Nike, Adidas, Asics..."
            maxLength={200}
            autoFocus
          />
        </Form.Item>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="phoneNumber"
              label="Số điện thoại liên hệ"
              getValueFromEvent={(e) => e.target.value.replace(/\s+/g, "")}
              rules={[
                { required: true, message: "Vui lòng nhập số điện thoại!" },
                {
                  pattern: /^[0-9+]{8,15}$/,
                  message: "Gồm 8–15 chữ số hoặc dấu +!",
                },
              ]}
            >
              <Input
                prefix={<PhoneOutlined className="text-[#94A3B8]" />}
                placeholder="Ví dụ: 0901234580"
                maxLength={15}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="email"
              label="Email đối tác"
              rules={[
                { required: true, message: "Vui lòng nhập email!" },
                { type: "email", message: "Định dạng email không hợp lệ!" },
              ]}
            >
              <Input
                prefix={<MailOutlined className="text-[#94A3B8]" />}
                placeholder="partner@brand.com"
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="address"
          label="Quốc gia / Trụ sở"
          rules={[
            { required: true, message: "Vui lòng nhập địa chỉ hoặc quốc gia!" },
            { max: 255, message: "Tối đa 255 ký tự!" },
          ]}
          className="!mb-1"
        >
          <Input
            prefix={<HomeOutlined className="text-[#94A3B8]" />}
            placeholder="Ví dụ: Hoa Kỳ (USA), Đức, Nhật Bản..."
            maxLength={255}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default BrandsModal;
