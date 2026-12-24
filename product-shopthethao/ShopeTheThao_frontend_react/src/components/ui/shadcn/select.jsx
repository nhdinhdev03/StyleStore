import React, { useMemo, useRef, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";
import { cn } from "utils/cn";

function extractOptionsFromChildren(children) {
  const result = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.props && "value" in child.props) {
      result.push({
        value: child.props.value,
        label: child.props.children ?? child.props.label ?? String(child.props.value),
        disabled: Boolean(child.props.disabled),
        searchText:
          typeof child.props.children === "string"
            ? child.props.children
            : typeof child.props.label === "string"
            ? child.props.label
            : String(child.props.value),
      });
    }
  });
  return result;
}

function getOptionText(opt, prop = "label") {
  const raw = opt?.[prop] ?? opt?.searchText ?? opt?.label ?? opt?.value;
  if (typeof raw === "string" || typeof raw === "number") return String(raw);
  return String(opt?.searchText ?? opt?.value ?? "");
}

export const Select = React.forwardRef(
  (
    {
      className,
      style,
      value,
      defaultValue,
      onChange,
      options,
      children,
      mode,
      placeholder = "Chọn...",
      allowClear = false,
      showSearch = false,
      filterOption,
      optionFilterProp = "label",
      onSearch,
      optionRender,
      disabled = false,
      loading = false,
      size = "middle",
      notFoundContent = "Không có dữ liệu",
      suffixIcon = null,
      popupMatchSelectWidth = true,
      dropdownStyle,
      status,
      id,
      "aria-label": ariaLabel,
    },
    ref
  ) => {
    const isMulti = mode === "multiple";
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [innerVal, setInnerVal] = useState(
      defaultValue !== undefined ? defaultValue : isMulti ? [] : undefined
    );
    const searchRef = useRef(null);

    const isControlled = value !== undefined;
    const currentVal = isControlled ? value : innerVal;

    const normalizedOptions = useMemo(() => {
      if (Array.isArray(options) && options.length > 0) {
        return options.map((opt) => ({
          ...opt,
          searchText:
            opt.searchText ||
            (typeof opt.label === "string" || typeof opt.label === "number"
              ? String(opt.label)
              : typeof opt.children === "string"
              ? opt.children
              : String(opt.value ?? "")),
          label: opt.label ?? opt.children ?? String(opt.value ?? ""),
        }));
      }
      return extractOptionsFromChildren(children);
    }, [options, children]);

    const filteredOptions = useMemo(() => {
      const q = query.trim();
      if (!q) return normalizedOptions;
      if (filterOption === false) return normalizedOptions;
      const lower = q.toLowerCase();
      return normalizedOptions.filter((opt) => {
        if (typeof filterOption === "function") {
          return filterOption(q, opt);
        }
        const hay = getOptionText(opt, optionFilterProp).toLowerCase();
        return hay.includes(lower) || String(opt.value ?? "").toLowerCase().includes(lower);
      });
    }, [normalizedOptions, query, filterOption, optionFilterProp]);

    const selectedArray = useMemo(() => {
      if (isMulti) return Array.isArray(currentVal) ? currentVal : [];
      return currentVal !== undefined && currentVal !== null && currentVal !== ""
        ? [currentVal]
        : [];
    }, [currentVal, isMulti]);

    const isSelected = (optVal) =>
      selectedArray.some((v) => String(v) === String(optVal));

    const findOption = (val) =>
      normalizedOptions.find((o) => String(o.value) === String(val));

    const commitValue = (nextVal, nextOpt) => {
      if (!isControlled) setInnerVal(nextVal);
      onChange?.(nextVal, nextOpt);
    };

    const handleSelect = (opt) => {
      if (opt.disabled) return;
      if (isMulti) {
        const exists = isSelected(opt.value);
        const nextArr = exists
          ? selectedArray.filter((v) => String(v) !== String(opt.value))
          : [...selectedArray, opt.value];
        const nextOpts = nextArr.map(findOption).filter(Boolean);
        commitValue(nextArr, nextOpts);
      } else {
        commitValue(opt.value, opt);
        setOpen(false);
        setQuery("");
      }
    };

    const handleRemoveChip = (e, val) => {
      e.stopPropagation();
      const nextArr = selectedArray.filter((v) => String(v) !== String(val));
      commitValue(
        nextArr,
        nextArr.map(findOption).filter(Boolean)
      );
    };

    const handleClear = (e) => {
      e.stopPropagation();
      if (isMulti) {
        commitValue([], []);
      } else {
        commitValue(undefined, undefined);
      }
      setQuery("");
    };

    const hasValue = selectedArray.length > 0;
    const singleOption = !isMulti && hasValue ? findOption(selectedArray[0]) : null;

    return (
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (disabled) return;
          setOpen(next);
          if (next && showSearch) {
            setTimeout(() => searchRef.current?.focus(), 20);
          } else if (!next) {
            setQuery("");
          }
        }}
      >
        <PopoverPrimitive.Trigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={ariaLabel}
            disabled={disabled}
            style={style}
            className={cn(
              "inline-flex items-center justify-between gap-2 w-full rounded-md border border-solid border-[#e4e4e7] bg-white px-3 text-left text-[13px] text-[#09090b] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] transition-colors cursor-pointer hover:border-[#a1a1aa] focus-visible:outline-none focus-visible:border-[#18181b] focus-visible:ring-2 focus-visible:ring-[#18181b]/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#f4f4f5] font-sans",
              size === "small"
                ? "min-h-[32px] py-1 px-2.5 text-xs"
                : size === "large"
                ? "min-h-[40px] py-1.5 text-sm"
                : "min-h-[36px] py-1",
              !isMulti && (size === "small" ? "h-8" : size === "large" ? "h-10" : "h-9"),
              status === "error" && "border-[#dc2626] focus-visible:border-[#dc2626]",
              className
            )}
          >
            <span className="flex-1 min-w-0 flex flex-wrap items-center gap-1 overflow-hidden">
              {isMulti ? (
                hasValue ? (
                  selectedArray.map((val) => {
                    const opt = findOption(val);
                    return (
                      <span
                        key={String(val)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f4f4f5] border border-solid border-[#e4e4e7] text-[11.5px] font-medium text-[#09090b] max-w-full"
                      >
                        <span className="truncate">{opt ? opt.label : String(val)}</span>
                        {!disabled && (
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label="Xóa lựa chọn"
                            onClick={(e) => handleRemoveChip(e, val)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                handleRemoveChip(e, val);
                              }
                            }}
                            className="inline-flex items-center text-[#71717a] hover:text-[#09090b] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </span>
                        )}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-[#a1a1aa] truncate">{placeholder}</span>
                )
              ) : hasValue ? (
                <span className="truncate text-[#09090b]">
                  {singleOption ? singleOption.label : String(selectedArray[0])}
                </span>
              ) : (
                <span className="text-[#a1a1aa] truncate">{placeholder}</span>
              )}
            </span>

            <span className="inline-flex items-center gap-1 shrink-0 text-[#71717a]">
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {allowClear && hasValue && !disabled && (
                <span
                  role="button"
                  tabIndex={-1}
                  aria-label="Xóa chọn"
                  onClick={handleClear}
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#e4e4e7] text-[#52525b] hover:bg-[#d4d4d8] hover:text-[#09090b] cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </span>
              )}
              {suffixIcon || <ChevronDown className="w-3.5 h-3.5 opacity-70" />}
            </span>
          </button>
        </PopoverPrimitive.Trigger>

        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={4}
            collisionPadding={12}
            style={{
              minWidth: popupMatchSelectWidth
                ? "var(--radix-popover-trigger-width)"
                : 180,
              width: popupMatchSelectWidth
                ? "var(--radix-popover-trigger-width)"
                : "max-content",
              maxWidth: "calc(100vw - 24px)",
              ...dropdownStyle,
            }}
            className="z-[1200] rounded-md border border-solid border-[#e4e4e7] bg-white p-1 shadow-[0_10px_25px_-8px_rgba(0,0,0,0.16),0_4px_10px_-4px_rgba(0,0,0,0.06)] outline-none"
          >
            {showSearch && (
              <div className="flex items-center gap-2 px-2 py-1.5 mb-1 border-0 border-b border-solid border-[#f4f4f5]">
                <Search className="w-3.5 h-3.5 text-[#a1a1aa] shrink-0" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuery(next);
                    onSearch?.(next);
                  }}
                  placeholder="Tìm kiếm..."
                  className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-[#09090b] placeholder:text-[#a1a1aa] font-sans"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      onSearch?.("");
                    }}
                    className="bg-transparent border-0 p-0 text-[#71717a] hover:text-[#09090b] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            <div className="max-h-[260px] overflow-y-auto overscroll-contain flex flex-col gap-0.5">
              {filteredOptions.length === 0 ? (
                <div className="py-5 px-3 text-center text-xs text-[#71717a]">
                  {notFoundContent}
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const selected = isSelected(opt.value);
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => handleSelect(opt)}
                      className={cn(
                        "flex items-center justify-between gap-2 w-full rounded px-2.5 py-2 text-left text-[13px] border-0 bg-transparent cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed font-sans",
                        selected
                          ? "bg-[#f4f4f5] text-[#09090b] font-medium"
                          : "text-[#09090b] hover:bg-[#fafafa]"
                      )}
                    >
                      <span className="flex-1 min-w-0 truncate">
                        {optionRender ? optionRender({ data: opt, label: opt.label, value: opt.value }) : opt.label}
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[#18181b] shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  }
);
Select.displayName = "Select";

Select.Option = ({ children }) => children || null;

export default Select;
