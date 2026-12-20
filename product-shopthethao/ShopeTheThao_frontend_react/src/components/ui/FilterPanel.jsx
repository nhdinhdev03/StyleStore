import React, { useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { Checkbox } from "./FormControls";
import Button from "./Button";
import { formatVND } from "context/ShopContext";

const PRICE_PRESETS = [
  { label: "< 500K", min: 0, max: 500000 },
  { label: "500K–1.5TR", min: 500000, max: 1500000 },
  { label: "1.5TR–3TR", min: 1500000, max: 3000000 },
  { label: "> 3TR", min: 3000000, max: 10000000 },
];

const LIST_PREVIEW_LIMIT = 6;
const SIZE_PREVIEW_LIMIT = 12;

const AccordionSection = ({ title, defaultOpen = true, badge = null, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-[#E5E5E5] py-3 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.11em] text-[#0A0A0A]">
          <span>{title}</span>
          {badge}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#525252] transition-transform duration-fast shrink-0 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {open && <div className="pt-2.5">{children}</div>}
    </section>
  );
};

const ExpandToggle = ({ expanded, hiddenCount, canCollapse = false, onToggle }) => {
  if (hiddenCount <= 0 && !(expanded && canCollapse)) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 min-h-[30px] rounded-[2px] border border-[#E5E5E5] bg-[#F5F5F5] text-[11px] font-bold uppercase tracking-[0.06em] text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-white cursor-pointer transition-colors"
    >
      <span>{expanded ? "Thu gọn" : `Xem thêm (+${hiddenCount})`}</span>
      <ChevronDown
        className={`w-3.5 h-3.5 transition-transform duration-fast ${
          expanded ? "rotate-180" : ""
        }`}
        aria-hidden="true"
      />
    </button>
  );
};

export const FilterPanel = ({
  categories = [],
  brands = [],
  sizes = [],
  selectedCategories = [],
  selectedBrands = [],
  selectedSizes = [],
  priceRange = [0, 10000000],
  maxPriceLimit = 10000000,
  onlyInStock = false,
  onToggleCategory,
  onToggleBrand,
  onToggleSize,
  onPriceChange,
  onToggleInStock,
  onReset,
  hasActiveFilters = false,
}) => {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [showAllSizes, setShowAllSizes] = useState(false);

  const visibleCategories =
    showAllCategories || categories.length <= LIST_PREVIEW_LIMIT
      ? categories
      : categories.filter(
          (cat, idx) =>
            idx < LIST_PREVIEW_LIMIT || selectedCategories.includes(cat.name)
        );
  const hiddenCategoryCount = Math.max(0, categories.length - visibleCategories.length);

  const visibleBrands =
    showAllBrands || brands.length <= LIST_PREVIEW_LIMIT
      ? brands
      : brands.filter(
          (b, idx) => idx < LIST_PREVIEW_LIMIT || selectedBrands.includes(b.name)
        );
  const hiddenBrandCount = Math.max(0, brands.length - visibleBrands.length);

  const visibleSizes =
    showAllSizes || sizes.length <= SIZE_PREVIEW_LIMIT
      ? sizes
      : sizes.filter(
          (s, idx) => idx < SIZE_PREVIEW_LIMIT || selectedSizes.includes(s)
        );
  const hiddenSizeCount = Math.max(0, sizes.length - visibleSizes.length);

  return (
    <div className="flex flex-col">
      {hasActiveFilters && (
        <div className="pb-3 mb-1 border-b border-[#E5E5E5]">
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={onReset}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Đặt lại bộ lọc
          </Button>
        </div>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <AccordionSection
          title="Danh mục"
          defaultOpen={true}
          badge={
            selectedCategories.length > 0 ? (
              <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0A0A0A] text-white text-[11px] font-mono leading-none">
                {selectedCategories.length}
              </span>
            ) : null
          }
        >
          <div className="flex flex-col gap-1.5">
            {visibleCategories.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between gap-2">
                <Checkbox
                  checked={selectedCategories.includes(cat.name)}
                  onChange={() => onToggleCategory?.(cat.name)}
                  label={cat.name}
                  className="flex-1 min-w-0"
                />
                <span className="text-[12px] font-mono text-[#71717A] tabular-nums shrink-0">
                  {cat.count}
                </span>
              </div>
            ))}
          </div>
          <ExpandToggle
            expanded={showAllCategories}
            hiddenCount={hiddenCategoryCount}
            canCollapse={categories.length > LIST_PREVIEW_LIMIT}
            onToggle={() => setShowAllCategories((v) => !v)}
          />
        </AccordionSection>
      )}

      {/* Brands */}
      {brands.length > 0 && (
        <AccordionSection
          title="Thương hiệu"
          defaultOpen={true}
          badge={
            selectedBrands.length > 0 ? (
              <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0A0A0A] text-white text-[11px] font-mono leading-none">
                {selectedBrands.length}
              </span>
            ) : null
          }
        >
          <div className="flex flex-col gap-1.5">
            {visibleBrands.map((b) => (
              <div key={b.name} className="flex items-center justify-between gap-2">
                <Checkbox
                  checked={selectedBrands.includes(b.name)}
                  onChange={() => onToggleBrand?.(b.name)}
                  label={b.name}
                  className="flex-1 min-w-0"
                />
                <span className="text-[12px] font-mono text-[#71717A] tabular-nums shrink-0">
                  {b.count}
                </span>
              </div>
            ))}
          </div>
          <ExpandToggle
            expanded={showAllBrands}
            hiddenCount={hiddenBrandCount}
            canCollapse={brands.length > LIST_PREVIEW_LIMIT}
            onToggle={() => setShowAllBrands((v) => !v)}
          />
        </AccordionSection>
      )}

      {/* Sizes */}
      {sizes.length > 0 && (
        <AccordionSection
          title="Kích cỡ"
          defaultOpen={selectedSizes.length > 0}
          badge={
            selectedSizes.length > 0 ? (
              <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0A0A0A] text-white text-[11px] font-mono leading-none">
                {selectedSizes.length}
              </span>
            ) : null
          }
        >
          <div className="flex flex-wrap gap-1.5">
            {visibleSizes.map((size) => {
              const active = selectedSizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleSize?.(size)}
                  className={`min-w-[44px] min-h-[34px] px-2.5 text-[11.5px] font-mono font-bold rounded-[2px] border whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                      : "bg-white text-[#0A0A0A] border-[#D4D4D4] hover:border-[#0A0A0A]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
          <ExpandToggle
            expanded={showAllSizes}
            hiddenCount={hiddenSizeCount}
            canCollapse={sizes.length > SIZE_PREVIEW_LIMIT}
            onToggle={() => setShowAllSizes((v) => !v)}
          />
        </AccordionSection>
      )}

      {/* Price Range */}
      <AccordionSection title="Khoảng giá">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[12px] text-[#71717A] whitespace-nowrap">Mức tối đa</span>
          <span className="text-[12px] font-mono font-bold text-[#0A0A0A] tabular-nums whitespace-nowrap">
            ≤ {formatVND(priceRange[1])}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={maxPriceLimit}
          step={100000}
          value={priceRange[1]}
          aria-label="Mức giá tối đa"
          onChange={(e) => onPriceChange?.([priceRange[0], Number(e.target.value)])}
          className="w-full accent-[#0A0A0A] cursor-pointer"
        />

        <div className="grid grid-cols-2 gap-1.5 mt-2.5">
          {PRICE_PRESETS.map((preset) => {
            const active =
              priceRange[0] === preset.min && priceRange[1] === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onPriceChange?.([preset.min, preset.max])}
                className={`min-h-[34px] px-1.5 py-1.5 text-[11.5px] font-semibold rounded-[2px] border whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                    : "bg-white text-[#525252] border-[#D4D4D4] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </AccordionSection>

      {/* Availability */}
      <AccordionSection title="Tình trạng">
        <Checkbox
          checked={onlyInStock}
          onChange={(e) => onToggleInStock?.(e.target.checked)}
          label="Chỉ hiển thị còn hàng"
        />
      </AccordionSection>
    </div>
  );
};

export default FilterPanel;
