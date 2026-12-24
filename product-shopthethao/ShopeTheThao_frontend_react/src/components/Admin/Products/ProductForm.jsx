import React, { useEffect, useMemo, useState } from "react";
import { Form, Input, InputNumber, Select, Row, Col, Upload, Button } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { Link2 as LinkOutlined, Star as StarOutlined } from "lucide-react";
import SizeFields from "./FormFields/SizeFields";
import uploadApi from "api/service/uploadApi";

import { vndFormatter, vndParser } from "utils/formatters";

const renderColorOptionLabel = (color) => (
  <span className="inline-flex items-center gap-2 min-w-0">
    <span
      className="w-3 h-3 rounded-full border border-black/20 shrink-0"
      style={{ backgroundColor: color?.hexCode || "#71717a" }}
      aria-hidden="true"
    />
    <span className="truncate">{color?.name || "Không tên"}</span>
  </span>
);

const ProductForm = ({
  form,
  categories,
  brands = [],
  colors = [],
  sizes,
  totalQuantity,
  FileList,
  handleUploadChange,
  handleAddImageFromUrl,
  handleSetPrimaryImage,
  handleImageColorChange,
  handlePreviewImage,
  handleSizeChange,
  handleSizeQuantityChange,
  handleFormValuesChange,
  initialColorFilter = null,
  highlightVariantId = null,
}) => {
  const [externalUrl, setExternalUrl] = useState("");
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [activeImageColorFilter, setActiveImageColorFilter] = useState(
    initialColorFilter ? String(initialColorFilter) : "ALL"
  );

  useEffect(() => {
    setActiveImageColorFilter(
      initialColorFilter ? String(initialColorFilter) : "ALL"
    );
  }, [initialColorFilter]);

  const colorLookup = useMemo(() => {
    const map = new Map();
    (colors || []).forEach((c) => {
      if (c?.id !== undefined && c?.id !== null) {
        map.set(String(c.id), c);
      }
    });
    return map;
  }, [colors]);

  const colorSelectOptions = useMemo(
    () =>
      (colors || []).map((c) => ({
        value: c.id,
        label: renderColorOptionLabel(c),
        searchLabel: c.name || "",
      })),
    [colors]
  );

  // Build quick filter counts for uploaded images by color
  const imageColorTabs = useMemo(() => {
    const list = Array.isArray(FileList) ? FileList : [];
    const grouped = new Map();
    let unassignedCount = 0;
    list.forEach((f) => {
      if (f?.colorId !== undefined && f?.colorId !== null && f?.colorId !== "") {
        const k = String(f.colorId);
        grouped.set(k, (grouped.get(k) || 0) + 1);
      } else {
        unassignedCount += 1;
      }
    });
    const tabs = Array.from(grouped.entries()).map(([id, count]) => ({
      key: id,
      count,
      color: colorLookup.get(id) || { id, name: `Màu #${id}`, hexCode: "#71717a" },
    }));
    return { total: list.length, tabs, unassignedCount };
  }, [FileList, colorLookup]);

  const effectiveImageFilter =
    activeImageColorFilter === "ALL" ||
    (activeImageColorFilter === "NONE" && imageColorTabs.unassignedCount > 0) ||
    imageColorTabs.tabs.some((t) => t.key === activeImageColorFilter)
      ? activeImageColorFilter
      : "ALL";

  const onFetchExternalImage = async () => {
    const trimmed = externalUrl.trim();
    if (!trimmed) {
      message.warning("Vui lòng dán đường dẫn ảnh (http:// hoặc https://).");
      return;
    }
    if (Array.isArray(FileList) && FileList.length >= 10) {
      message.warning("Đã đạt tối đa 10 ảnh cho mỗi sản phẩm.");
      return;
    }
    setFetchingUrl(true);
    try {
      const savedFileName = await uploadApi.fromUrl(trimmed);
      if (savedFileName) {
        handleAddImageFromUrl?.(savedFileName);
        setExternalUrl("");
        message.success("Đã tải ảnh về kho nội bộ (đồng bộ cho mọi máy)!");
      }
    } catch (err) {
      const serverMsg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Không thể tải ảnh từ URL này. Vui lòng lưu ảnh về máy rồi bấm + Upload.";
      message.error(serverMsg);
    } finally {
      setFetchingUrl(false);
    }
  };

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

      {/* Upload ảnh + Phân loại màu sắc trực quan */}
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            label="Hình ảnh sản phẩm (Tối đa 10 ảnh — gắn Màu sắc để tự đổi ảnh đúng màu)"
            name="images"
            extra="Ảnh #1 hiển thị mặc định ngoài cửa hàng. Gắn Màu sắc cho từng ảnh để khi chọn biến thể bên dưới sẽ tự hiện ảnh minh họa đúng màu."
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

          {handleAddImageFromUrl && FileList.length < 10 && (
            <div className="flex flex-col sm:flex-row gap-2 -mt-2 mb-4">
              <Input
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                onPressEnter={(e) => {
                  e.preventDefault();
                  onFetchExternalImage();
                }}
                prefix={<LinkOutlined className="text-[#94A3B8]" />}
                placeholder="Hoặc dán link ảnh từ web ngoài (tự tải & lưu nội bộ tránh lỗi link chết)..."
                disabled={fetchingUrl}
                allowClear
              />
              <Button
                onClick={onFetchExternalImage}
                loading={fetchingUrl}
                className="shrink-0"
              >
                Tải ảnh về
              </Button>
            </div>
          )}

          {Array.isArray(FileList) && FileList.length > 0 && (
            <div className="flex flex-col gap-2.5 -mt-1 mb-4 p-3 rounded-xl bg-[#fafafa] border border-[#e4e4e7]">
              {/* Color filter tabs for quick visual sorting */}
              {(imageColorTabs.tabs.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-[#e4e4e7]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717a] mr-1">
                    Lọc ảnh theo màu:
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveImageColorFilter("ALL")}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                      effectiveImageFilter === "ALL"
                        ? "bg-[#18181b] text-white border-[#18181b]"
                        : "bg-white text-[#52525b] border-[#e4e4e7] hover:border-[#18181b]"
                    }`}
                  >
                    Tất cả ({imageColorTabs.total})
                  </button>
                  {imageColorTabs.tabs.map((tab) => {
                    const active = effectiveImageFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveImageColorFilter(tab.key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#18181b] text-white border-[#18181b]"
                            : "bg-white text-[#52525b] border-[#e4e4e7] hover:border-[#18181b]"
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                            active ? "border-white/70" : "border-black/20"
                          }`}
                          style={{ backgroundColor: tab.color.hexCode || "#71717a" }}
                        />
                        <span>
                          {tab.color.name} ({tab.count})
                        </span>
                      </button>
                    );
                  })}
                  {imageColorTabs.unassignedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveImageColorFilter("NONE")}
                      className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                        effectiveImageFilter === "NONE"
                          ? "bg-[#18181b] text-white border-[#18181b]"
                          : "bg-white text-[#71717a] border-[#e4e4e7] hover:border-[#18181b]"
                      }`}
                    >
                      Màu chung ({imageColorTabs.unassignedCount})
                    </button>
                  )}
                </div>
              )}

              {/* Color-accented image mapping cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {FileList.map((file, idx) => {
                  const colorKey =
                    file?.colorId !== undefined && file?.colorId !== null && file?.colorId !== ""
                      ? String(file.colorId)
                      : "NONE";
                  if (effectiveImageFilter !== "ALL" && effectiveImageFilter !== colorKey) {
                    return null;
                  }
                  const matchedColor = colorKey !== "NONE" ? colorLookup.get(colorKey) : null;
                  const stripeHex = matchedColor?.hexCode || "#e4e4e7";
                  const thumbSrc = file.url || file.preview || "";
                  const isCover = idx === 0;
                  const isHover = idx === 1;
                  return (
                    <div
                      key={file.uid || idx}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-[#e4e4e7] transition-colors"
                      style={{ borderLeft: `4px solid ${stripeHex}` }}
                    >
                      {thumbSrc && (
                        <img
                          src={thumbSrc}
                          alt={`Ảnh ${idx + 1}`}
                          width={48}
                          height={48}
                          loading="lazy"
                          className="w-12 h-12 object-cover rounded-md border border-[#e4e4e7] shrink-0 bg-[#F5F5F5]"
                        />
                      )}
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="text-[11.5px] font-bold truncate"
                            style={{ color: isCover ? "#b83b23" : "#18181b" }}
                          >
                            {isCover ? (
                              <>
                                <StarOutlined size={13} fill="currentColor" style={{ color: "#b83b23", marginRight: 4 }} />
                                #{idx + 1} · Ảnh bìa
                              </>
                            ) : isHover ? (
                              `#${idx + 1} · Hover`
                            ) : (
                              `#${idx + 1} · Gallery`
                            )}
                          </span>
                          {!isCover && handleSetPrimaryImage && (
                            <Button
                              type="link"
                              size="small"
                              icon={<StarOutlined />}
                              onClick={() => handleSetPrimaryImage(idx)}
                              style={{ padding: 0, height: "auto", fontSize: 11 }}
                              className="shrink-0"
                            >
                              Đặt bìa
                            </Button>
                          )}
                        </div>
                        <Select
                          size="small"
                          allowClear
                          showSearch
                          optionFilterProp="searchLabel"
                          placeholder="Màu chung"
                          value={file.colorId ?? undefined}
                          onChange={(val) => handleImageColorChange?.(idx, val)}
                          className="w-full"
                          options={colorSelectOptions}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="price"
            label="Giá bán gốc / mặc định (₫)"
            extra="Khi thêm biến thể mới, giá này sẽ tự động điền sẵn. Giá hiển thị ngoài cửa hàng luôn lấy theo mức giá thấp nhất của các biến thể."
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
        fileList={FileList}
        handleSizeChange={handleSizeChange}
        handleSizeQuantityChange={handleSizeQuantityChange}
        onBulkChange={handleFormValuesChange}
        initialColorFilter={initialColorFilter}
        highlightVariantId={highlightVariantId}
      />
    </Form>
  );
};

export default ProductForm;
