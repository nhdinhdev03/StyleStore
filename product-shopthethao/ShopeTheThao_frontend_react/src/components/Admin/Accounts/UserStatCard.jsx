import React from "react";
import { ArrowUpRight } from "lucide-react";

const TONE_CLASSES = {
  neutral: {
    value: "text-[#09090b]",
    iconBox: "bg-[#f4f4f5] text-[#18181b]",
    action: "text-[#18181b]",
  },
  success: {
    value: "text-[#09090b]",
    iconBox: "bg-[#dcfce7] text-[#15803d]",
    action: "text-[#15803d]",
  },
  warning: {
    value: "text-[#09090b]",
    iconBox: "bg-[#fef3c7] text-[#b45309]",
    action: "text-[#b45309]",
  },
  danger: {
    value: "text-[#09090b]",
    iconBox: "bg-[#fee2e2] text-[#b91c1c]",
    action: "text-[#b91c1c]",
  },
  info: {
    value: "text-[#09090b]",
    iconBox: "bg-[#dbeafe] text-[#1d4ed8]",
    action: "text-[#1d4ed8]",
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
  const palette = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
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
      className={`group h-full rounded-lg border border-[#e4e4e7] bg-white p-3 sm:p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors flex flex-col justify-between gap-2 min-w-0 ${
        isClickable
          ? "cursor-pointer hover:border-[#a1a1aa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181b]/20"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2 w-full min-w-0">
        <div className="text-[11px] sm:text-xs font-medium text-[#71717a] leading-snug break-words min-w-0 flex-1">
          {title}
        </div>
        {icon && (
          <span
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md inline-flex items-center justify-center shrink-0 ${palette.iconBox}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      <div className="min-w-0 w-full">
        {loading ? (
          <div className="h-6 sm:h-7 w-14 rounded-md bg-[#f4f4f5] animate-pulse" />
        ) : (
          <div
            className={`text-[20px] sm:text-2xl font-mono font-bold tracking-tight tabular-nums leading-tight ${palette.value}`}
          >
            {Number(value ?? 0).toLocaleString("vi-VN")}
          </div>
        )}
        {subtitle && !isClickable && (
          <div className="text-[11px] text-[#71717a] leading-snug mt-0.5 break-words">
            {subtitle}
          </div>
        )}
      </div>

      {isClickable && (
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-[#71717a] pt-0.5">
          <span className="leading-snug break-words">{subtitle || ""}</span>
          <span className={`inline-flex shrink-0 items-center gap-0.5 font-medium ${palette.action}`}>
            {actionLabel || "Xem"}
            <ArrowUpRight size={12} strokeWidth={2} aria-hidden="true" />
          </span>
        </div>
      )}
    </div>
  );
};

export default UserStatCard;
