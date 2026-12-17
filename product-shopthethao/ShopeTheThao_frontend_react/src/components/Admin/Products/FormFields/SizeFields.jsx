import React from "react";
import { Form, Input, InputNumber, Select, Button, Row, Col } from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";

const vndFormatter = (value) =>
  `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vndParser = (value) => (value ? value.replace(/\./g, "").replace(/[^\d]/g, "") : "");

const SizeFields = ({
  form,
  sizes = [],
  colors = [],
  handleSizeChange,
  handleSizeQuantityChange,
}) => (
  <Form.List name="sizes">
    {(fields, { add, remove }) => (
      <>
        {fields.map(({ key, name, ...restField }) => (
          <Row
            key={key}
            gutter={10}
            align="bottom"
            style={{
              marginBottom: 10,
              padding: "10px 10px 0",
              background: "#fafaf8",
              border: "1px solid #e6e4df",
              borderRadius: 6,
            }}
          >
            <Form.Item {...restField} name={[name, "id"]} hidden>
              <Input type="hidden" />
            </Form.Item>
            <Form.Item {...restField} name={[name, "sku"]} hidden>
              <Input type="hidden" />
            </Form.Item>

            <Col xs={12} sm={5}>
              <Form.Item
                {...restField}
                name={[name, "size"]}
                label="Kích cỡ"
                rules={[{ required: true, message: "Chọn size!" }]}
              >
                <Select
                  placeholder="Size"
                  options={(sizes || []).map((size) => ({
                    value: size.id,
                    label: size.name,
                  }))}
                  onChange={(value) => handleSizeChange(value, name)}
                />
              </Form.Item>
            </Col>

            <Col xs={12} sm={5}>
              <Form.Item {...restField} name={[name, "color"]} label="Màu sắc">
                <Select
                  allowClear
                  placeholder="Màu (tùy chọn)"
                  options={(colors || []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col xs={12} sm={4}>
              <Form.Item
                {...restField}
                name={[name, "quantity"]}
                label="Tồn kho"
                rules={[{ required: true, message: "Nhập SL!" }]}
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

            <Col xs={12} sm={4}>
              <Form.Item
                {...restField}
                name={[name, "price"]}
                label="Giá bán (₫)"
                rules={[
                  { required: true, message: "Nhập giá!" },
                  {
                    type: "number",
                    min: 1000,
                    message: "≥ 1.000₫",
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
                  placeholder="Giá bán"
                />
              </Form.Item>
            </Col>

            <Col xs={18} sm={4}>
              <Form.Item
                {...restField}
                name={[name, "compareAtPrice"]}
                label="Giá gốc (₫)"
              >
                <InputNumber
                  min={1000}
                  max={1000000000}
                  step={1000}
                  style={{ width: "100%" }}
                  formatter={vndFormatter}
                  parser={vndParser}
                  placeholder="Tùy chọn"
                />
              </Form.Item>
            </Col>

            <Col xs={6} sm={2} style={{ marginBottom: 24 }}>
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
                aria-label="Xóa biến thể"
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
              add({ quantity: 10, price: defaultPrice });
            }}
            icon={<PlusOutlined />}
            block
          >
            Thêm biến thể (Kích cỡ / Màu sắc / Đơn giá)
          </Button>
        </Form.Item>
      </>
    )}
  </Form.List>
);

export default SizeFields;
