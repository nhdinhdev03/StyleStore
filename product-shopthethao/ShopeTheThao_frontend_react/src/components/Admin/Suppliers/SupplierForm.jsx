import React from "react";
import { Form, Input, Row, Col } from "components/ui/shadcn";
import { Home as HomeOutlined, Mail as MailOutlined, Phone as PhoneOutlined, Store as ShopOutlined } from "lucide-react";

const SupplierForm = ({ form, onFinish }) => {
  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={onFinish}
      requiredMark="optional"
    >
      <Form.Item
        name="name"
        label="Tên nhà cung cấp"
        rules={[
          { required: true, message: "Vui lòng nhập tên nhà cung cấp!" },
          { max: 200, message: "Tên nhà cung cấp tối đa 200 ký tự!" },
        ]}
      >
        <Input
          prefix={<ShopOutlined className="text-[#94A3B8]" />}
          placeholder="Ví dụ: Công ty TNHH Thể Thao Việt"
          maxLength={200}
          autoFocus
        />
      </Form.Item>

      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item
            name="phoneNumber"
            label="Số điện thoại"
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
              placeholder="Ví dụ: 0901234570"
              maxLength={15}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            name="email"
            label="Email liên hệ"
            rules={[
              { required: true, message: "Vui lòng nhập email!" },
              { type: "email", message: "Định dạng email không hợp lệ!" },
            ]}
          >
            <Input
              prefix={<MailOutlined className="text-[#94A3B8]" />}
              placeholder="contact@supplier.vn"
            />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="address"
        label="Địa chỉ kho / trụ sở"
        rules={[
          { required: true, message: "Vui lòng nhập địa chỉ nhà cung cấp!" },
          { max: 255, message: "Tối đa 255 ký tự!" },
        ]}
        className="!mb-1"
      >
        <Input
          prefix={<HomeOutlined className="text-[#94A3B8]" />}
          placeholder="Nhập địa chỉ nhà cung cấp"
          maxLength={255}
        />
      </Form.Item>
    </Form>
  );
};

export default SupplierForm;
