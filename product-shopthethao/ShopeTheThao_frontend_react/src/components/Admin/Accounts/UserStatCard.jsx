import React from "react";
import { ArrowUpRight } from "lucide-react";

const TONE_STYLES = {
  neutral: {
    value: "#141413",
    iconBg: "#f5f5f3",
    iconColor: "#141413",
  },
  success: {
    value: "#15803d",
    iconBg: "#f0fdf4",
    iconColor: "#15803d",
  },
  warning: {
    value: "#b45309",
    iconBg: "#fffbeb",
    iconColor: "#b45309",
  },
  danger: {
    value: "#b91c1c",
    iconBg: "#fef2f2",
    iconColor: "#b91c1c",
  },
  info: {
    value: "#1d4ed8",
    iconBg: "#eff6ff",
    iconColor: "#1d4ed8",
  },
};

const UserStatCard = ({
  title,
  value,
  subtitle,
  icon,
  tone = "neutral",
  loading = false,
  onClick,
  actionLabel,
}) => {
  const palette = TONE_STYLES[tone] || TONE_STYLES.neutral;
  const isClickable = typeof onClick === "function";

  const handleKeyDown = (event) => {
    if (!isClickable) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={isClickable ? onClick : undefined}
      onKeyDown={handleKeyDown}
      className={`h-full rounded-xl border border-[#e7e5e0] bg-white px-4 py-3.5 transition-all duration-150 ${
        isClickable
          ? "cursor-pointer hover:border-[#141413] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#141413]"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-[#6b6a65] truncate">{title}</div>
          <div
            className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums"
            style={{ color: palette.value, lineHeight: 1.15 }}
          >
            {loading ? "—" : Number(value ?? 0).toLocaleString("vi-VN")}
          </div>
        </div>
        {icon && (
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: palette.iconBg, color: palette.iconColor }}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>

      {(subtitle || isClickable) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[#6b6a65]">
          <span className="truncate">{subtitle || ""}</span>
          {isClickable && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 font-medium"
              style={{ color: palette.iconColor }}
            >
              {actionLabel || "Xem danh sách"}
              <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default UserStatCard;
