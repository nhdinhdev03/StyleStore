import React, { forwardRef, useId, useState } from "react";
import { AlertCircle, ChevronDown, Eye, EyeOff, Check } from "lucide-react";

const baseInputClasses = (hasError, disabled, density = "user") =>
  [
    density === "admin" ? "min-h-[38px] py-2 text-base md:text-sm" : "min-h-[46px] py-2.5 text-[16px] md:text-sm",
    "w-full bg-surface-subtle/60 text-ink [border-radius:var(--ss-field-radius,10px)] border px-3.5",
    "placeholder:text-ink-muted/85 transition-[border-color,box-shadow,background-color] duration-fast",
    "focus:outline-none focus:bg-surface focus:border-brand focus:ring-2 focus:ring-brand/10",
    hasError
      ? "bg-[#FEF2F2]/40 border-[var(--ss-danger)] focus:bg-surface focus:border-[var(--ss-danger)] focus:ring-[var(--ss-danger)]/15"
      : "border-line-strong hover:border-brand/60 hover:bg-surface",
    disabled ? "bg-surface-subtle text-ink-muted cursor-not-allowed border-line" : "",
  ]
    .filter(Boolean)
    .join(" ");

export const FieldWrapper = ({
  id,
  label,
  required,
  hint,
  error,
  children,
  className = "",
}) => {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-secondary"
        >
          {label}
          {required && (
            <span className="text-[var(--ss-danger)] ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {typeof children === "function"
        ? children({
            id,
            describedBy: [errorId, hintId].filter(Boolean).join(" ") || undefined,
          })
        : children}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-[var(--ss-danger)] mt-0.5"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
};

export const Input = forwardRef(function Input(
  {
    id: propId,
    label,
    required,
    hint,
    error,
    leftIcon,
    rightElement,
    type = "text",
    className = "",
    inputClassName = "",
    disabled,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = propId || autoId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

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
        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="pointer-events-none absolute left-3.5 text-ink-muted flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            type={resolvedType}
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            required={required}
            className={[
              baseInputClasses(Boolean(error), disabled),
              leftIcon ? "pl-10" : "",
              isPassword || rightElement ? "pr-11" : "",
              inputClassName,
            ]
              .filter(Boolean)
              .join(" ")}
            {...rest}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-xs text-ink-muted hover:text-ink bg-transparent border-0"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
          {!isPassword && rightElement && (
            <div className="absolute right-2 flex items-center">{rightElement}</div>
          )}
        </div>
      )}
    </FieldWrapper>
  );
});

export const TextArea = forwardRef(function TextArea(
  {
    id: propId,
    label,
    required,
    hint,
    error,
    rows = 3,
    className = "",
    textareaClassName = "",
    disabled,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = propId || autoId;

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
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          required={required}
          className={`${baseInputClasses(Boolean(error), disabled)} min-h-[88px] ${
            textareaClassName || "resize-y"
          }`}
          {...rest}
        />
      )}
    </FieldWrapper>
  );
});

export const Select = forwardRef(function Select(
  {
    id: propId,
    label,
    required,
    hint,
    error,
    options = [],
    placeholder,
    className = "",
    disabled,
    children,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = propId || autoId;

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
        <div className="relative">
          <select
            ref={ref}
            id={id}
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            required={required}
            className={`${baseInputClasses(Boolean(error), disabled)} appearance-none pr-10 cursor-pointer`}
            {...rest}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.length > 0
              ? options.map((opt) => (
                  <option
                    key={opt.value ?? opt}
                    value={opt.value ?? opt}
                    disabled={opt.disabled}
                  >
                    {opt.label ?? opt}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted"
            aria-hidden="true"
          />
        </div>
      )}
    </FieldWrapper>
  );
});

export const Checkbox = ({
  id: propId,
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className = "",
  ...rest
}) => {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-start gap-2.5 cursor-pointer select-none min-h-[32px] ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      } ${className}`}
    >
      <span className="relative flex items-center justify-center mt-0.5">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="peer sr-only"
          {...rest}
        />
        <span
          aria-hidden="true"
          className={[
            "w-5 h-5 [border-radius:var(--ss-radius-xs,4px)] border flex items-center justify-center transition-all duration-fast",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2",
            checked
              ? "bg-brand border-brand text-ink-inverse"
              : "bg-surface border-line-strong hover:border-brand",
          ].join(" ")}
        >
          {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
        </span>
      </span>
      {(label || description) && (
        <span className="flex flex-col text-sm leading-snug text-ink">
          {label && <span className="font-medium">{label}</span>}
          {description && (
            <span className="text-xs text-ink-muted mt-0.5">{description}</span>
          )}
        </span>
      )}
    </label>
  );
};

export const RadioGroup = ({
  name,
  value,
  onChange,
  options = [],
  label,
  orientation = "vertical",
  className = "",
}) => {
  return (
    <fieldset className={`border-0 p-0 m-0 ${className}`}>
      {label && (
        <legend className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-secondary mb-2.5">
          {label}
        </legend>
      )}
      <div
        className={
          orientation === "horizontal"
            ? "flex flex-wrap gap-3"
            : "flex flex-col gap-2.5"
        }
      >
        {options.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <label
              key={opt.value}
              className={[
                "flex items-start gap-3 p-3.5 [border-radius:var(--ss-radius-md,10px)] border cursor-pointer transition-all duration-fast",
                isSelected
                  ? "border-brand bg-surface-subtle"
                  : "border-line bg-surface hover:border-line-strong",
                opt.disabled ? "opacity-50 cursor-not-allowed" : "",
              ].join(" ")}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={isSelected}
                disabled={opt.disabled}
                onChange={() => !opt.disabled && onChange(opt.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={[
                  "mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                  isSelected ? "border-brand" : "border-line-control",
                ].join(" ")}
              >
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-brand" />
                )}
              </span>
              <span className="flex-1 min-w-0">
                <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ink">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {opt.icon && (
                      <span className="text-ink-secondary shrink-0" aria-hidden="true">
                        {opt.icon}
                      </span>
                    )}
                    <span className="leading-snug truncate">{opt.label}</span>
                  </span>
                  {opt.badge && (
                    <span className="shrink-0 text-[10.5px] font-mono font-bold uppercase tracking-[0.04em] px-1.5 py-0.5 border border-line bg-canvas text-ink-secondary whitespace-nowrap">
                      {opt.badge}
                    </span>
                  )}
                </span>
                {opt.description && (
                  <span className="block text-xs text-ink-muted mt-0.5">
                    {opt.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};
