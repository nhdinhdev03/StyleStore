import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import locationApi from "api/service/locationApi";
import {
  cleanAddressStreet,
  filterProvinces,
  filterWards,
  formatVietnamAddress,
  getProvinceUnitBadge,
  getWardUnitBadge,
  isPlaceholderAddressPart,
  matchProvinceFromList,
  matchWardFromList,
} from "constants/vietnamLocations";
import { FieldWrapper, Input } from "./FormControls";

/**
 * Accessible, keyboard-navigable searchable dropdown for large Vietnamese lists (34 provinces / 3,321 wards).
 */
export const SearchableSelect = ({
  id: propId,
  label,
  required,
  hint,
  error,
  placeholder = "Chọn...",
  searchPlaceholder = "Tìm kiếm không dấu...",
  emptyMessage = "Không tìm thấy kết quả phù hợp",
  options = [],
  value = "",
  displayValue = "",
  onSelect,
  onClear,
  onBlur,
  disabled = false,
  loading = false,
  filterFn,
  renderOptionMeta,
  className = "",
}) => {
  const autoId = useId();
  const id = propId || autoId;
  const listboxId = `${id}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  const filteredOptions = useMemo(() => {
    if (typeof filterFn === "function") {
      return filterFn(options, query);
    }
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((o) =>
      String(o.label || o.fullName || o.name || "")
        .toLowerCase()
        .includes(q)
    );
  }, [options, query, filterFn]);

  const selectedOption = useMemo(
    () => options.find((o) => String(o.code ?? o.value) === String(value)),
    [options, value]
  );

  const resolvedLabel =
    selectedOption?.fullName ||
    selectedOption?.label ||
    selectedOption?.name ||
    displayValue ||
    "";

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
        onBlur?.();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open, onBlur]);

  // Focus search input when opening
  useEffect(() => {
    if (open) {
      const idx = filteredOptions.findIndex(
        (o) => String(o.code ?? o.value) === String(value)
      );
      setActiveIndex(idx >= 0 ? idx : 0);
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Clamp activeIndex when filtered list shrinks
  useEffect(() => {
    if (activeIndex >= filteredOptions.length) {
      setActiveIndex(0);
    }
  }, [filteredOptions.length, activeIndex]);

  // Keep active option visible when navigating via keyboard
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-option-index="${activeIndex}"]`);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, open]);

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => {
      if (prev) {
        setQuery("");
        onBlur?.();
      }
      return !prev;
    });
  };

  const handleChoose = (opt) => {
    onSelect?.(opt);
    setOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setQuery("");
      onBlur?.();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length > 0
          ? (prev - 1 + filteredOptions.length) % filteredOptions.length
          : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) {
        handleChoose(target);
      }
    }
  };

  const triggerClasses = [
    "w-full min-h-[44px] py-2.5 px-3.5 pr-10 bg-surface text-sm rounded-sm border text-left",
    "flex items-center justify-between gap-2 transition-[border-color,box-shadow,background-color] duration-fast",
    "focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15",
    error
      ? "border-[var(--ss-danger)] focus:border-[var(--ss-danger)] focus:ring-[var(--ss-danger)]/15"
      : open
        ? "border-brand ring-2 ring-brand/15"
        : "border-line-control hover:border-brand/70",
    disabled
      ? "bg-surface-subtle text-ink-muted cursor-not-allowed border-line"
      : "cursor-pointer",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <FieldWrapper
      id={id}
      label={label}
      required={required}
      hint={hint}
      error={error}
      className={className}
    >
      {({ describedBy }) => (
        <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-haspopup="listbox"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            disabled={disabled}
            onClick={handleToggle}
            className={triggerClasses}
          >
            <span
              className={`truncate ${
                resolvedLabel ? "text-ink font-medium" : "text-ink-muted"
              }`}
            >
              {loading ? "Đang tải dữ liệu..." : resolvedLabel || placeholder}
            </span>
          </button>

          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {loading ? (
              <Loader2
                className="w-4 h-4 text-ink-muted animate-spin"
                aria-hidden="true"
              />
            ) : (
              <>
                {resolvedLabel && !disabled && onClear && (
                  <button
                    type="button"
                    aria-label={`Xóa lựa chọn ${label || ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onClear();
                    }}
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle border-0 bg-transparent transition-colors"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-ink-muted pointer-events-none transition-transform duration-fast ${
                    open ? "rotate-180 text-brand" : ""
                  }`}
                  aria-hidden="true"
                />
              </>
            )}
          </div>

          {open && !disabled && (
            <div
              className="absolute left-0 right-0 top-[calc(100%+4px)] z-dropdown bg-surface border border-line-strong rounded-md shadow-ss-lg overflow-hidden"
            >
              <div className="p-2 border-b border-line-subtle bg-canvas/60">
                <div className="relative flex items-center">
                  <Search
                    className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIndex(0);
                    }}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full h-11 md:h-9 pl-8 pr-9 text-base md:text-sm bg-surface text-ink border border-line-control rounded-xs placeholder:text-ink-muted focus:outline-none focus:border-brand"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-1 w-8 h-8 inline-flex items-center justify-center text-ink-muted hover:text-ink bg-transparent border-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <ul
                ref={listRef}
                id={listboxId}
                role="listbox"
                className="max-h-60 overflow-y-auto py-1 m-0 list-none"
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3.5 py-6 text-center text-xs text-ink-muted">
                    {emptyMessage}
                  </li>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const optKey = String(opt.code ?? opt.value);
                    const isSelected = String(value) === optKey;
                    const isActive = idx === activeIndex;
                    const optLabel = opt.fullName || opt.label || opt.name;
                    const meta = renderOptionMeta ? renderOptionMeta(opt) : null;

                    return (
                      <li
                        key={optKey}
                        role="option"
                        data-option-index={idx}
                        aria-selected={isSelected}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleChoose(opt);
                        }}
                        className={[
                          "px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors",
                          isSelected
                            ? "bg-brand-soft text-brand font-semibold"
                            : isActive
                              ? "bg-surface-subtle text-ink"
                              : "text-ink hover:bg-surface-subtle",
                        ].join(" ")}
                      >
                        <span className="truncate">{optLabel}</span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          {meta}
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-brand shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </li>
                    );
                  })
                )}
              </ul>

              <div className="px-3 py-1.5 border-t border-line-subtle bg-canvas/50 flex items-center justify-between text-[11px] text-ink-muted">
                <span>
                  {filteredOptions.length} / {options.length} đơn vị
                </span>
                <span className="hidden sm:inline">Gõ không dấu để lọc nhanh</span>
              </div>
            </div>
          )}
        </div>
      )}
    </FieldWrapper>
  );
};

/**
 * Official 2-level Vietnam Address Picker (Dataset v5.2.0: 34 Provinces/Cities -> 3,321 Wards/Communes).
 */
export const VietnamAddressPicker = ({
  value = {},
  onChange,
  errors = {},
  onBlurField,
  idPrefix = "vn-addr",
  disabled = false,
  showStreet = true,
  showPreview = true,
  streetLabel = "Địa chỉ cụ thể",
  streetPlaceholder = "Số nhà, tên đường, tòa nhà, khu phố...",
  className = "",
}) => {
  const [provinces, setProvinces] = useState([]);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [wards, setWards] = useState([]);
  const [loadingWards, setLoadingWards] = useState(false);

  const provinceCode = value.provinceCode || "";
  const provinceName = isPlaceholderAddressPart(value.province) ? "" : value.province || "";
  const wardCode = value.wardCode || "";
  const wardName = isPlaceholderAddressPart(value.ward) ? "" : value.ward || "";
  const postalCode = value.postalCode || "";
  const street = value.street ?? "";

  // Load 34 provinces once (module-cached)
  useEffect(() => {
    let active = true;
    setLoadingProvinces(true);
    locationApi
      .getProvinces()
      .then((list) => {
        if (active) setProvinces(list);
      })
      .catch(() => {
        if (active) setProvinces([]);
      })
      .finally(() => {
        if (active) setLoadingProvinces(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-resolve provinceCode when only province name is supplied (e.g. legacy DB record)
  useEffect(() => {
    if (provinceCode || !provinceName || provinces.length === 0) return;
    const matched = matchProvinceFromList(provinces, provinceName);
    if (matched) {
      onChange?.({
        ...value,
        provinceCode: matched.code,
        province: matched.fullName,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provinces, provinceCode, provinceName]);

  // Load wards whenever provinceCode changes
  useEffect(() => {
    let active = true;
    if (!provinceCode) {
      setWards([]);
      setLoadingWards(false);
      return;
    }
    setLoadingWards(true);
    locationApi
      .getWardsByProvince(provinceCode)
      .then((list) => {
        if (active) setWards(list);
      })
      .catch(() => {
        if (active) setWards([]);
      })
      .finally(() => {
        if (active) setLoadingWards(false);
      });
    return () => {
      active = false;
    };
  }, [provinceCode]);

  // Auto-resolve wardCode & postalCode when only ward name is supplied
  useEffect(() => {
    if (!provinceCode || wardCode || !wardName || wards.length === 0) return;
    const matched = matchWardFromList(wards, wardName);
    if (matched) {
      onChange?.({
        ...value,
        wardCode: matched.code,
        ward: matched.fullName,
        postalCode: matched.postalCode || value.postalCode || "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wards, provinceCode, wardCode, wardName]);

  const handleProvinceSelect = (prov) => {
    onChange?.({
      ...value,
      provinceCode: prov.code,
      province: prov.fullName,
      wardCode: "",
      ward: "",
      postalCode: "",
    });
  };

  const handleProvinceClear = () => {
    onChange?.({
      ...value,
      provinceCode: "",
      province: "",
      wardCode: "",
      ward: "",
      postalCode: "",
    });
  };

  const handleWardSelect = (w) => {
    onChange?.({
      ...value,
      wardCode: w.code,
      ward: w.fullName,
      postalCode: w.postalCode || "",
    });
  };

  const handleWardClear = () => {
    onChange?.({
      ...value,
      wardCode: "",
      ward: "",
      postalCode: "",
    });
  };

  const assembledPreview = useMemo(
    () =>
      formatVietnamAddress({
        street: cleanAddressStreet(street),
        ward: wardName,
        province: provinceName,
      }),
    [street, wardName, provinceName]
  );

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SearchableSelect
          id={`${idPrefix}-province`}
          label="Tỉnh / Thành phố"
          required
          placeholder="Chọn Tỉnh / Thành phố (34 đơn vị)"
          searchPlaceholder="Tìm nhanh: TP.HCM, Hà Nội, Đồng Nai..."
          emptyMessage="Không tìm thấy Tỉnh / Thành phố phù hợp"
          options={provinces}
          value={provinceCode}
          displayValue={provinceName}
          loading={loadingProvinces}
          disabled={disabled}
          error={errors.province}
          filterFn={filterProvinces}
          onSelect={handleProvinceSelect}
          onClear={handleProvinceClear}
          onBlur={() => onBlurField?.("province")}
          renderOptionMeta={(opt) => (
            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-xs bg-canvas border border-line-subtle text-ink-muted">
              {getProvinceUnitBadge(opt.administrativeUnitId)}
            </span>
          )}
        />

        <SearchableSelect
          id={`${idPrefix}-ward`}
          label="Phường / Xã / Đặc khu"
          required
          placeholder={
            provinceCode
              ? "Chọn Phường / Xã / Đặc khu"
              : "Chọn Tỉnh / Thành phố trước"
          }
          searchPlaceholder="Tìm Phường, Xã hoặc mã bưu chính..."
          emptyMessage="Không tìm thấy Phường / Xã phù hợp"
          options={wards}
          value={wardCode}
          displayValue={wardName}
          loading={loadingWards}
          disabled={disabled || !provinceCode}
          error={errors.ward}
          filterFn={filterWards}
          onSelect={handleWardSelect}
          onClear={handleWardClear}
          onBlur={() => onBlurField?.("ward")}
          renderOptionMeta={(opt) => (
            <span className="flex items-center gap-1">
              {opt.postalCode && (
                <span className="text-[11px] font-mono text-ink-muted">
                  {opt.postalCode}
                </span>
              )}
              {getWardUnitBadge(opt.administrativeUnitId) && (
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-xs bg-canvas border border-line-subtle text-ink-muted">
                  {getWardUnitBadge(opt.administrativeUnitId)}
                </span>
              )}
            </span>
          )}
        />
      </div>

      {showStreet && (
        <Input
          id={`${idPrefix}-address`}
          label={streetLabel}
          required
          disabled={disabled}
          autoComplete="street-address"
          placeholder={streetPlaceholder}
          value={street}
          error={errors.street || errors.address}
          onChange={(e) =>
            onChange?.({
              ...value,
              street: e.target.value,
            })
          }
          onBlur={() => onBlurField?.("address")}
        />
      )}

      {showPreview && assembledPreview && (
        <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-sm bg-canvas border border-line-subtle text-xs text-ink-secondary">
          <MapPin className="w-3.5 h-3.5 text-brand shrink-0" aria-hidden="true" />
          <span className="font-medium text-ink break-words flex-1 min-w-0">
            {assembledPreview}
          </span>
          {postalCode && (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-surface border border-line text-ink-muted shrink-0">
              Mã bưu chính: {postalCode}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default VietnamAddressPicker;
