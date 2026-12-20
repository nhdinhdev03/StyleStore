import React, { useMemo } from "react";
import { Form, Select, DatePicker, Input, InputNumber, Button, Row, Col, Divider, Tooltip } from "antd";
import { Plus, Trash2 } from "lucide-react";
import dayjs from "dayjs";
import { formatVND } from "context/ShopContext";
import { matchesVietnamese } from "utils/vietnameseSearch";

import { vndFormatter, vndParser } from "utils/formatters";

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
            productName: p.name,
            sizeLabel,
            colorName: ps.color?.name || "",
            colorHex: ps.color?.hexCode || null,
            sku: ps.sku || "",
            stock: Number(ps.quantity ?? 0),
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
      <Row gutter={[16, 0]}>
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
              filterOption={(input, option) =>
                matchesVietnamese(input, option?.label)
              }
              options={suppliers.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={10} md={6}>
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

        <Col xs={24} sm={14} md={9}>
          <Form.Item label="Ghi chú chứng từ" name="note">
            <Input placeholder="Ví dụ: Nhập bổ sung lô hàng mùa giải mới..." maxLength={255} />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" style={{ margin: "4px 0 14px", fontSize: 13 }}>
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
              const deleteDisabled = fields.length <= 1;

              return (
                <Row
                  gutter={[12, 0]}
                  key={key}
                  align="bottom"
                  style={{
                    background: "#fafaf8",
                    border: "1px solid #e6e4df",
                    borderRadius: 8,
                    padding: "12px 12px 0",
                    marginBottom: 10,
                  }}
                >
                  <Form.Item {...restField} name={[name, "productId"]} hidden>
                    <Input type="hidden" />
                  </Form.Item>

                  <Col xs={24} lg={10}>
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
                        filterOption={(input, option) =>
                          matchesVietnamese(input, option?.label)
                        }
                        onChange={(val) => handleSelectVariant(val, name)}
                        options={variantOptions.map((opt) => ({
                          value: opt.variantId,
                          label: opt.label,
                          meta: opt,
                          disabled:
                            selectedVariantIds.has(opt.variantId) &&
                            rowItem.variantId !== opt.variantId,
                        }))}
                        optionRender={(option) => {
                          const m = option.data?.meta;
                          if (!m) return option.label;
                          return (
                            <div className="flex items-center justify-between gap-2 py-0.5 min-w-0">
                              <div className="min-w-0">
                                <div className="text-[12.5px] font-semibold text-[#0B1324] truncate">
                                  {m.productName}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                                  <span>Size {m.sizeLabel}</span>
                                  {m.colorName && (
                                    <span className="inline-flex items-center gap-1">
                                      {m.colorHex && (
                                        <span
                                          className="w-2.5 h-2.5 rounded-full border border-black/20"
                                          style={{ backgroundColor: m.colorHex }}
                                        />
                                      )}
                                      {m.colorName}
                                    </span>
                                  )}
                                  {m.sku && <span className="font-mono">({m.sku})</span>}
                                </div>
                              </div>
                              <span
                                className={`text-[10.5px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                  m.stock <= 0
                                    ? "bg-[#FEF2F2] text-[#B91C1C]"
                                    : m.stock <= 10
                                    ? "bg-[#FFFBEB] text-[#B45309]"
                                    : "bg-[#ECFDF5] text-[#047857]"
                                }`}
                              >
                                Tồn {m.stock}
                              </span>
                            </div>
                          );
                        }}
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={12} sm={6} lg={3}>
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

                  <Col xs={12} sm={9} lg={5}>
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

                  <Col xs={18} sm={7} lg={4}>
                    <Form.Item label="Thành tiền">
                      <div
                        style={{
                          minHeight: 38,
                          display: "flex",
                          alignItems: "center",
                          fontFamily: "var(--ss-font-mono, monospace)",
                          fontWeight: 700,
                          color: "#141413",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatVND(rowSubtotal)}
                      </div>
                    </Form.Item>
                  </Col>

                  <Col xs={6} sm={2} lg={2} style={{ display: "flex", justifyContent: "flex-end" }}>
                    <Form.Item label=" ">
                      <Tooltip
                        title={
                          deleteDisabled
                            ? "Phiếu nhập phải có ít nhất 1 dòng biến thể"
                            : "Xóa dòng sản phẩm"
                        }
                      >
                        <button
                          type="button"
                          className="ss-action-btn ss-action-btn--danger"
                          disabled={deleteDisabled}
                          onClick={() => remove(name)}
                          aria-label="Xóa dòng sản phẩm"
                          style={{
                            width: 38,
                            height: 38,
                            opacity: deleteDisabled ? 0.45 : 1,
                            cursor: deleteDisabled ? "not-allowed" : "pointer",
                          }}
                        >
                          <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </Tooltip>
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
                icon={<Plus size={15} strokeWidth={2} />}
              >
                Thêm dòng biến thể
              </Button>

              <div
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  background: "#141413",
                  color: "#ffffff",
                  fontSize: 13,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px 16px",
                }}
              >
                <span>
                  Tổng SL: <strong className="tabular-nums">{totalPreviewQty}</strong>
                </span>
                <span>
                  Tổng giá trị:{" "}
                  <strong
                    className="tabular-nums"
                    style={{ fontFamily: "var(--ss-font-mono, monospace)", color: "#ff7a59" }}
                  >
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
