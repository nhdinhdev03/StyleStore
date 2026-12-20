import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "ss-btn-sheen bg-brand text-ink-inverse border border-brand [box-shadow:var(--ss-btn-shadow,none)] hover:bg-brand-hover hover:border-brand-hover active:scale-[0.985]",
  accent:
    "ss-btn-sheen bg-accent text-ink-inverse border border-accent [box-shadow:var(--ss-btn-shadow,none)] hover:bg-accent-hover hover:border-accent-hover active:scale-[0.985]",
  secondary:
    "bg-surface text-ink border border-line-strong hover:bg-surface-subtle hover:border-brand active:scale-[0.985]",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-surface-subtle active:scale-[0.985]",
  danger:
    "bg-[var(--ss-danger)] text-white border border-[var(--ss-danger)] hover:opacity-95 active:scale-[0.985]",
  "danger-outline":
    "bg-transparent text-[var(--ss-danger)] border border-[var(--ss-danger-border)] hover:bg-[var(--ss-danger-bg)] active:scale-[0.985]",
};

const SIZE_CLASSES = {
  sm: "min-h-[38px] px-3.5 text-xs gap-1.5 [border-radius:var(--ss-control-radius,6px)]",
  md: "min-h-[44px] px-4 sm:px-5 text-sm gap-2 [border-radius:var(--ss-control-radius,6px)]",
  lg: "min-h-[48px] sm:min-h-[52px] px-5 sm:px-7 text-sm gap-2 [border-radius:var(--ss-control-radius,6px)]",
  icon: "min-h-[44px] min-w-[44px] p-0 [border-radius:var(--ss-control-radius,6px)]",
  "icon-sm": "min-h-[38px] min-w-[38px] p-0 [border-radius:var(--ss-control-radius,6px)]",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon = null,
    rightIcon = null,
    type = "button",
    className = "",
    children,
    ...rest
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        "inline-flex items-center justify-center font-semibold tracking-[-0.01em] whitespace-nowrap select-none",
        "transition-[background-color,border-color,color,transform,opacity] duration-fast ease-editorial",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
        "disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100",
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {leftIcon}
          </span>
        )
      )}
      {children}
      {!loading && rightIcon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {rightIcon}
        </span>
      )}
    </button>
  );
});

export default Button;
