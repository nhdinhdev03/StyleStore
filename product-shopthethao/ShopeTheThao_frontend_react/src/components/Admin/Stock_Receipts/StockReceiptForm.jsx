import React from "react";
import { Form, Select, DatePicker, InputNumber, Button, Row, Col, Divider } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import dayjs from "dayjs";
import { formatVND } from "context/ShopContext";

const vndFormatter = (value) =>
  `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vndParser = (value) => (value ? value.replace(/\./g, "").replace(/[^\d]/g, "") : "");

const StockReceiptForm = ({ form, suppliers = [], brands = [], products = [] }) => {
  const watchedProducts = Form.useWatch("receiptProducts", form) || [];

  const totalPreviewQty = watchedProducts.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0),
    0
  );
  const totalPreviewAmount = watchedProducts.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.price) || 0),
    0
  );

  const handleSelectProduct = (selectedProductId, rowIndex) => {
    const matched = products.find((p) => Number(p.id) === Number(selectedProductId));
    if (!matched) return;
    const currentLines = form.getFieldValue("receiptProducts") || [];
    const currentRow = currentLines[rowIndex] || {};
    if (!currentRow.price || Number(currentRow.price) <= 0) {
      const nextLines = currentLines.map((row, idx) =>
        idx === rowIndex
          ? {
              ...row,
              productId: selectedProductId,
              quantity: Number(row?.quantity) > 0 ? row.quantity : 10,
              price: Number(matched.price) > 0 ? Number(matched.price) : undefined,
            }
          : row
      );
      form.setFieldsValue({ receiptProducts: nextLines });
    }
  };

  const selectedProductIds = new Set(
    watchedProducts.map((item) => item?.productId).filter(Boolean)
  );

  return (
    <Form form={form} layout="vertical">
      <Row gutter={16}>
        <Col xs={24} md={9}>
          <Form.Item
            label="Nhà cung cấp"
            name="supplierId"
            rules={[{ required: true, message: "Vui lòng chọn nhà cung cấp!" }]}
          >
            <Select
              showSearch
              placeholder="Chọn nhà cung cấp"
              optionFilterProp="label"
              options={suppliers.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={8}>
          <Form.Item
            label="Thương hiệu"
            name="brandId"
            rules={[{ required: true, message: "Vui lòng chọn thương hiệu!" }]}
          >
            <Select
              showSearch
              placeholder="Chọn thương hiệu"
              optionFilterProp="label"
              options={brands.map((b) => ({
                value: b.id,
                label: b.name,
              }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={7}>
          <Form.Item
            label="Ngày nhập kho"
            name="orderDate"
            rules={[{ required: true, message: "Vui lòng chọn ngày nhập kho!" }]}
          >
            <DatePicker
              style={{ width: "100%" }}
              format="DD/MM/YYYY"
              disabledDate={(current) => current && current.isAfter(dayjs().endOf("day"))}
            />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" style={{ margin: "8px 0 16px" }}>
        Danh sách sản phẩm nhập kho
      </Divider>

      <Form.List
        name="receiptProducts"
        initialValue={[{ quantity: 10 }]}
        rules={[
          {
            validator: async (_, fields) => {
              if (!fields || fields.length < 1) {
                return Promise.reject(new Error("Phiếu nhập phải có ít nhất 1 sản phẩm!"));
              }
            },
          },
        ]}
      >
        {(fields, { add, remove }, { errors }) => (
          <>
            {fields.map(({ key, name, ...restField }) => {
              const rowItem = watchedProducts[name] || {};
              const rowSubtotal =
                (Number(rowItem.quantity) || 0) * (Number(rowItem.price) || 0);

              return (
                <Row
                  gutter={12}
                  key={key}
                  align="middle"
                  style={{
                    background: "#fafaf8",
                    border: "1px solid #e6e4df",
                    borderRadius: 6,
                    padding: "12px 12px 0",
                    marginBottom: 10,
                  }}
                >
                  <Col xs={24} md={9}>
                    <Form.Item
                      {...restField}
                      label="Sản phẩm"
                      name={[name, "productId"]}
                      rules={[{ required: true, message: "Chọn sản phẩm!" }]}
                    >
                      <Select
                        showSearch
                        placeholder="Tìm và chọn sản phẩm"
                        optionFilterProp="label"
                        onChange={(val) => handleSelectProduct(val, name)}
                        options={products.map((product) => ({
                          value: product.id,
                          label: `${product.name} (${formatVND(product.price)})`,
                          disabled:
                            selectedProductIds.has(product.id) &&
                            rowItem.productId !== product.id,
                        }))}
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={12} md={4}>
                    <Form.Item
                      {...restField}
                      label="Số lượng"
                      name={[name, "quantity"]}
                      rules={[
                        { required: true, message: "Nhập SL!" },
                        { type: "number", min: 1, message: "SL ≥ 1" },
                      ]}
                    >
                      <InputNumber min={1} max={100000} style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>

                  <Col xs={12} md={5}>
                    <Form.Item
                      {...restField}
                      label="Đơn giá nhập (₫)"
                      name={[name, "price"]}
                      rules={[
                        { required: true, message: "Nhập đơn giá!" },
                        { type: "number", min: 1000, message: "Giá ≥ 1.000₫" },
                      ]}
                    >
                      <InputNumber
                        min={1000}
                        max={1000000000}
                        step={1000}
                        style={{ width: "100%" }}
                        formatter={vndFormatter}
                        parser={vndParser}
                        placeholder="Nhập giá (₫)"
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={18} md={4}>
                    <Form.Item label="Thành tiền">
                      <div
                        style={{
                          minHeight: 32,
                          display: "flex",
                          alignItems: "center",
                          fontFamily: "var(--ss-font-mono, monospace)",
                          fontWeight: 700,
                          color: "#111",
                        }}
                      >
                        {formatVND(rowSubtotal)}
                      </div>
                    </Form.Item>
                  </Col>

                  <Col xs={6} md={2} style={{ textAlign: "right" }}>
                    <Form.Item label=" ">
                      <Button
                        danger
                        disabled={fields.length <= 1}
                        onClick={() => remove(name)}
                        icon={<FontAwesomeIcon icon={faTrashAlt} />}
                        aria-label="Xóa dòng sản phẩm"
                      />
                    </Form.Item>
                  </Col>
                </Row>
              );
            })}

            <Form.ErrorList errors={errors} />

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginTop: 8,
              }}
            >
              <Button
                type="dashed"
                onClick={() => add({ quantity: 10 })}
                icon={<FontAwesomeIcon icon={faPlus} />}
              >
                Thêm dòng sản phẩm
              </Button>

              <div
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "#111111",
                  color: "#ffffff",
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <span>
                  Tổng SL: <strong>{totalPreviewQty}</strong>
                </span>
                <span>
                  Tổng giá trị:{" "}
                  <strong style={{ fontFamily: "var(--ss-font-mono, monospace)", color: "#ff7a59" }}>
                    {formatVND(totalPreviewAmount)}
                  </strong>
                </span>
              </div>
            </div>
          </>
        )}
      </Form.List>
    </Form>
  );
};

export default StockReceiptForm;
