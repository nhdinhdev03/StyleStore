import React from "react";
import { ArrowUpRight } from "lucide-react";

const TONE_CLASSES = {
  neutral: {
    value: "text-[#0B1324]",
    iconBox: "bg-[#0B1324]/[0.06] text-[#0B1324] ring-1 ring-[#0B1324]/10",
    glow: "radial-gradient(circle at top right, rgba(11,19,36,0.06), transparent 65%)",
    action: "text-[#0B1324]",
  },
  success: {
    value: "text-[#047857]",
    iconBox: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#A7F3D0]",
    glow: "radial-gradient(circle at top right, rgba(4,120,87,0.08), transparent 65%)",
    action: "text-[#047857]",
  },
  warning: {
    value: "text-[#B45309]",
    iconBox: "bg-[#FFFBEB] text-[#B45309] ring-1 ring-[#FDE68A]",
    glow: "radial-gradient(circle at top right, rgba(217,119,6,0.09), transparent 65%)",
    action: "text-[#B45309]",
  },
  danger: {
    value: "text-[#B91C1C]",
    iconBox: "bg-[#FEF2F2] text-[#B91C1C] ring-1 ring-[#FECACA]",
    glow: "radial-gradient(circle at top right, rgba(185,28,28,0.08), transparent 65%)",
    action: "text-[#B91C1C]",
  },
  info: {
    value: "text-[#1D4ED8]",
    iconBox: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
    glow: "radial-gradient(circle at top right, rgba(29,78,216,0.08), transparent 65%)",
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
      style={{ backgroundImage: palette.glow }}
      className={`group h-full rounded-2xl border border-[#0B1324]/[0.08] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(11,19,36,0.03),0_6px_18px_-10px_rgba(11,19,36,0.08)] transition-all duration-fast ${
        isClickable
          ? "cursor-pointer hover:border-[#0B1324]/20 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_-6px_rgba(11,19,36,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-muted truncate">
            {title}
          </div>
          <div
            className={`mt-2 text-2xl font-mono font-extrabold tracking-tight tabular-nums leading-none ${palette.value}`}
          >
            {loading ? "—" : Number(value ?? 0).toLocaleString("vi-VN")}
          </div>
        </div>
        {icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-fast ${
              isClickable ? "group-hover:scale-105" : ""
            } ${palette.iconBox}`}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>

      {(subtitle || isClickable) && (
        <div className="mt-3 pt-2.5 border-t border-[#0B1324]/[0.05] flex items-center justify-between gap-2 text-[11.5px] text-ink-muted">
          <span className="truncate">{subtitle || ""}</span>
          {isClickable && (
            <span
              className={`inline-flex shrink-0 items-center gap-0.5 font-semibold ${palette.action}`}
            >
              {actionLabel || "Xem danh sách"}
              <ArrowUpRight size={13} strokeWidth={2.2} aria-hidden="true" />
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default UserStatCard;
