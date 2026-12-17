import React from "react";
import { Form, Input, InputNumber, Select, Row, Col, Upload, Button } from "antd";
import { StarFilled, StarOutlined } from "@ant-design/icons";
import SizeFields from "./FormFields/SizeFields";

const vndFormatter = (value) =>
  `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const vndParser = (value) => (value ? value.replace(/\./g, "").replace(/[^\d]/g, "") : "");

const ProductForm = ({ 
  form, 
  categories, 
  brands = [],
  colors = [],
  sizes, 
  totalQuantity, 
  FileList, 
  handleUploadChange,
  handleSetPrimaryImage,
  handleImageColorChange,
  handlePreviewImage,
  handleSizeChange, 
  handleSizeQuantityChange,
  handleFormValuesChange 
}) => {
  return (
    <Form 
      form={form} 
      layout="vertical"
      onValuesChange={handleFormValuesChange}
    >
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="name"
            label="Tên sản phẩm"
            rules={[
              { required: true, message: "Vui lòng nhập tên sản phẩm!" },
            ]}
          >
            <Input placeholder="Nhập tên sản phẩm" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="description"
            label="Mô tả sản phẩm"
            rules={[
              {
                required: true,
                message: "Vui lòng nhập mô tả sản phẩm!",
              },
            ]}
          >
            <Input.TextArea rows={2} placeholder="Nhập mô tả sản phẩm" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Form.Item
            name="categorie"
            label="Danh mục"
            rules={[
              { required: true, message: "Vui lòng chọn danh mục" },
            ]}
          >
            <Select
              style={{ width: "100%" }}
              showSearch
              placeholder="Chọn danh mục"
              optionFilterProp="label"
              options={categories?.map((categorie) => ({
                value: categorie.id,
                label: categorie.name,
              }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item name="brand" label="Thương hiệu">
            <Select
              style={{ width: "100%" }}
              showSearch
              allowClear
              placeholder="Chọn thương hiệu"
              optionFilterProp="label"
              options={brands?.map((b) => ({
                value: b.id,
                label: b.name,
              }))}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Form.Item name="totalQuantity" label="Tổng số lượng tồn kho">
            <Input value={totalQuantity} disabled />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            name="productStatus"
            label="Trạng thái xuất bản"
            initialValue="ACTIVE"
          >
            <Select
              options={[
                { value: "ACTIVE", label: "Đang kinh doanh (ACTIVE)" },
                { value: "DRAFT", label: "Bản nháp (DRAFT)" },
                { value: "ARCHIVED", label: "Lưu trữ (ARCHIVED)" },
              ]}
            />
          </Form.Item>
        </Col>
      </Row>

      {/* Upload ảnh + Phân vai trò hiển thị ngoài cửa hàng */}
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            label="Hình ảnh sản phẩm (Tối đa 10 ảnh — có thể gắn từng ảnh theo Màu sắc)"
            name="images"
            extra="Ảnh Vị trí #1 hiển thị mặc định bên ngoài. Gắn Màu sắc cho từng ảnh để khi khách chọn size & màu trên cửa hàng, ảnh sẽ tự động chuyển đúng màu sản phẩm đó."
            rules={[
              {
                validator: () =>
                  Array.isArray(FileList) && FileList.length > 0
                    ? Promise.resolve()
                    : Promise.reject(new Error("Vui lòng tải lên ít nhất một hình ảnh!")),
              },
            ]}
          >
            <Upload
              beforeUpload={() => false}
              accept=".png, .jpg, .jpeg, .webp"
              listType="picture-card"
              fileList={FileList}
              onChange={handleUploadChange}
              onPreview={handlePreviewImage}
              multiple
            >
              {FileList.length < 10 && "+ Upload"}
            </Upload>
          </Form.Item>

          {Array.isArray(FileList) && FileList.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginTop: -8,
                marginBottom: 16,
                padding: "10px 12px",
                background: "#fafaf8",
                border: "1px solid #e6e4df",
                borderRadius: 6,
              }}
            >
              {FileList.map((file, idx) => {
                const thumbSrc = file.url || file.preview || "";
                const isCover = idx === 0;
                const isHover = idx === 1;
                return (
                  <div
                    key={file.uid || idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 10px",
                      borderRadius: 6,
                      background: "#ffffff",
                      border: isCover ? "1.5px solid #b83b23" : "1px solid #e5e7eb",
                    }}
                  >
                    {thumbSrc && (
                      <img
                        src={thumbSrc}
                        alt={`Ảnh ${idx + 1}`}
                        style={{
                          width: 40,
                          height: 40,
                          objectFit: "cover",
                          borderRadius: 4,
                        }}
                      />
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: isCover ? "#b83b23" : "#18181b" }}>
                        {isCover ? (
                          <>
                            <StarFilled style={{ color: "#b83b23", marginRight: 4 }} />
                            Ảnh #1 · Hiển thị bên ngoài
                          </>
                        ) : isHover ? (
                          "Ảnh #2 · Hiển thị khi Hover"
                        ) : (
                          `Ảnh #${idx + 1} · Gallery chi tiết`
                        )}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <Select
                          size="small"
                          allowClear
                          placeholder="Màu chung"
                          value={file.colorId ?? undefined}
                          onChange={(val) => handleImageColorChange?.(idx, val)}
                          style={{ width: 128 }}
                          options={(colors || []).map((c) => ({
                            value: c.id,
                            label: c.name,
                          }))}
                        />
                        {!isCover && handleSetPrimaryImage && (
                          <Button
                            type="link"
                            size="small"
                            icon={<StarOutlined />}
                            onClick={() => handleSetPrimaryImage(idx)}
                            style={{ padding: 0, height: "auto", fontSize: 11 }}
                          >
                            Đặt ảnh bìa
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="price"
            label="Giá bán gốc / mặc định (₫)"
            extra="Khi thêm kích cỡ mới, giá này sẽ tự động điền sẵn. Giá hiển thị trên cửa hàng luôn đồng bộ theo mức giá thấp nhất của các kích cỡ."
            rules={[
              { required: true, message: "Vui lòng nhập giá sản phẩm!" },
              {
                validator: (_, value) => {
                  const num = Number(value);
                  if (!num || isNaN(num) || num < 1000) {
                    return Promise.reject(
                      new Error("Giá sản phẩm không thể nhỏ hơn 1.000₫!")
                    );
                  }
                  if (num > 1000000000) {
                    return Promise.reject(
                      new Error("Giá sản phẩm không thể vượt quá 1.000.000.000₫!")
                    );
                  }
                  return Promise.resolve();
                },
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
              placeholder="Nhập giá bán (₫)"
            />
          </Form.Item>
        </Col>
      </Row>

      <SizeFields
        form={form}
        sizes={sizes}
        colors={colors}
        handleSizeChange={handleSizeChange}
        handleSizeQuantityChange={handleSizeQuantityChange}
      />
    </Form>
  );
};

export default ProductForm;
