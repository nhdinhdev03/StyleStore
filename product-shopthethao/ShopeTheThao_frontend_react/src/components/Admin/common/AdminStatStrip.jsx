import React from "react";

/**
 * Unified Admin KPI Statistics Strip — matches the Invoices operations card design.
 * Supports 2, 3, or 4 cards, optional click-to-filter active states, status dots, and loading skeletons.
 */
const TONE_MAP = {
  neutral: {
    activeBorder: "border-[#18181b] ring-1 ring-[#18181b] bg-white",
    iconWrap: "bg-[#f4f4f5] text-[#18181b]",
    valueColor: "text-[#09090b]",
    dotColor: "bg-[#71717a]",
  },
  amber: {
    activeBorder: "border-[#d97706] ring-1 ring-[#d97706]/40 bg-[#fffbeb]/40",
    iconWrap: "bg-[#fef3c7] text-[#b45309]",
    valueColor: "text-[#09090b]",
    dotColor: "bg-[#d97706]",
  },
  blue: {
    activeBorder: "border-[#2563eb] ring-1 ring-[#2563eb]/40 bg-[#eff6ff]/40",
    iconWrap: "bg-[#dbeafe] text-[#1d4ed8]",
    valueColor: "text-[#09090b]",
    dotColor: "bg-[#2563eb]",
  },
  green: {
    activeBorder: "border-[#16a34a] ring-1 ring-[#16a34a]/40 bg-[#f0fdf4]/40",
    iconWrap: "bg-[#dcfce7] text-[#15803d]",
    valueColor: "text-[#09090b]",
    dotColor: "bg-[#16a34a]",
  },
  red: {
    activeBorder: "border-[#dc2626] ring-1 ring-[#dc2626]/40 bg-[#fef2f2]/40",
    iconWrap: "bg-[#fee2e2] text-[#b91c1c]",
    valueColor: "text-[#09090b]",
    dotColor: "bg-[#dc2626]",
  },
  purple: {
    activeBorder: "border-[#7c3aed] ring-1 ring-[#7c3aed]/40 bg-[#f5f3ff]/40",
    iconWrap: "bg-[#ede9fe] text-[#6d28d9]",
    valueColor: "text-[#09090b]",
    dotColor: "bg-[#7c3aed]",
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
            className={`text-left p-3 sm:p-4 rounded-lg border shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all flex flex-col justify-between gap-2 min-w-0 h-full ${spanLastThree} ${
              isInteractive ? "cursor-pointer" : ""
            } ${
              isActive
                ? tone.activeBorder
                : isInteractive
                ? "bg-white border-[#e4e4e7] hover:border-[#a1a1aa]"
                : "bg-white border-[#e4e4e7]"
            }`}
          >
            {/* Top row: Label + compact icon */}
            <div className="flex items-start justify-between gap-2 w-full min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-[#71717a] leading-snug min-w-0 flex-1">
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
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md inline-flex items-center justify-center shrink-0 ${tone.iconWrap}`}
                  aria-hidden="true"
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.85} />
                </span>
              )}
            </div>

            {/* Full-width value & hint */}
            <div className="min-w-0 w-full">
              {loading ? (
                <div className="h-6 sm:h-7 w-14 sm:w-16 rounded-md bg-[#f4f4f5] animate-pulse" />
              ) : (
                <div
                  className={`font-mono font-bold tracking-tight tabular-nums leading-tight break-words ${
                    item.valueSize === "md"
                      ? "text-[15px] min-[380px]:text-[17px] sm:text-[20px]"
                      : "text-[20px] sm:text-2xl"
                  } ${
                    item.highlightValue !== false ? tone.valueColor : "text-[#09090b]"
                  }`}
                >
                  {formattedValue}
                </div>
              )}
              {item.hint && (
                <div className="text-[11px] text-[#71717a] leading-snug mt-0.5 break-words">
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
