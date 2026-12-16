import React from "react";
import { Form, Input } from "antd";
import {
  HomeOutlined,
  MailOutlined,
  PhoneOutlined,
  ShopOutlined,
} from "@ant-design/icons";

const SupplierForm = ({ form }) => {
  return (
    <Form form={form} layout="vertical">
      <Form.Item
        name="name"
        label="Tên nhà cung cấp"
        rules={[
          { required: true, message: "Vui lòng nhập tên nhà cung cấp!" },
          { max: 200, message: "Tên nhà cung cấp tối đa 200 ký tự!" },
        ]}
      >
        <Input prefix={<ShopOutlined />} placeholder="Ví dụ: Công ty TNHH Thể Thao Việt" />
      </Form.Item>

      <Form.Item
        name="phoneNumber"
        label="Số điện thoại"
        rules={[
          { required: true, message: "Vui lòng nhập số điện thoại!" },
          {
            pattern: /^[0-9+]{8,15}$/,
            message: "Số điện thoại gồm 8–15 chữ số (không khoảng trắng)!",
          },
        ]}
      >
        <Input prefix={<PhoneOutlined />} placeholder="Ví dụ: 0901234570" maxLength={15} />
      </Form.Item>

      <Form.Item
        name="email"
        label="Email liên hệ"
        rules={[
          { required: true, message: "Vui lòng nhập email!" },
          { type: "email", message: "Định dạng email không hợp lệ!" },
        ]}
      >
        <Input prefix={<MailOutlined />} placeholder="contact@supplier.vn" />
      </Form.Item>

      <Form.Item
        name="address"
        label="Địa chỉ kho / trụ sở"
        rules={[{ required: true, message: "Vui lòng nhập địa chỉ nhà cung cấp!" }]}
      >
        <Input prefix={<HomeOutlined />} placeholder="Nhập địa chỉ nhà cung cấp" />
      </Form.Item>
    </Form>
  );
};

export default SupplierForm;
