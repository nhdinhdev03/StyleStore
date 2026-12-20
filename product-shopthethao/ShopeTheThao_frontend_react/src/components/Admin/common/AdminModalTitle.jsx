import React from "react";

/**
 * Unified Lucide-icon header for Admin Add / Edit / View / Confirm modals.
 * Replaces inconsistent raw emojis and centered/left drifts across pages.
 */
const TONE_STYLES = {
  primary: "bg-[#0B1324] text-white",
  edit: "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]",
  info: "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]",
  success: "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]",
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
        className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
          TONE_STYLES[tone] || TONE_STYLES.primary
        }`}
        aria-hidden="true"
      >
        <Icon size={17} strokeWidth={2.2} />
      </span>
    )}
    <div className="min-w-0">
      <div className="text-[15.5px] font-bold text-[#0B1324] leading-snug truncate">
        {title}
      </div>
      {subtitle && (
        <div className="text-[12px] font-normal text-[#64748B] leading-tight mt-0.5 truncate">
          {subtitle}
        </div>
      )}
    </div>
  </div>
);

export default AdminModalTitle;
