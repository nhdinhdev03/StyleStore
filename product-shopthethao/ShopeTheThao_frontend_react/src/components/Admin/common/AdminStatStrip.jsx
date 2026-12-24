import React from "react";

/**
 * Unified Admin KPI Statistics Strip — matches the Invoices operations card design.
 * Supports 2, 3, or 4 cards, optional click-to-filter active states, status dots, and loading skeletons.
 */
const TONE_MAP = {
  neutral: {
    activeBorder: "border-[#0B1324] ring-2 ring-[#0B1324]/15 bg-[#F8FAFC]",
    iconWrap: "bg-[#F1F5F9] text-[#0B1324]",
    valueColor: "text-[#0B1324]",
    dotColor: "bg-[#64748B]",
  },
  amber: {
    activeBorder: "border-[#F59E0B] ring-2 ring-[#F59E0B]/20 bg-[#FFFBEB]/60",
    iconWrap: "bg-[#FEF3C7] text-[#B45309]",
    valueColor: "text-[#B45309]",
    dotColor: "bg-[#D97706]",
  },
  blue: {
    activeBorder: "border-[#3B82F6] ring-2 ring-[#3B82F6]/20 bg-[#EFF6FF]/60",
    iconWrap: "bg-[#DBEAFE] text-[#1D4ED8]",
    valueColor: "text-[#1D4ED8]",
    dotColor: "bg-[#2563EB]",
  },
  green: {
    activeBorder: "border-[#10B981] ring-2 ring-[#10B981]/20 bg-[#ECFDF5]/60",
    iconWrap: "bg-[#D1FAE5] text-[#047857]",
    valueColor: "text-[#047857]",
    dotColor: "bg-[#059669]",
  },
  red: {
    activeBorder: "border-[#EF4444] ring-2 ring-[#EF4444]/20 bg-[#FEF2F2]/60",
    iconWrap: "bg-[#FEE2E2] text-[#B91C1C]",
    valueColor: "text-[#B91C1C]",
    dotColor: "bg-[#DC2626]",
  },
  purple: {
    activeBorder: "border-[#8B5CF6] ring-2 ring-[#8B5CF6]/20 bg-[#F5F3FF]/60",
    iconWrap: "bg-[#EDE9FE] text-[#6D28D9]",
    valueColor: "text-[#6D28D9]",
    dotColor: "bg-[#7C3AED]",
  },
};

const GRID_COLS = {
  2: "grid-cols-1 min-[340px]:grid-cols-2",
  3: "grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-1 min-[350px]:grid-cols-2 lg:grid-cols-4",
};

const AdminStatStrip = ({
  items = [],
  activeKey = null,
  loading = false,
  className = "mb-4",
}) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  const colClass =
    GRID_COLS[items.length] ||
    (items.length === 3 ? GRID_COLS[3] : GRID_COLS[4]);

  return (
    <div className={`grid ${colClass} gap-2 sm:gap-3 ${className}`}>
      {items.map((item, idx) => {
        const tone = TONE_MAP[item.tone || "neutral"] || TONE_MAP.neutral;
        const isActive =
          activeKey !== null &&
          activeKey !== undefined &&
          item.key !== undefined &&
          activeKey === item.key;
        const isInteractive = typeof item.onClick === "function";
        const Icon = item.icon;
        const formattedValue =
          item.value === null || item.value === undefined
            ? "—"
            : typeof item.value === "number"
            ? item.value.toLocaleString("vi-VN")
            : item.value;

        const CardTag = isInteractive ? "button" : "div";
        const spanLastThree =
          items.length === 3 && idx === 2 ? "min-[360px]:col-span-2 sm:col-span-1" : "";

        return (
          <CardTag
            key={item.key || item.label}
            type={isInteractive ? "button" : undefined}
            onClick={item.onClick}
            className={`text-left p-2.5 sm:p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-1.5 min-w-0 h-full ${spanLastThree} ${
              isInteractive ? "cursor-pointer" : ""
            } ${
              isActive
                ? tone.activeBorder
                : isInteractive
                ? "bg-[#FAFBFD] border-[#E2E8F0] hover:bg-white hover:border-[#CBD5E1]"
                : "bg-[#FAFBFD] border-[#E2E8F0]"
            }`}
          >
            {/* Top row: Full readable label + compact icon */}
            <div className="flex items-start justify-between gap-1.5 w-full min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-[#64748B] leading-snug min-w-0 flex-1">
                {item.dot && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${tone.dotColor} ${
                      item.pulse ? "ss-live-dot" : ""
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span className="break-words">{item.label}</span>
              </div>
              {Icon && (
                <span
                  className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${tone.iconWrap}`}
                  aria-hidden="true"
                >
                  <Icon className="w-3.5 h-3.5 sm:w-[17px] sm:h-[17px]" strokeWidth={2.2} />
                </span>
              )}
            </div>

            {/* Full-width value & hint — zero truncation of numbers on 320px/360px phones */}
            <div className="min-w-0 w-full">
              {loading ? (
                <div className="h-6 sm:h-7 w-14 sm:w-16 rounded-md bg-[#E2E8F0] animate-pulse" />
              ) : (
                <div
                  className={`font-mono font-extrabold tabular-nums leading-tight break-words ${
                    item.valueSize === "md"
                      ? "text-[14px] min-[380px]:text-[16px] sm:text-[20px]"
                      : "text-[20px] sm:text-2xl"
                  } ${
                    item.highlightValue !== false ? tone.valueColor : "text-[#0B1324]"
                  }`}
                >
                  {formattedValue}
                </div>
              )}
              {item.hint && (
                <div className="text-[10.5px] sm:text-[11px] text-[#64748B] leading-snug mt-0.5 break-words">
                  {item.hint}
                </div>
              )}
            </div>
          </CardTag>
        );
      })}
    </div>
  );
};

export default AdminStatStrip;
