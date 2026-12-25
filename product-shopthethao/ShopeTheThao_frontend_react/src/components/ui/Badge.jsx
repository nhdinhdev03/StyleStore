import React from "react";
import {
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  AlertTriangle,
  Info,
  Sparkles,
} from "lucide-react";

const TONE_CLASSES = {
  neutral: "bg-surface-subtle text-ink-secondary border-line",
  dark: "bg-brand text-ink-inverse border-brand",
  accent: "bg-accent text-ink-inverse border-accent",
  "accent-soft": "bg-accent-soft text-accent border-[var(--p-brick-100)]",
  success:
    "bg-[var(--ss-success-bg)] text-[var(--ss-success)] border-[var(--ss-success-border)]",
  warning:
    "bg-[var(--ss-warning-bg)] text-[var(--ss-warning)] border-[var(--ss-warning-border)]",
  danger:
    "bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] border-[var(--ss-danger-border)]",
  info: "bg-[var(--ss-info-bg)] text-[var(--ss-info)] border-[var(--ss-info-border)]",
};

const DOT_CLASSES = {
  neutral: "bg-ink-muted",
  dark: "bg-ink-inverse",
  accent: "bg-ink-inverse",
  "accent-soft": "bg-accent",
  success: "bg-[var(--ss-success)]",
  warning: "bg-[var(--ss-warning)]",
  danger: "bg-[var(--ss-danger)]",
  info: "bg-[var(--ss-info)]",
};

export const Badge = ({
  tone = "neutral",
  icon = null,
  dot = false,
  size = "sm",
  className = "",
  children,
}) => {
  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={[
        "inline-flex items-center font-semibold border rounded-xs leading-none whitespace-nowrap",
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        sizeClass,
        className,
      ].join(" ")}
    >
      {dot && !icon && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[tone] || DOT_CLASSES.neutral}`}
          aria-hidden="true"
        />
      )}
      {icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
};

const ORDER_STATUS_MAP = {
  PENDING: { label: "Chờ xác nhận", tone: "warning", Icon: Clock },
  pending: { label: "Chờ xác nhận", tone: "warning", Icon: Clock },
  "Chờ xử lý": { label: "Chờ xác nhận", tone: "warning", Icon: Clock },
  CONFIRMED: { label: "Đã xác nhận", tone: "info", Icon: CheckCircle2 },
  confirmed: { label: "Đã xác nhận", tone: "info", Icon: CheckCircle2 },
  "Đã xác nhận": { label: "Đã xác nhận", tone: "info", Icon: CheckCircle2 },
  PROCESSING: { label: "Đang xử lý", tone: "info", Icon: Sparkles },
  processing: { label: "Đang xử lý", tone: "info", Icon: Sparkles },
  SHIPPING: { label: "Đang giao hàng", tone: "info", Icon: Truck },
  shipping: { label: "Đang giao hàng", tone: "info", Icon: Truck },
  "Đang giao hàng": { label: "Đang giao hàng", tone: "info", Icon: Truck },
  DELIVERED: { label: "Đã giao hàng", tone: "success", Icon: CheckCircle2 },
  delivered: { label: "Đã giao hàng", tone: "success", Icon: CheckCircle2 },
  "Đã giao hàng": { label: "Đã giao hàng", tone: "success", Icon: CheckCircle2 },
  completed: { label: "Hoàn thành", tone: "success", Icon: CheckCircle2 },
  CANCELLED: { label: "Đã hủy", tone: "danger", Icon: XCircle },
  cancelled: { label: "Đã hủy", tone: "danger", Icon: XCircle },
  "Đã hủy": { label: "Đã hủy", tone: "danger", Icon: XCircle },
  RETURNED: { label: "Đã hoàn trả", tone: "neutral", Icon: Info },
  returned: { label: "Đã hoàn trả", tone: "neutral", Icon: Info },
  "Đã hoàn trả": { label: "Đã hoàn trả", tone: "neutral", Icon: Info },
  IN_STOCK: { label: "Còn hàng", tone: "success", Icon: CheckCircle2 },
  LOW_STOCK: { label: "Sắp hết hàng", tone: "warning", Icon: AlertTriangle },
  OUT_OF_STOCK: { label: "Hết hàng", tone: "danger", Icon: XCircle },
  ACTIVE: { label: "Hoạt động", tone: "success", Icon: CheckCircle2 },
  LOCKED: { label: "Đã khóa", tone: "danger", Icon: XCircle },
  VERIFIED: { label: "Đã xác thực", tone: "success", Icon: CheckCircle2 },
  UNVERIFIED: { label: "Chưa xác thực", tone: "warning", Icon: Info },
  PAID: { label: "Đã thanh toán", tone: "success", Icon: CheckCircle2 },
  UNPAID: { label: "Chưa thanh toán", tone: "neutral", Icon: Clock },
  FAILED: { label: "Thanh toán thất bại", tone: "danger", Icon: XCircle },
  EXPIRED: { label: "Hết hạn thanh toán", tone: "danger", Icon: Clock },
  REFUNDED: { label: "Đã hoàn tiền", tone: "info", Icon: Info },
};

export const StatusBadge = ({ status, label, size = "sm", className = "" }) => {
  const cfg = ORDER_STATUS_MAP[status] || {
    label: label || String(status || "Không rõ"),
    tone: "neutral",
    Icon: Info,
  };
  const Icon = cfg.Icon;
  return (
    <Badge
      tone={cfg.tone}
      size={size}
      icon={<Icon className="w-3.5 h-3.5" />}
      className={className}
    >
      {label || cfg.label}
    </Badge>
  );
};

export default Badge;
