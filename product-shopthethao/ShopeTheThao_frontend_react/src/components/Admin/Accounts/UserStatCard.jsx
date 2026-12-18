import React from "react";
import { ArrowUpRight } from "lucide-react";

const TONE_CLASSES = {
  neutral: {
    value: "text-ink",
    iconBox: "bg-surface-subtle text-ink",
    action: "text-ink",
  },
  success: {
    value: "text-[var(--ss-success)]",
    iconBox: "bg-[var(--ss-success-bg)] text-[var(--ss-success)]",
    action: "text-[var(--ss-success)]",
  },
  warning: {
    value: "text-[var(--ss-warning)]",
    iconBox: "bg-[var(--ss-warning-bg)] text-[var(--ss-warning)]",
    action: "text-[var(--ss-warning)]",
  },
  danger: {
    value: "text-[var(--ss-danger)]",
    iconBox: "bg-[var(--ss-danger-bg)] text-[var(--ss-danger)]",
    action: "text-[var(--ss-danger)]",
  },
  info: {
    value: "text-[var(--ss-info)]",
    iconBox: "bg-[var(--ss-info-bg)] text-[var(--ss-info)]",
    action: "text-[var(--ss-info)]",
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
      className={`h-full rounded-lg border border-line bg-surface px-4 py-3.5 transition-[border-color,box-shadow] duration-fast ${
        isClickable
          ? "cursor-pointer hover:border-brand hover:shadow-ss-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-ink-muted truncate">{title}</div>
          <div
            className={`mt-1.5 text-2xl font-mono font-bold tracking-tight tabular-nums leading-tight ${palette.value}`}
          >
            {loading ? "—" : Number(value ?? 0).toLocaleString("vi-VN")}
          </div>
        </div>
        {icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${palette.iconBox}`}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>

      {(subtitle || isClickable) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="truncate">{subtitle || ""}</span>
          {isClickable && (
            <span
              className={`inline-flex shrink-0 items-center gap-0.5 font-semibold ${palette.action}`}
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
