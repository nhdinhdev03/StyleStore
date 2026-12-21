import React from "react";
import { ArrowUpRight } from "lucide-react";

const TONE_CLASSES = {
  neutral: {
    value: "text-[#0B1324]",
    iconBox: "bg-[#F1F5F9] text-[#0B1324]",
    action: "text-[#0B1324]",
  },
  success: {
    value: "text-[#047857]",
    iconBox: "bg-[#D1FAE5] text-[#047857]",
    action: "text-[#047857]",
  },
  warning: {
    value: "text-[#B45309]",
    iconBox: "bg-[#FEF3C7] text-[#B45309]",
    action: "text-[#B45309]",
  },
  danger: {
    value: "text-[#B91C1C]",
    iconBox: "bg-[#FEE2E2] text-[#B91C1C]",
    action: "text-[#B91C1C]",
  },
  info: {
    value: "text-[#1D4ED8]",
    iconBox: "bg-[#DBEAFE] text-[#1D4ED8]",
    action: "text-[#1D4ED8]",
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
      className={`group h-full rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-2.5 sm:p-3.5 transition-all flex flex-col justify-between gap-1.5 min-w-0 ${
        isClickable
          ? "cursor-pointer hover:bg-white hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1324]/30"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-1.5 w-full min-w-0">
        <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-[#64748B] leading-snug break-words min-w-0 flex-1">
          {title}
        </div>
        {icon && (
          <span
            className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${palette.iconBox}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      <div className="min-w-0 w-full">
        {loading ? (
          <div className="h-6 sm:h-7 w-14 rounded-md bg-[#E2E8F0] animate-pulse" />
        ) : (
          <div
            className={`text-[20px] sm:text-2xl font-mono font-extrabold tabular-nums leading-tight ${palette.value}`}
          >
            {Number(value ?? 0).toLocaleString("vi-VN")}
          </div>
        )}
        {subtitle && !isClickable && (
          <div className="text-[10.5px] sm:text-[11px] text-[#64748B] leading-snug mt-0.5 break-words">
            {subtitle}
          </div>
        )}
      </div>

      {isClickable && (
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] sm:text-[11px] text-[#64748B] pt-0.5">
          <span className="leading-snug break-words">{subtitle || ""}</span>
          <span className={`inline-flex shrink-0 items-center gap-0.5 font-semibold ${palette.action}`}>
            {actionLabel || "Xem"}
            <ArrowUpRight size={12} strokeWidth={2.2} aria-hidden="true" />
          </span>
        </div>
      )}
    </div>
  );
};

export default UserStatCard;
