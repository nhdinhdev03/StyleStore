import React, { useState } from "react";
import { Eye, EyeOff, Search, X, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "utils/cn";

const BASE_WRAPPER =
  "flex items-center w-full rounded-md border border-solid border-[#e4e4e7] bg-white text-[#09090b] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] transition-colors hover:border-[#a1a1aa] focus-within:border-[#18181b] focus-within:ring-2 focus-within:ring-[#18181b]/10";

const BASE_CONTROL =
  "flex-1 min-w-0 w-full bg-transparent border-0 outline-none text-[13px] text-[#09090b] placeholder:text-[#a1a1aa] disabled:cursor-not-allowed disabled:opacity-50 font-sans";

const SIZE_MAP = {
  small: "h-8 px-2.5 text-xs",
  middle: "h-9 px-3 text-[13px]",
  large: "h-10 px-3.5 text-sm",
};

export const Input = React.forwardRef(
  (
    {
      className,
      style,
      type = "text",
      size = "middle",
      prefix = null,
      suffix = null,
      addonBefore = null,
      addonAfter = null,
      allowClear = false,
      showCount = false,
      maxLength,
      value,
      defaultValue,
      onChange,
      onPressEnter,
      onKeyDown,
      disabled = false,
      readOnly = false,
      status,
      bordered = true,
      ...props
    },
    ref
  ) => {
    const [innerVal, setInnerVal] = useState(defaultValue ?? "");
    const isControlled = value !== undefined;
    const currentVal = isControlled ? value ?? "" : innerVal;
    const hasValue = String(currentVal).length > 0;

    const handleChange = (e) => {
      if (!isControlled) setInnerVal(e.target.value);
      onChange?.(e);
    };

    const handleClear = () => {
      const synthetic = { target: { value: "" }, currentTarget: { value: "" } };
      if (!isControlled) setInnerVal("");
      onChange?.(synthetic);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Enter" && onPressEnter) onPressEnter(e);
      onKeyDown?.(e);
    };

    const needsWrapper =
      Boolean(prefix || suffix || allowClear || showCount || addonBefore || addonAfter);

    const inputEl = (
      <input
        ref={ref}
        type={type}
        value={isControlled ? currentVal : undefined}
        defaultValue={!isControlled ? defaultValue : undefined}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        readOnly={readOnly}
        maxLength={maxLength}
        className={cn(
          needsWrapper
            ? BASE_CONTROL
            : cn(
                BASE_WRAPPER,
                "outline-none px-3 placeholder:text-[#a1a1aa] disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[#f4f4f5]",
                SIZE_MAP[size] || SIZE_MAP.middle,
                !bordered && "border-transparent shadow-none",
                status === "error" && "border-[#dc2626] focus-within:border-[#dc2626] focus-within:ring-[#dc2626]/15",
                className
              )
        )}
        style={!needsWrapper ? style : undefined}
        {...props}
      />
    );

    if (!needsWrapper) return inputEl;

    const core = (
      <div
        className={cn(
          BASE_WRAPPER,
          "gap-2",
          SIZE_MAP[size] || SIZE_MAP.middle,
          disabled && "bg-[#f4f4f5] opacity-65 cursor-not-allowed",
          !bordered && "border-transparent shadow-none",
          addonBefore && "rounded-l-none",
          addonAfter && "rounded-r-none",
          status === "error" && "border-[#dc2626] focus-within:border-[#dc2626] focus-within:ring-[#dc2626]/15",
          !addonBefore && !addonAfter && className
        )}
        style={!addonBefore && !addonAfter ? style : undefined}
      >
        {prefix && (
          <span className="inline-flex items-center text-[#71717a] shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5">
            {prefix}
          </span>
        )}
        {inputEl}
        {allowClear && hasValue && !disabled && !readOnly && (
          <button
            type="button"
            tabIndex={-1}
            onClick={handleClear}
            aria-label="Xóa nội dung"
            className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#e4e4e7] text-[#52525b] hover:bg-[#d4d4d8] hover:text-[#09090b] border-0 p-0 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-2.5 h-2.5" aria-hidden="true" />
          </button>
        )}
        {showCount && (
          <span className="text-[11px] font-mono text-[#71717a] tabular-nums shrink-0">
            {String(currentVal).length}
            {maxLength ? `/${maxLength}` : ""}
          </span>
        )}
        {suffix && (
          <span className="inline-flex items-center text-[#71717a] shrink-0">
            {suffix}
          </span>
        )}
      </div>
    );

    if (!addonBefore && !addonAfter) return core;

    return (
      <div className={cn("flex items-stretch w-full", className)} style={style}>
        {addonBefore && (
          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-solid border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b] shrink-0">
            {addonBefore}
          </span>
        )}
        <div className="flex-1 min-w-0">{core}</div>
        {addonAfter && (
          <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-solid border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b] shrink-0">
            {addonAfter}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export const TextArea = React.forwardRef(
  (
    {
      className,
      rows = 3,
      autoSize,
      showCount = false,
      maxLength,
      allowClear = false,
      value,
      defaultValue,
      onChange,
      status,
      disabled = false,
      style,
      ...props
    },
    ref
  ) => {
    const [innerVal, setInnerVal] = useState(defaultValue ?? "");
    const isControlled = value !== undefined;
    const currentVal = isControlled ? value ?? "" : innerVal;
    const resolvedRows =
      typeof autoSize === "object" && autoSize?.minRows ? autoSize.minRows : rows;

    const handleChange = (e) => {
      if (!isControlled) setInnerVal(e.target.value);
      onChange?.(e);
    };

    return (
      <div className="relative w-full">
        <textarea
          ref={ref}
          rows={resolvedRows}
          maxLength={maxLength}
          disabled={disabled}
          value={isControlled ? currentVal : undefined}
          defaultValue={!isControlled ? defaultValue : undefined}
          onChange={handleChange}
          style={style}
          className={cn(
            "w-full min-h-[72px] rounded-md border border-solid border-[#e4e4e7] bg-white px-3 py-2 text-[13px] text-[#09090b] placeholder:text-[#a1a1aa] shadow-[0_1px_2px_0_rgba(0,0,0,0.03)] outline-none resize-y transition-colors hover:border-[#a1a1aa] focus:border-[#18181b] focus:ring-2 focus:ring-[#18181b]/10 disabled:opacity-50 disabled:bg-[#f4f4f5] disabled:cursor-not-allowed font-sans",
            status === "error" && "border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/15",
            showCount && "pb-6",
            className
          )}
          {...props}
        />
        {allowClear && String(currentVal).length > 0 && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              const synthetic = { target: { value: "" }, currentTarget: { value: "" } };
              if (!isControlled) setInnerVal("");
              onChange?.(synthetic);
            }}
            aria-label="Xóa nội dung"
            className="absolute top-2 right-2 inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#e4e4e7] text-[#52525b] hover:bg-[#d4d4d8] border-0 p-0 cursor-pointer"
          >
            <X className="w-2.5 h-2.5" aria-hidden="true" />
          </button>
        )}
        {showCount && (
          <span className="absolute bottom-2 right-2.5 text-[11px] font-mono text-[#71717a] tabular-nums pointer-events-none">
            {String(currentVal).length}
            {maxLength ? `/${maxLength}` : ""}
          </span>
        )}
      </div>
    );
  }
);
TextArea.displayName = "TextArea";

Input.TextArea = TextArea;

export const PasswordInput = React.forwardRef(({ className, ...props }, ref) => {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      ref={ref}
      type={visible ? "text" : "password"}
      className={className}
      suffix={
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="inline-flex items-center justify-center bg-transparent border-0 p-0 text-[#71717a] hover:text-[#09090b] cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      }
      {...props}
    />
  );
});
PasswordInput.displayName = "PasswordInput";
Input.Password = PasswordInput;

export const SearchInput = React.forwardRef(
  ({ onSearch, onPressEnter, suffix, className, value, ...props }, ref) => (
    <Input
      ref={ref}
      value={value}
      className={className}
      prefix={<Search className="w-3.5 h-3.5 text-[#a1a1aa]" />}
      onPressEnter={(e) => {
        onPressEnter?.(e);
        onSearch?.(e.target.value, e);
      }}
      suffix={suffix}
      {...props}
    />
  )
);
SearchInput.displayName = "SearchInput";
Input.Search = SearchInput;

export const InputNumber = React.forwardRef(
  (
    {
      className,
      style,
      value,
      defaultValue,
      onChange,
      min,
      max,
      step = 1,
      disabled = false,
      readOnly = false,
      placeholder,
      size = "middle",
      formatter,
      parser,
      controls = true,
      addonBefore,
      addonAfter,
      prefix,
      suffix,
      status,
      onBlur,
      onFocus,
      ...props
    },
    ref
  ) => {
    const [focused, setFocused] = useState(false);
    const [rawText, setRawText] = useState("");
    const [innerNum, setInnerNum] = useState(defaultValue ?? null);
    const isControlled = value !== undefined;
    const currentNum = isControlled ? value : innerNum;

    const commit = (val) => {
      let next = val;
      if (next !== null && next !== undefined && next !== "") {
        const n = Number(next);
        if (Number.isNaN(n)) return;
        next = n;
        if (min !== undefined && next < min) next = min;
        if (max !== undefined && next > max) next = max;
      } else {
        next = null;
      }
      if (!isControlled) setInnerNum(next);
      onChange?.(next);
    };

    const displayValue = focused
      ? rawText
      : currentNum === null || currentNum === undefined || currentNum === ""
      ? ""
      : formatter
      ? formatter(currentNum)
      : String(currentNum);

    const handleStep = (delta) => {
      if (disabled || readOnly) return;
      const base =
        currentNum === null || currentNum === undefined || Number.isNaN(Number(currentNum))
          ? min !== undefined
            ? Number(min)
            : 0
          : Number(currentNum);
      commit(base + delta);
    };

    const core = (
      <div
        style={!addonBefore && !addonAfter ? style : undefined}
        className={cn(
          BASE_WRAPPER,
          "gap-1.5 overflow-hidden",
          SIZE_MAP[size] || SIZE_MAP.middle,
          "pr-1",
          disabled && "bg-[#f4f4f5] opacity-65 cursor-not-allowed",
          addonBefore && "rounded-l-none",
          addonAfter && "rounded-r-none",
          status === "error" && "border-[#dc2626] focus-within:border-[#dc2626]",
          !addonBefore && !addonAfter && className
        )}
      >
        {prefix && <span className="text-[#71717a] text-xs shrink-0">{prefix}</span>}
        <input
          ref={ref}
          type="text"
          inputMode="decimal"
          value={displayValue}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
          onFocus={(e) => {
            setFocused(true);
            setRawText(
              currentNum === null || currentNum === undefined ? "" : String(currentNum)
            );
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            const cleaned = parser ? parser(rawText) : rawText.replace(/,/g, "");
            if (cleaned === "" || cleaned === "-") {
              commit(null);
            } else {
              commit(cleaned);
            }
            onBlur?.(e);
          }}
          onChange={(e) => {
            const text = e.target.value;
            setRawText(text);
            const parsed = parser ? parser(text) : text.replace(/,/g, "");
            if (parsed === "") {
              if (!isControlled) setInnerNum(null);
              onChange?.(null);
            } else if (!Number.isNaN(Number(parsed)) && !text.endsWith(".")) {
              if (!isControlled) setInnerNum(Number(parsed));
              onChange?.(Number(parsed));
            }
          }}
          className={cn(BASE_CONTROL, "font-mono tabular-nums")}
          {...props}
        />
        {suffix && <span className="text-[#71717a] text-xs shrink-0">{suffix}</span>}
        {controls && !disabled && !readOnly && (
          <div className="flex flex-col shrink-0 -mr-0.5 border-0 border-l border-solid border-[#f4f4f5] pl-0.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Tăng"
              onClick={() => handleStep(Number(step) || 1)}
              className="flex items-center justify-center w-4 h-3.5 bg-transparent border-0 p-0 text-[#71717a] hover:text-[#09090b] cursor-pointer"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Giảm"
              onClick={() => handleStep(-(Number(step) || 1))}
              className="flex items-center justify-center w-4 h-3.5 bg-transparent border-0 p-0 text-[#71717a] hover:text-[#09090b] cursor-pointer"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );

    if (!addonBefore && !addonAfter) return core;

    return (
      <div className={cn("flex items-stretch w-full", className)} style={style}>
        {addonBefore && (
          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-solid border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b] shrink-0">
            {addonBefore}
          </span>
        )}
        <div className="flex-1 min-w-0">{core}</div>
        {addonAfter && (
          <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-solid border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b] shrink-0">
            {addonAfter}
          </span>
        )}
      </div>
    );
  }
);
InputNumber.displayName = "InputNumber";

export default Input;
