import React from "react";
import { RotateCcw } from "lucide-react";
import { Checkbox } from "./FormControls";
import Button from "./Button";
import { formatVND } from "context/ShopContext";

const PRICE_PRESETS = [
  { label: "Dưới 500K", min: 0, max: 500000 },
  { label: "500K – 1.5TR", min: 500000, max: 1500000 },
  { label: "1.5TR – 3TR", min: 1500000, max: 3000000 },
  { label: "Trên 3TR", min: 3000000, max: 10000000 },
];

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
  return (
    <div className="flex flex-col gap-6">
      {hasActiveFilters && (
        <Button
          variant="secondary"
          size="sm"
          fullWidth
          onClick={onReset}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Đặt lại tất cả bộ lọc
        </Button>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <section aria-label="Lọc theo danh mục">
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-ink mb-3">
            Danh mục
          </h3>
          <div className="flex flex-col gap-1.5">
            {categories.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between gap-2">
                <Checkbox
                  checked={selectedCategories.includes(cat.name)}
                  onChange={() => onToggleCategory?.(cat.name)}
                  label={cat.name}
                  className="flex-1 min-w-0"
                />
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  ({cat.count})
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Brands */}
      {brands.length > 0 && (
        <section className="pt-5 border-t border-line-subtle" aria-label="Lọc theo thương hiệu">
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-ink mb-3">
            Thương hiệu
          </h3>
          <div className="flex flex-col gap-1.5">
            {brands.map((b) => (
              <div key={b.name} className="flex items-center justify-between gap-2">
                <Checkbox
                  checked={selectedBrands.includes(b.name)}
                  onChange={() => onToggleBrand?.(b.name)}
                  label={b.name}
                  className="flex-1 min-w-0"
                />
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  ({b.count})
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sizes */}
      {sizes.length > 0 && (
        <section className="pt-5 border-t border-line-subtle" aria-label="Lọc theo kích cỡ">
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-ink mb-3">
            Kích cỡ
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((size) => {
              const active = selectedSizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleSize?.(size)}
                  className={`min-w-[44px] min-h-[38px] px-2.5 text-xs font-mono font-semibold rounded-xs border transition-colors ${
                    active
                      ? "bg-brand text-ink-inverse border-brand"
                      : "bg-surface text-ink border-line hover:border-brand"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Price Range */}
      <section className="pt-5 border-t border-line-subtle" aria-label="Lọc theo khoảng giá">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-ink">
            Khoảng giá
          </h3>
          <span className="text-xs font-mono text-ink-secondary tabular-nums">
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
          className="w-full accent-[var(--ss-primary)] cursor-pointer"
        />

        <div className="grid grid-cols-2 gap-1.5 mt-3">
          {PRICE_PRESETS.map((preset) => {
            const active =
              priceRange[0] === preset.min && priceRange[1] === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onPriceChange?.([preset.min, preset.max])}
                className={`px-2.5 py-2 text-[11px] font-medium rounded-xs border transition-colors ${
                  active
                    ? "bg-brand text-ink-inverse border-brand"
                    : "bg-surface text-ink-secondary border-line hover:border-brand hover:text-ink"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Availability */}
      <section className="pt-5 border-t border-line-subtle" aria-label="Tình trạng tồn kho">
        <Checkbox
          checked={onlyInStock}
          onChange={(e) => onToggleInStock?.(e.target.checked)}
          label="Chỉ hiển thị sản phẩm còn hàng"
        />
      </section>
    </div>
  );
};

export default FilterPanel;
