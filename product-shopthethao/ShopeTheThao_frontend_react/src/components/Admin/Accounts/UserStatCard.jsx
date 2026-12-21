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
      className={`group h-full rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 transition-all flex flex-col justify-between gap-2 ${
        isClickable
          ? "cursor-pointer hover:bg-white hover:border-[#CBD5E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1324]/30"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] truncate">
            {title}
          </div>
          {loading ? (
            <div className="h-7 w-14 rounded-md bg-[#E2E8F0] animate-pulse mt-1.5" />
          ) : (
            <div
              className={`mt-1 text-2xl font-mono font-extrabold tabular-nums leading-tight ${palette.value}`}
            >
              {Number(value ?? 0).toLocaleString("vi-VN")}
            </div>
          )}
          {subtitle && !isClickable && (
            <div className="text-[11px] text-[#64748B] truncate mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
        {icon && (
          <span
            className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${palette.iconBox}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      {isClickable && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span className="truncate">{subtitle || ""}</span>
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
