import React from "react";

/**
 * Unified Lucide-icon header for Admin Add / Edit / View / Confirm modals.
 * Replaces inconsistent raw emojis and centered/left drifts across pages.
 */
const TONE_STYLES = {
  primary: "bg-[#18181b] text-[#fafafa]",
  edit: "bg-[#fefce8] text-[#a16207] border border-[#fde047]",
  danger: "bg-[#fef2f2] text-[#b91c1c] border border-[#fecaca]",
  info: "bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]",
  success: "bg-[#f0fdf4] text-[#15803d] border border-[#bbf7d0]",
};

const AdminModalTitle = ({
  icon: Icon,
  title,
  subtitle,
  tone = "primary",
}) => (
  <div className="flex items-center gap-3 pr-6 text-left">
    {Icon && (
      <span
        className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${
          TONE_STYLES[tone] || TONE_STYLES.primary
        }`}
        aria-hidden="true"
      >
        <Icon size={16} strokeWidth={2} />
      </span>
    )}
    <div className="min-w-0">
      <div className="text-[15px] font-semibold tracking-tight text-[#09090b] leading-snug truncate">
        {title}
      </div>
      {subtitle && (
        <div className="text-[12px] font-normal text-[#71717a] leading-tight mt-0.5 truncate">
          {subtitle}
        </div>
      )}
    </div>
  </div>
);

export default AdminModalTitle;
