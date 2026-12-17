import React from "react";
import { Modal, Form, Input, InputNumber, Button } from "antd";
import { CheckOutlined, RedoOutlined } from "@ant-design/icons";


const SizeModal = ({
  form,
  open,
  handleModalOk,
  handleResetForm,
  handleCancel,
  editSize,
}) => {
  return (
    <Modal
      title={
        <span>
          {editSize ? "✏️ Cập nhật kích thước" : "➕ Thêm kích thước mới"}
        </span>
      }
      open={open}
      footer={null}
      onCancel={handleCancel}
      width={520}
      className="custom-modal"
      centered
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="Tên kích thước"
          rules={[
            { required: true, message: "Vui lòng nhập tên kích thước!" },
            { min: 1, max: 50, message: "Tên kích thước từ 1-50 ký tự!" }
          ]}
        >
          <Input placeholder="Ví dụ: S, M, L, XL, XXL, 40, 41, 42, Freesize" />
        </Form.Item>

        <Form.Item
          name="sortOrder"
          label="Thứ tự hiển thị"
          initialValue={0}
          rules={[
            { type: "number", min: 0, max: 9999, message: "Thứ tự từ 0 đến 9999!" }
          ]}
        >
          <InputNumber
            min={0}
            max={9999}
            style={{ width: "100%" }}
            placeholder="Nhập thứ tự sắp xếp (ví dụ: 1, 2, 3...)"
          />
        </Form.Item>

        <div className="modal-footer">
          {!editSize && (
            <Button
              icon={<RedoOutlined />}
              onClick={handleResetForm}
              className="reset-button"
            >
              Làm mới
            </Button>
          )}
          <Button
            icon={<CheckOutlined />}
            type="primary"
            onClick={handleModalOk}
            className="submit-button"
          >
            {editSize ? "Cập nhật" : "Thêm mới"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
};

export default SizeModal;
