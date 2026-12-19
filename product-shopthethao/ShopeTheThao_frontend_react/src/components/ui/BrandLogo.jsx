import React from "react";

const SIZE_CLASSES = {
  xs: "w-6 h-6 rounded",
  sm: "w-8 h-8 rounded-sm",
  md: "w-9 h-9 rounded-sm",
  lg: "w-12 h-12 rounded-md",
  xl: "w-14 h-14 rounded-lg",
};

/**
 * Unified StyleStore Brand Logo backed by public/logo.png.
 * Ensures 100% consistent visual identity across Storefront, Auth, Admin, Loading, and Print views.
 */
export const BrandLogo = ({
  size = "md",
  variant = "light",
  withText = true,
  subtitle = "",
  compactMobile = false,
  className = "",
  imgClassName = "",
}) => {
  const isDark = variant === "dark";
  const boxSize = compactMobile
    ? "w-8 h-8 sm:w-9 sm:h-9 rounded-sm"
    : SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      className={`inline-flex items-center ${
        compactMobile ? "gap-1.5 sm:gap-2.5" : "gap-2.5"
      } min-w-0 ${className}`.trim()}
    >
      <img
        src="/logo.png"
        alt="StyleStore"
        loading="eager"
        className={`${boxSize} object-cover shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${
          isDark
            ? "border border-white/15 shadow-sm"
            : "border border-line/70 shadow-ss-xs"
        } ${imgClassName}`.trim()}
      />
      {withText && (
        <span className="flex flex-col leading-none min-w-0">
          <span
            className={`font-display font-extrabold tracking-[-0.03em] whitespace-nowrap truncate ${
              compactMobile
                ? "text-[15px] sm:text-[18px]"
                : size === "sm"
                ? "text-sm"
                : "text-base sm:text-[18px]"
            } ${isDark ? "text-white" : "text-ink"}`}
          >
            STYLE
            <span className={isDark ? "text-[var(--ss-accent-bright,#ff4d5a)]" : "text-accent"}>
              STORE
            </span>
          </span>
          {subtitle && (
            <span
              className={`${
                compactMobile ? "hidden sm:block" : ""
              } text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.18em] mt-0.5 truncate ${
                isDark ? "text-white/55" : "text-ink-muted"
              }`.trim()}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
