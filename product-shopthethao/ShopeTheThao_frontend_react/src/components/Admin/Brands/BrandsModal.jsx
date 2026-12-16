import React from "react";
import { Modal, Form, Input } from "antd";
import {
  TagOutlined,
  PhoneOutlined,
  MailOutlined,
  HomeOutlined,
} from "@ant-design/icons";
import styles from "pages/Admin/modalStyles.module.scss";

const BrandsModal = ({
  open,
  editBrand,
  form,
  handleModalOk,
  handleModalCancel,
}) => {
  return (
    <Modal
      title={
        <div className={styles.modalTitle}>
          {editBrand ? "Cập nhật thương hiệu" : "Thêm thương hiệu mới"}
        </div>
      }
      open={open}
      onOk={handleModalOk}
      onCancel={handleModalCancel}
      okText={editBrand ? "Lưu thay đổi" : "Thêm thương hiệu"}
      cancelText="Hủy"
      centered
      className={styles.modalWidth}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="Tên thương hiệu"
          rules={[
            { required: true, message: "Vui lòng nhập tên thương hiệu!" },
            { max: 200, message: "Tên thương hiệu tối đa 200 ký tự!" },
          ]}
        >
          <Input prefix={<TagOutlined />} placeholder="Ví dụ: Nike, Adidas, Asics..." />
        </Form.Item>

        <Form.Item
          name="phoneNumber"
          label="Số điện thoại liên hệ"
          rules={[
            { required: true, message: "Vui lòng nhập số điện thoại!" },
            {
              pattern: /^[0-9+]{8,15}$/,
              message: "Số điện thoại gồm 8–15 chữ số (không khoảng trắng)!",
            },
          ]}
        >
          <Input prefix={<PhoneOutlined />} placeholder="Ví dụ: 0901234580" maxLength={15} />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email đối tác"
          rules={[
            { required: true, message: "Vui lòng nhập email!" },
            { type: "email", message: "Định dạng email không hợp lệ!" },
          ]}
        >
          <Input prefix={<MailOutlined />} placeholder="partner@brand.com" />
        </Form.Item>

        <Form.Item
          name="address"
          label="Quốc gia / Trụ sở"
          rules={[{ required: true, message: "Vui lòng nhập địa chỉ hoặc quốc gia!" }]}
        >
          <Input prefix={<HomeOutlined />} placeholder="Ví dụ: Hoa Kỳ (USA), Đức, Nhật Bản..." />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default BrandsModal;