import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "ss-btn-sheen bg-brand text-ink-inverse border border-brand hover:bg-brand-hover hover:border-brand-hover active:scale-[0.98]",
  accent:
    "ss-btn-sheen bg-accent text-ink-inverse border border-accent hover:bg-accent-hover hover:border-accent-hover active:scale-[0.98]",
  secondary:
    "bg-surface text-ink border border-line-strong hover:bg-surface-subtle hover:border-brand active:scale-[0.98]",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-surface-subtle active:scale-[0.98]",
  danger:
    "bg-[var(--ss-danger)] text-white border border-[var(--ss-danger)] hover:opacity-90 active:scale-[0.98]",
  "danger-outline":
    "bg-transparent text-[var(--ss-danger)] border border-[var(--ss-danger-border)] hover:bg-[var(--ss-danger-bg)] active:scale-[0.98]",
};

const SIZE_CLASSES = {
  sm: "min-h-[36px] px-3.5 text-xs gap-1.5 rounded-sm",
  md: "min-h-[44px] px-5 text-sm gap-2 rounded-sm",
  lg: "min-h-[50px] px-7 text-sm gap-2.5 rounded-sm",
  icon: "min-h-[44px] min-w-[44px] p-0 rounded-sm",
  "icon-sm": "min-h-[36px] min-w-[36px] p-0 rounded-sm",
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
        "inline-flex items-center justify-center font-medium tracking-[-0.01em] select-none",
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
