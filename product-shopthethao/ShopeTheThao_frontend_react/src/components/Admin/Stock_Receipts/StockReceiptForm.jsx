import React, { useMemo } from "react";
import { Form, Select, DatePicker, Input, InputNumber, Button, Row, Col, Divider } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import dayjs from "dayjs";
import { formatVND } from "context/ShopContext";

const vndFormatter = (value) =>
  `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vndParser = (value) => (value ? value.replace(/\./g, "").replace(/[^\d]/g, "") : "");

const StockReceiptForm = ({ form, suppliers = [], products = [] }) => {
  const watchedProducts = Form.useWatch("receiptProducts", form) || [];

  const variantOptions = useMemo(() => {
    const list = [];
    (products || []).forEach((p) => {
      if (Array.isArray(p.sizes) && p.sizes.length > 0) {
        p.sizes.forEach((ps) => {
          const sizeLabel = ps.size?.name || "Mặc định";
          const colorLabel = ps.color?.name ? ` · ${ps.color.name}` : "";
          const skuLabel = ps.sku ? ` (${ps.sku})` : "";
          list.push({
            variantId: ps.id,
            productId: p.id,
            defaultPrice: Number(ps.price || p.price || 0),
            label: `${p.name} — Size ${sizeLabel}${colorLabel}${skuLabel} · Tồn: ${ps.quantity ?? 0}`,
          });
        });
      }
    });
    return list;
  }, [products]);

  const totalPreviewQty = watchedProducts.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0),
    0
  );
  const totalPreviewAmount = watchedProducts.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.price) || 0),
    0
  );

  const handleSelectVariant = (selectedVariantId, rowIndex) => {
    const matched = variantOptions.find(
      (v) => Number(v.variantId) === Number(selectedVariantId)
    );
    if (!matched) return;
    const currentLines = form.getFieldValue("receiptProducts") || [];
    const currentRow = currentLines[rowIndex] || {};
    const nextLines = currentLines.map((row, idx) =>
      idx === rowIndex
        ? {
            ...row,
            variantId: selectedVariantId,
            productId: matched.productId,
            quantity: Number(row?.quantity) > 0 ? row.quantity : 10,
            price:
              Number(currentRow?.price) > 0
                ? currentRow.price
                : matched.defaultPrice > 0
                ? Math.round(matched.defaultPrice * 0.7)
                : undefined,
          }
        : row
    );
    form.setFieldsValue({ receiptProducts: nextLines });
  };

  const selectedVariantIds = new Set(
    watchedProducts.map((item) => item?.variantId).filter(Boolean)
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

        <Col xs={24} md={6}>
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

        <Col xs={24} md={9}>
          <Form.Item label="Ghi chú chứng từ" name="note">
            <Input placeholder="Ví dụ: Nhập bổ sung lô hàng mùa giải mới..." maxLength={255} />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" style={{ margin: "8px 0 16px" }}>
        Danh sách biến thể SKU nhập kho (Tự động cộng tồn kho)
      </Divider>

      <Form.List
        name="receiptProducts"
        initialValue={[{ quantity: 10 }]}
        rules={[
          {
            validator: async (_, fields) => {
              if (!fields || fields.length < 1) {
                return Promise.reject(new Error("Phiếu nhập phải có ít nhất 1 biến thể sản phẩm!"));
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
                  <Form.Item {...restField} name={[name, "productId"]} hidden>
                    <Input type="hidden" />
                  </Form.Item>

                  <Col xs={24} md={9}>
                    <Form.Item
                      {...restField}
                      label="Biến thể sản phẩm (Size · Màu · SKU)"
                      name={[name, "variantId"]}
                      rules={[{ required: true, message: "Chọn biến thể SKU!" }]}
                    >
                      <Select
                        showSearch
                        placeholder="Tìm tên sản phẩm, size hoặc mã SKU"
                        optionFilterProp="label"
                        onChange={(val) => handleSelectVariant(val, name)}
                        options={variantOptions.map((opt) => ({
                          value: opt.variantId,
                          label: opt.label,
                          disabled:
                            selectedVariantIds.has(opt.variantId) &&
                            rowItem.variantId !== opt.variantId,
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
                Thêm dòng biến thể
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
