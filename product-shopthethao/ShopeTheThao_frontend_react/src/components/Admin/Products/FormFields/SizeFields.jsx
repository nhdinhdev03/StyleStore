import React, { useEffect, useMemo, useRef, useState } from "react";
import { Form, Input, InputNumber, Select, Button, Row, Col, Tooltip } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { MinusCircle as MinusCircleOutlined, Plus as PlusOutlined, Zap as ThunderboltOutlined } from "lucide-react";
import { vndFormatter, vndParser } from "utils/formatters";
import { formatVND } from "context/ShopContext";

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

const SizeFields = ({
  form,
  sizes = [],
  colors = [],
  fileList = [],
  handleSizeChange,
  handleSizeQuantityChange,
  onBulkChange,
  initialColorFilter = null,
  highlightVariantId = null,
}) => {
  const watchedSizes = Form.useWatch("sizes", form) || [];
  const [activeColorFilter, setActiveColorFilter] = useState(
    initialColorFilter ? String(initialColorFilter) : "ALL"
  );
  const [bulkPrice, setBulkPrice] = useState(null);
  const [bulkComparePrice, setBulkComparePrice] = useState(null);
  const highlightedRowRef = useRef(null);

  useEffect(() => {
    setActiveColorFilter(
      initialColorFilter ? String(initialColorFilter) : "ALL"
    );
  }, [initialColorFilter]);

  useEffect(() => {
    if (!highlightVariantId) return;
    const timer = setTimeout(() => {
      highlightedRowRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [highlightVariantId, watchedSizes.length]);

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

  // Map each colorId to its preview thumbnail(s) from the uploaded product images
  const imagesByColor = useMemo(() => {
    const map = new Map();
    const general = [];
    (fileList || []).forEach((f) => {
      const src = f?.url || f?.preview || "";
      if (!src) return;
      if (f?.colorId !== undefined && f?.colorId !== null && f?.colorId !== "") {
        const k = String(f.colorId);
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(src);
      } else {
        general.push(src);
      }
    });
    return { map, fallback: general[0] || "" };
  }, [fileList]);

  // Summarize variants grouped by color for instant filter tabs
  const colorTabs = useMemo(() => {
    const groups = new Map();
    let unassignedCount = 0;
    watchedSizes.forEach((v) => {
      const cid = v?.color;
      if (cid !== undefined && cid !== null && cid !== "") {
        const k = String(cid);
        if (!groups.has(k)) {
          groups.set(k, { key: k, count: 0, stock: 0, prices: [] });
        }
        const g = groups.get(k);
        g.count += 1;
        g.stock += Math.max(0, Number(v?.quantity || 0));
        if (Number(v?.price) > 0) g.prices.push(Number(v.price));
      } else {
        unassignedCount += 1;
      }
    });

    const tabs = Array.from(groups.values()).map((g) => {
      const minPrice = g.prices.length > 0 ? Math.min(...g.prices) : null;
      const maxPrice = g.prices.length > 0 ? Math.max(...g.prices) : null;
      return {
        ...g,
        color: colorLookup.get(g.key) || { id: g.key, name: `Màu #${g.key}`, hexCode: "#71717a" },
        priceHint:
          minPrice === null
            ? ""
            : minPrice === maxPrice
              ? formatVND(minPrice)
              : `${formatVND(minPrice)}–${formatVND(maxPrice)}`,
      };
    });
    return { total: watchedSizes.length, tabs, unassignedCount };
  }, [watchedSizes, colorLookup]);

  const effectiveFilter =
    activeColorFilter === "ALL" ||
    (activeColorFilter === "NONE" && colorTabs.unassignedCount > 0) ||
    colorTabs.tabs.some((t) => t.key === activeColorFilter)
      ? activeColorFilter
      : "ALL";

  const activeColorMeta =
    effectiveFilter !== "ALL" && effectiveFilter !== "NONE"
      ? colorLookup.get(effectiveFilter)
      : null;

  const activeColorThumbs =
    effectiveFilter !== "ALL" && effectiveFilter !== "NONE"
      ? imagesByColor.map.get(effectiveFilter) || []
      : [];

  const handleApplyBulkPrice = () => {
    const p = Number(bulkPrice);
    const cp = bulkComparePrice !== null && bulkComparePrice !== "" ? Number(bulkComparePrice) : undefined;
    if ((!p || p < 1000) && cp === undefined) {
      message.warning("Vui lòng nhập Giá bán (≥ 1.000₫) hoặc Giá gốc cần áp dụng.");
      return;
    }
    const current = form?.getFieldValue("sizes") || [];
    let updated = 0;
    const next = current.map((row) => {
      const rowKey =
        row?.color !== undefined && row?.color !== null && row?.color !== ""
          ? String(row.color)
          : "NONE";
      const match = effectiveFilter === "ALL" || effectiveFilter === rowKey;
      if (!match) return row;
      updated += 1;
      return {
        ...row,
        ...(p >= 1000 ? { price: p } : {}),
        ...(cp !== undefined ? { compareAtPrice: cp >= 1000 ? cp : undefined } : {}),
      };
    });
    if (updated === 0) return;
    form.setFieldsValue({ sizes: next });
    onBulkChange?.({ sizes: next }, form.getFieldsValue());
    message.success(
      `Đã cập nhật giá cho ${updated} biến thể${
        activeColorMeta ? ` màu ${activeColorMeta.name}` : ""
      }!`
    );
  };

  return (
    <div className="flex flex-col gap-2.5 pt-2 border-t border-[#e4e4e7]">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-bold text-[#09090b]">
          Biến thể sản phẩm ({watchedSizes.length}) —{" "}
          <span className="font-normal text-[#71717a]">
            Nhận diện nhanh theo vạch màu &amp; ảnh thu nhỏ
          </span>
        </span>
      </div>

      {/* Color Filter Tabs (Zero-scroll navigation across multi-color products) */}
      {colorTabs.tabs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#fafafa] border border-[#e4e4e7]">
          <button
            type="button"
            onClick={() => setActiveColorFilter("ALL")}
            className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
              effectiveFilter === "ALL"
                ? "bg-[#18181b] text-white border-[#18181b]"
                : "bg-white text-[#52525b] border-[#e4e4e7] hover:border-[#18181b]"
            }`}
          >
            Tất cả màu ({colorTabs.total})
          </button>
          {colorTabs.tabs.map((tab) => {
            const active = effectiveFilter === tab.key;
            const thumb = (imagesByColor.map.get(tab.key) || [])[0];
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveColorFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#18181b] text-white border-[#18181b]"
                    : "bg-white text-[#52525b] border-[#e4e4e7] hover:border-[#18181b]"
                }`}
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt=""
                    className="w-5 h-5 rounded-full object-cover border border-black/10 shrink-0 bg-[#F5F5F5]"
                  />
                ) : (
                  <span
                    className={`w-3.5 h-3.5 ml-1 rounded-full border shrink-0 ${
                      active ? "border-white/70" : "border-black/20"
                    }`}
                    style={{ backgroundColor: tab.color.hexCode || "#71717a" }}
                  />
                )}
                <span>
                  {tab.color.name} ({tab.count})
                </span>
                {tab.priceHint && (
                  <span className={`font-mono text-[10.5px] ${active ? "text-white/75" : "text-[#71717a]"}`}>
                    · {tab.priceHint}
                  </span>
                )}
              </button>
            );
          })}
          {colorTabs.unassignedCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveColorFilter("NONE")}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                effectiveFilter === "NONE"
                  ? "bg-[#18181b] text-white border-[#18181b]"
                  : "bg-white text-[#71717a] border-[#e4e4e7] hover:border-[#18181b]"
              }`}
            >
              Chưa gán màu ({colorTabs.unassignedCount})
            </button>
          )}
        </div>
      )}

      {/* Selected Color Visual Banner + 1-Click Bulk Price Toolbar */}
      {watchedSizes.length > 0 && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#e4e4e7]"
          style={
            activeColorMeta?.hexCode
              ? { borderLeft: `4px solid ${activeColorMeta.hexCode}` }
              : undefined
          }
        >
          <div className="flex items-center gap-2 min-w-0">
            {activeColorThumbs.length > 0 && (
              <div className="flex items-center gap-1 shrink-0">
                {activeColorThumbs.slice(0, 2).map((src, i) => (
                  <img
                    key={`${src}-${i}`}
                    src={src}
                    alt=""
                    className="w-8 h-8 rounded-md object-cover border border-[#e4e4e7] bg-[#F5F5F5]"
                  />
                ))}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11.5px] font-bold text-[#09090b] m-0 truncate">
                {activeColorMeta
                  ? `Đang lọc màu: ${activeColorMeta.name}`
                  : effectiveFilter === "NONE"
                    ? "Đang lọc biến thể chưa gán màu"
                    : "Đặt giá nhanh cho tất cả biến thể"}
              </p>
              <p className="text-[11px] text-[#71717a] m-0">
                {activeColorMeta
                  ? "Áp dụng 1 lần cho toàn bộ size của màu này"
                  : "Chọn tab màu phía trên để chỉnh từng màu riêng biệt"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:shrink-0">
            <InputNumber
              size="middle"
              min={1000}
              max={1000000000}
              step={1000}
              value={bulkPrice}
              onChange={setBulkPrice}
              formatter={vndFormatter}
              parser={vndParser}
              placeholder="Giá bán mới"
              className="flex-1 min-w-[115px] sm:flex-none sm:!w-[125px]"
            />
            <InputNumber
              size="middle"
              min={1000}
              max={1000000000}
              step={1000}
              value={bulkComparePrice}
              onChange={setBulkComparePrice}
              formatter={vndFormatter}
              parser={vndParser}
              placeholder="Giá gốc (tùy chọn)"
              className="flex-1 min-w-[115px] sm:flex-none sm:!w-[135px]"
            />
            <Button
              size="middle"
              type="primary"
              ghost
              icon={<ThunderboltOutlined />}
              onClick={handleApplyBulkPrice}
              className="w-full sm:w-auto"
            >
              Áp dụng
            </Button>
          </div>
        </div>
      )}

      {/* Single Desktop Column Header (replaces repeating labels 35 times!) */}
      {watchedSizes.length > 0 && (
        <div className="hidden sm:grid grid-cols-[44px_1.1fr_1.3fr_0.8fr_1.1fr_1.1fr_40px] gap-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
          <span>Ảnh</span>
          <span>Kích cỡ *</span>
          <span>Màu sắc</span>
          <span>Tồn kho *</span>
          <span>Giá bán (₫) *</span>
          <span>Giá gốc (₫)</span>
          <span className="text-center">Xóa</span>
        </div>
      )}

      <Form.List name="sizes">
        {(fields, { add, remove }) => (
          <>
            {fields.map(({ key, name, ...restField }) => {
              const rowVal = watchedSizes[name] || {};
              const rowColorId =
                rowVal?.color !== undefined && rowVal?.color !== null && rowVal?.color !== ""
                  ? String(rowVal.color)
                  : "NONE";
              const isVisible = effectiveFilter === "ALL" || effectiveFilter === rowColorId;
              const matchedColor = rowColorId !== "NONE" ? colorLookup.get(rowColorId) : null;
              const stripeHex = matchedColor?.hexCode || "#e4e4e7";
              const rowThumb =
                rowColorId !== "NONE"
                  ? (imagesByColor.map.get(rowColorId) || [])[0] || imagesByColor.fallback
                  : imagesByColor.fallback;
              const isOutOfStock = Number(rowVal?.quantity ?? 0) <= 0;
              const isHighlighted =
                highlightVariantId !== null &&
                highlightVariantId !== undefined &&
                highlightVariantId !== "" &&
                String(rowVal?.id) === String(highlightVariantId);

              return (
                <div
                  key={key}
                  ref={isHighlighted ? highlightedRowRef : undefined}
                  style={{
                    display: isVisible ? undefined : "none",
                    borderLeft: `4px solid ${isHighlighted ? "#2563EB" : stripeHex}`,
                  }}
                  className={`rounded-lg border px-2.5 py-2 transition-colors ${
                    isHighlighted
                      ? "bg-[#EFF6FF] border-[#60A5FA] ring-2 ring-[#2563EB]/30"
                      : isOutOfStock
                      ? "bg-[#FEF2F2]/60 border-[#FECACA]"
                      : "bg-[#FAFBFD] border-[#e4e4e7] hover:bg-white"
                  }`}
                >
                  {isHighlighted && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 pb-1 border-b border-[#BFDBFE]">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8]">
                        <span className="w-2 h-2 rounded-full bg-[#2563EB] ss-live-dot" />
                        Biến thể đang xem từ Tồn kho
                        {rowVal?.sku ? ` · SKU: ${rowVal.sku}` : ""}
                      </span>
                    </div>
                  )}
                  <Form.Item {...restField} name={[name, "id"]} hidden>
                    <Input type="hidden" />
                  </Form.Item>
                  <Form.Item {...restField} name={[name, "sku"]} hidden>
                    <Input type="hidden" />
                  </Form.Item>

                  {/* Desktop single-line grid vs Mobile clean stacked row */}
                  <div className="hidden sm:grid grid-cols-[44px_1.1fr_1.3fr_0.8fr_1.1fr_1.1fr_40px] gap-2 items-center">
                    <Tooltip
                      title={
                        matchedColor
                          ? `Màu: ${matchedColor.name}`
                          : "Chưa gán màu (dùng ảnh chung)"
                      }
                    >
                      <div className="w-9 h-9 rounded-md overflow-hidden border border-[#e4e4e7] bg-[#f4f4f5] flex items-center justify-center shrink-0">
                        {rowThumb ? (
                          <img
                            src={rowThumb}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: stripeHex }}
                          />
                        )}
                      </div>
                    </Tooltip>

                    <Form.Item
                      {...restField}
                      name={[name, "size"]}
                      rules={[{ required: true, message: "Chọn size!" }]}
                      className="!mb-0"
                    >
                      <Select
                        showSearch
                        optionFilterProp="label"
                        placeholder="Size"
                        options={(sizes || []).map((size) => ({
                          value: size.id,
                          label: size.name,
                        }))}
                        onChange={(value) => handleSizeChange(value, name)}
                      />
                    </Form.Item>

                    <Form.Item
                      {...restField}
                      name={[name, "color"]}
                      className="!mb-0"
                    >
                      <Select
                        allowClear
                        showSearch
                        optionFilterProp="searchLabel"
                        placeholder="Màu (tùy chọn)"
                        options={colorSelectOptions}
                      />
                    </Form.Item>

                    <Form.Item
                      {...restField}
                      name={[name, "quantity"]}
                      rules={[{ required: true, message: "Nhập SL!" }]}
                      className="!mb-0"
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

                    <Form.Item
                      {...restField}
                      name={[name, "price"]}
                      rules={[
                        { required: true, message: "Nhập giá!" },
                        { type: "number", min: 1000, message: "≥ 1.000₫" },
                      ]}
                      className="!mb-0"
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

                    <Form.Item
                      {...restField}
                      name={[name, "compareAtPrice"]}
                      className="!mb-0"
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

                    <Button
                      danger
                      size="small"
                      className="!h-8 !w-8 !p-0 flex items-center justify-center"
                      onClick={() => {
                        remove(name);
                        setTimeout(() => {
                          const nextSizes = form?.getFieldValue("sizes") || [];
                          const sum = nextSizes.reduce(
                            (acc, s) => acc + Math.max(0, Number(s?.quantity || 0)),
                            0
                          );
                          form?.setFieldsValue({ totalQuantity: sum });
                          onBulkChange?.({ sizes: nextSizes }, form.getFieldsValue());
                        }, 0);
                      }}
                      icon={<MinusCircleOutlined />}
                      aria-label="Xóa biến thể"
                    />
                  </div>

                  {/* Mobile compact card layout */}
                  <div className="flex sm:hidden flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {rowThumb && (
                          <img
                            src={rowThumb}
                            alt=""
                            className="w-8 h-8 rounded object-cover border border-[#e4e4e7] shrink-0"
                          />
                        )}
                        <span className="text-xs font-bold text-[#09090b] truncate">
                          {matchedColor ? matchedColor.name : "Chưa gán màu"}
                        </span>
                      </div>
                      <Button
                        danger
                        size="middle"
                        onClick={() => {
                          remove(name);
                          setTimeout(() => {
                            const nextSizes = form?.getFieldValue("sizes") || [];
                            const sum = nextSizes.reduce(
                              (acc, s) => acc + Math.max(0, Number(s?.quantity || 0)),
                              0
                            );
                            form?.setFieldsValue({ totalQuantity: sum });
                            onBulkChange?.({ sizes: nextSizes }, form.getFieldsValue());
                          }, 0);
                        }}
                        icon={<MinusCircleOutlined />}
                        aria-label="Xóa biến thể"
                        className="!min-w-[38px] !min-h-[38px]"
                      />
                    </div>
                    <Row gutter={[8, 8]}>
                      <Col xs={24} sm={12}>
                        <Select
                          className="w-full"
                          size="middle"
                          placeholder="Size"
                          value={rowVal.size}
                          options={(sizes || []).map((size) => ({
                            value: size.id,
                            label: size.name,
                          }))}
                          onChange={(value) => {
                            handleSizeChange(value, name);
                            const next = [...(form.getFieldValue("sizes") || [])];
                            next[name] = { ...next[name], size: value };
                            form.setFieldsValue({ sizes: next });
                            onBulkChange?.({ sizes: next }, form.getFieldsValue());
                          }}
                        />
                      </Col>
                      <Col xs={24} sm={12}>
                        <Select
                          className="w-full"
                          size="middle"
                          allowClear
                          placeholder="Màu sắc"
                          value={rowVal.color ?? undefined}
                          options={colorSelectOptions}
                          onChange={(value) => {
                            const next = [...(form.getFieldValue("sizes") || [])];
                            next[name] = { ...next[name], color: value };
                            form.setFieldsValue({ sizes: next });
                            onBulkChange?.({ sizes: next }, form.getFieldsValue());
                          }}
                        />
                      </Col>
                      <Col xs={24} sm={8}>
                        <InputNumber
                          className="w-full"
                          size="middle"
                          min={0}
                          placeholder="Tồn kho (SL)"
                          value={rowVal.quantity}
                          onChange={(val) => {
                            const safeVal = Math.max(0, Number(val) || 0);
                            handleSizeQuantityChange(safeVal, name);
                            const next = [...(form.getFieldValue("sizes") || [])];
                            next[name] = { ...next[name], quantity: safeVal };
                            form.setFieldsValue({ sizes: next });
                            onBulkChange?.({ sizes: next }, form.getFieldsValue());
                          }}
                        />
                      </Col>
                      <Col xs={12} sm={8}>
                        <InputNumber
                          className="w-full"
                          size="middle"
                          min={1000}
                          step={1000}
                          placeholder="Giá bán (₫)"
                          formatter={vndFormatter}
                          parser={vndParser}
                          value={rowVal.price}
                          onChange={(val) => {
                            const next = [...(form.getFieldValue("sizes") || [])];
                            next[name] = { ...next[name], price: val };
                            form.setFieldsValue({ sizes: next });
                            onBulkChange?.({ sizes: next }, form.getFieldsValue());
                          }}
                        />
                      </Col>
                      <Col xs={12} sm={8}>
                        <InputNumber
                          className="w-full"
                          size="middle"
                          min={1000}
                          step={1000}
                          placeholder="Giá gốc (₫)"
                          formatter={vndFormatter}
                          parser={vndParser}
                          value={rowVal.compareAtPrice}
                          onChange={(val) => {
                            const next = [...(form.getFieldValue("sizes") || [])];
                            next[name] = { ...next[name], compareAtPrice: val };
                            form.setFieldsValue({ sizes: next });
                            onBulkChange?.({ sizes: next }, form.getFieldsValue());
                          }}
                        />
                      </Col>
                    </Row>
                  </div>
                </div>
              );
            })}

            <Form.Item className="!mb-0 !mt-1">
              <Button
                type="dashed"
                onClick={() => {
                  const defaultPrice = Number(form?.getFieldValue("price")) || undefined;
                  const presetColor =
                    activeColorMeta && activeColorMeta.id !== undefined
                      ? Number(activeColorMeta.id) || activeColorMeta.id
                      : undefined;
                  add({
                    quantity: 10,
                    price: defaultPrice,
                    ...(presetColor !== undefined ? { color: presetColor } : {}),
                  });
                }}
                icon={<PlusOutlined />}
                block
              >
                {activeColorMeta
                  ? `Thêm biến thể màu ${activeColorMeta.name}`
                  : "Thêm biến thể (Kích cỡ / Màu sắc / Đơn giá)"}
              </Button>
            </Form.Item>
          </>
        )}
      </Form.List>
    </div>
  );
};

export default SizeFields;
