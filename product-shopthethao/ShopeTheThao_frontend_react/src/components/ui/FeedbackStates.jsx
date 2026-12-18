import React from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import Button from "./Button";

export const Skeleton = ({ className = "", style }) => (
  <div className={`ss-skeleton ${className}`} style={style} aria-hidden="true" />
);

export const ProductCardSkeleton = () => (
  <div className="flex flex-col gap-3" aria-hidden="true">
    <Skeleton className="w-full aspect-[3/4] rounded-sm" />
    <div className="flex flex-col gap-2 px-0.5">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="flex items-center justify-between pt-1">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
    </div>
  </div>
);

export const ProductGridSkeleton = ({ count = 8, colsClass = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" }) => (
  <div className={`grid gap-4 sm:gap-6 ${colsClass}`} aria-label="Đang tải danh sách sản phẩm">
    {Array.from({ length: count }).map((_, idx) => (
      <ProductCardSkeleton key={idx} />
    ))}
  </div>
);

export const DetailSkeleton = () => (
  <div className="ss-container py-8" aria-label="Đang tải chi tiết sản phẩm">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      <div className="lg:col-span-7 flex flex-col gap-4">
        <Skeleton className="w-full aspect-square rounded-lg" />
        <div className="grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-square rounded-sm" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-5 flex flex-col gap-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-24 w-full" />
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-11 w-14" />
          ))}
        </div>
        <Skeleton className="h-12 w-full mt-2" />
      </div>
    </div>
  </div>
);

export const TableSkeleton = ({ rows = 6, cols = 5 }) => (
  <div className="bg-surface border border-line rounded-md overflow-hidden" aria-label="Đang tải dữ liệu bảng">
    <div className="grid gap-4 p-4 bg-surface-subtle border-b border-line" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: cols }).map((_, idx) => (
        <Skeleton key={idx} className="h-3.5 w-24" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div
        key={rIdx}
        className="grid gap-4 p-4 border-b border-line-subtle last:border-b-0"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, cIdx) => (
          <Skeleton key={cIdx} className="h-4 w-full" />
        ))}
      </div>
    ))}
  </div>
);

export const EmptyState = ({
  icon = null,
  title = "Chưa có dữ liệu",
  description = "Không tìm thấy kết quả phù hợp với điều kiện hiện tại.",
  action = null,
  className = "",
}) => (
  <div
    className={`flex flex-col items-center justify-center text-center py-14 px-6 rounded-lg border border-dashed border-line bg-surface ${className}`}
  >
    <div
      className="w-12 h-12 rounded-full bg-surface-subtle text-ink-muted flex items-center justify-center mb-4"
      aria-hidden="true"
    >
      {icon || <Inbox className="w-6 h-6" />}
    </div>
    <h3 className="text-base font-display font-bold text-ink">{title}</h3>
    {description && (
      <p className="text-sm text-ink-secondary mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({
  title = "Không thể tải dữ liệu",
  description = "Đã xảy ra sự cố khi kết nối đến máy chủ. Vui lòng thử lại.",
  onRetry = null,
  retryLabel = "Thử lại",
  className = "",
}) => (
  <div
    role="alert"
    className={`flex flex-col items-center justify-center text-center py-12 px-6 rounded-lg border border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)]/50 ${className}`}
  >
    <div
      className="w-12 h-12 rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mb-4"
      aria-hidden="true"
    >
      <AlertCircle className="w-6 h-6" />
    </div>
    <h3 className="text-base font-display font-bold text-ink">{title}</h3>
    {description && (
      <p className="text-sm text-ink-secondary mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
    )}
    {onRetry && (
      <div className="mt-5">
        <Button
          variant="primary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="w-4 h-4" />}
        >
          {retryLabel}
        </Button>
      </div>
    )}
  </div>
);

export const LoadingState = ({
  label = "Đang tải dữ liệu...",
  subtitle = "",
  fullPage = false,
}) => {
  if (!fullPage) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-center py-12 px-4"
      >
        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-surface border border-line shadow-ss-xs">
          <span
            className="relative w-5 h-5 inline-flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <span className="absolute inset-0 rounded-full border-2 border-line" />
            <span className="ss-loader-orbit absolute inset-0 rounded-full border-2 border-transparent border-t-brand border-r-accent" />
          </span>
          <span className="text-xs sm:text-sm font-medium text-ink-secondary">
            {label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative min-h-[70dvh] w-full flex flex-col items-center justify-center px-6 py-16 bg-canvas select-none"
    >
      {/* Top Viewport Precision Progress Line */}
      <div
        className="fixed top-0 left-0 right-0 h-[3px] z-toast ss-loader-bar-track pointer-events-none"
        aria-hidden="true"
      >
        <div className="ss-loader-bar-fill" />
      </div>

      <div className="flex flex-col items-center text-center gap-5 max-w-xs w-full">
        {/* Brand Monogram + Orbital Precision Ring */}
        <div className="relative w-16 h-16 flex items-center justify-center" aria-hidden="true">
          <span className="ss-loader-halo absolute inset-0 rounded-xl bg-brand" />
          <span className="ss-loader-orbit absolute -inset-1.5 rounded-full border-2 border-transparent border-t-brand border-r-accent/80" />
          <span className="relative w-12 h-12 rounded-md bg-brand text-white inline-flex items-center justify-center font-display font-extrabold text-base tracking-tighter shadow-ss-sm">
            SS
          </span>
        </div>

        {/* Brand Wordmark */}
        <div className="flex flex-col items-center gap-1">
          <span className="font-display font-extrabold text-lg tracking-[-0.03em] text-ink leading-none">
            STYLE<span className="text-accent">STORE</span>
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-ink-muted">
            Athletic Studio
          </span>
        </div>

        {/* Sleek Indeterminate Track */}
        <div
          className="w-44 h-[3px] rounded-full ss-loader-bar-track"
          aria-hidden="true"
        >
          <div className="ss-loader-bar-fill" />
        </div>

        {/* Contextual Status Copy */}
        <div className="flex flex-col gap-0.5">
          <span className="text-xs sm:text-sm font-medium text-ink-secondary">
            {label}
          </span>
          {subtitle && (
            <span className="text-[11px] text-ink-muted">{subtitle}</span>
          )}
        </div>
      </div>
    </div>
  );
};
