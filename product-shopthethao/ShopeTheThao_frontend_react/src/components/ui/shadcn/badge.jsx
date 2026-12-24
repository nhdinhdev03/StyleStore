import React from "react";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "utils/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border border-solid px-2 py-0.5 text-[11px] font-medium leading-4 transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#18181b] text-[#fafafa]",
        secondary: "border-[#e4e4e7] bg-[#f4f4f5] text-[#18181b]",
        outline: "border-[#e4e4e7] bg-white text-[#09090b]",
        success: "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]",
        warning: "border-[#fde68a] bg-[#fffbeb] text-[#b45309]",
        destructive: "border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]",
        info: "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
        purple: "border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9]",
        cyan: "border-[#a5f3fc] bg-[#ecfeff] text-[#0e7490]",
        magenta: "border-[#fbcfe8] bg-[#fdf2f8] text-[#be185d]",
        orange: "border-[#fed7aa] bg-[#fff7ed] text-[#c2410c]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

const COLOR_TO_VARIANT = {
  green: "success",
  success: "success",
  lime: "success",
  emerald: "success",
  red: "destructive",
  error: "destructive",
  volcano: "destructive",
  crimson: "destructive",
  gold: "warning",
  warning: "warning",
  amber: "warning",
  yellow: "warning",
  orange: "orange",
  blue: "info",
  processing: "info",
  geekblue: "info",
  cyan: "cyan",
  purple: "purple",
  magenta: "magenta",
  pink: "magenta",
  default: "secondary",
};

const isCustomCssColor = (val) =>
  typeof val === "string" &&
  (val.startsWith("#") || val.startsWith("rgb") || val.startsWith("hsl"));

export const Tag = React.forwardRef(
  (
    {
      className,
      color = "default",
      variant,
      icon = null,
      closable = false,
      onClose,
      bordered = true,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const customColor = !variant && isCustomCssColor(color);
    const resolvedVariant =
      variant || (customColor ? "outline" : COLOR_TO_VARIANT[color] || "secondary");

    const mergedStyle = customColor
      ? {
          borderColor: `${color}40`,
          backgroundColor: `${color}14`,
          color,
          ...style,
        }
      : style;

    return (
      <span
        ref={ref}
        style={mergedStyle}
        className={cn(
          badgeVariants({ variant: resolvedVariant }),
          !bordered && "border-transparent",
          className
        )}
        {...props}
      >
        {icon && <span className="inline-flex items-center shrink-0 [&_svg]:w-3 [&_svg]:h-3">{icon}</span>}
        {children}
        {closable && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose?.(e);
            }}
            aria-label="Xóa nhãn"
            className="ml-0.5 -mr-0.5 inline-flex items-center justify-center rounded-sm bg-transparent border-0 p-0 opacity-65 hover:opacity-100 cursor-pointer text-current"
          >
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        )}
      </span>
    );
  }
);
Tag.displayName = "Tag";

const STATUS_DOT = {
  success: "bg-[#16a34a]",
  processing: "bg-[#2563eb]",
  error: "bg-[#dc2626]",
  warning: "bg-[#d97706]",
  default: "bg-[#a1a1aa]",
};

export const Badge = React.forwardRef(
  (
    {
      className,
      variant,
      count,
      overflowCount = 99,
      showZero = false,
      dot = false,
      status,
      text,
      color,
      size = "default",
      offset,
      children,
      ...props
    },
    ref
  ) => {
    // Status dot + text mode
    if (status && !children) {
      return (
        <span
          ref={ref}
          className={cn("inline-flex items-center gap-1.5 text-xs text-[#09090b]", className)}
          {...props}
        >
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0",
              color ? "" : STATUS_DOT[status] || STATUS_DOT.default
            )}
            style={color ? { backgroundColor: color } : undefined}
          />
          {text && <span>{text}</span>}
        </span>
      );
    }

    // Counter / Dot wrapper mode
    const hasCounterProps =
      count !== undefined || dot === true;
    if (hasCounterProps && children) {
      const numericCount = Number(count);
      const showPill =
        dot || (count !== undefined && (showZero ? true : numericCount > 0 || (typeof count !== "number" && Boolean(count))));
      const displayCount =
        typeof count === "number" && count > overflowCount
          ? `${overflowCount}+`
          : count;

      const offsetStyle =
        Array.isArray(offset) && offset.length === 2
          ? { transform: `translate(calc(45% + ${offset[0]}px), calc(-45% + ${offset[1]}px))` }
          : undefined;

      return (
        <span ref={ref} className={cn("relative inline-flex shrink-0", className)} {...props}>
          {children}
          {showPill &&
            (dot ? (
              <span
                style={{ backgroundColor: color || "#dc2626", ...offsetStyle }}
                className="absolute top-0 right-0 w-2 h-2 rounded-full ring-2 ring-white translate-x-1/3 -translate-y-1/3 pointer-events-none"
              />
            ) : (
              <span
                style={{ backgroundColor: color || "#dc2626", ...offsetStyle }}
                className={cn(
                  "ss-badge-count absolute top-0 right-0 inline-flex items-center justify-center rounded-full text-white font-semibold leading-none tabular-nums ring-2 ring-white translate-x-[42%] -translate-y-[42%] pointer-events-none",
                  size === "small"
                    ? "min-w-[16px] h-[16px] px-1 text-[9.5px]"
                    : "min-w-[18px] h-[18px] px-1.5 text-[10px]"
                )}
              >
                {displayCount}
              </span>
            ))}
        </span>
      );
    }

    if (hasCounterProps && !children) {
      const numericCount = Number(count);
      if (!dot && !showZero && numericCount <= 0) return null;
      return (
        <span
          ref={ref}
          style={color ? { backgroundColor: color } : undefined}
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-[#18181b] text-[#fafafa] text-[10px] font-semibold px-1.5 min-w-[18px] h-[18px] leading-none tabular-nums",
            className
          )}
          {...props}
        >
          {typeof count === "number" && count > overflowCount ? `${overflowCount}+` : count}
        </span>
      );
    }

    // Standard shadcn Badge
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant: variant || "default" }), className)}
        {...props}
      >
        {children}
      </span>
    );
  }
);
Badge.displayName = "Badge";

export const ShadcnBadge = ({ className, variant = "default", ...props }) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
);

export default Badge;
