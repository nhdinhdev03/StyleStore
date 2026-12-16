import React from "react";
import { Form, InputNumber, Select, Button, Row, Col } from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";

const vndFormatter = (value) =>
  `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vndParser = (value) => (value ? value.replace(/\./g, "").replace(/[^\d]/g, "") : "");

const SizeFields = ({ form, sizes, handleSizeChange, handleSizeQuantityChange }) => (
  <Form.List name="sizes">
    {(fields, { add, remove }) => (
      <>
        {fields.map(({ key, name, ...restField }) => (
          <Row key={key} gutter={12} align="bottom" style={{ marginBottom: 8 }}>
            <Col xs={24} sm={8}>
              <Form.Item
                {...restField}
                name={[name, "size"]}
                label="Kích cỡ"
                rules={[{ required: true, message: "Chọn kích cỡ!" }]}
              >
                <Select
                  placeholder="Chọn size"
                  options={(sizes || []).map((size) => ({
                    value: size.id,
                    label: size.name,
                  }))}
                  onChange={(value) => handleSizeChange(value, name)}
                />
              </Form.Item>
            </Col>

            <Col xs={12} sm={6}>
              <Form.Item
                {...restField}
                name={[name, "quantity"]}
                label="Số lượng"
                rules={[{ required: true, message: "Nhập số lượng!" }]}
              >
                <InputNumber
                  min={0}
                  style={{ width: "100%" }}
                  onChange={(val) => {
                    const safeVal = Math.max(0, Number(val) || 0);
                    handleSizeQuantityChange(safeVal, name);
                  }}
                />
              </Form.Item>
            </Col>

            <Col xs={12} sm={8}>
              <Form.Item
                {...restField}
                name={[name, "price"]}
                label="Giá bán theo size (₫)"
                rules={[
                  { required: true, message: "Nhập giá bán!" },
                  {
                    type: "number",
                    min: 1000,
                    message: "Tối thiểu 1.000₫",
                  },
                ]}
              >
                <InputNumber
                  min={1000}
                  max={1000000000}
                  step={1000}
                  style={{ width: "100%" }}
                  formatter={vndFormatter}
                  parser={vndParser}
                  placeholder="Đồng bộ theo giá gốc"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={2} style={{ marginBottom: 24 }}>
              <Button
                danger
                onClick={() => {
                  remove(name);
                  setTimeout(() => {
                    const nextSizes = form?.getFieldValue("sizes") || [];
                    const sum = nextSizes.reduce(
                      (acc, s) => acc + Math.max(0, Number(s?.quantity || 0)),
                      0
                    );
                    form?.setFieldsValue({ totalQuantity: sum });
                  }, 0);
                }}
                icon={<MinusCircleOutlined />}
                aria-label="Xóa kích cỡ"
                block
              />
            </Col>
          </Row>
        ))}
        <Form.Item>
          <Button
            type="dashed"
            onClick={() => {
              const defaultPrice = Number(form?.getFieldValue("price")) || undefined;
              add({ quantity: 1, price: defaultPrice });
            }}
            icon={<PlusOutlined />}
            block
          >
            Thêm biến thể kích cỡ
          </Button>
        </Form.Item>
      </>
    )}
  </Form.List>
);

export default SizeFields;
