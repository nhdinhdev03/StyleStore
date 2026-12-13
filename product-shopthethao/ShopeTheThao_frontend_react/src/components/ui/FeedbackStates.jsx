import React from "react";
import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";
import Button from "./Button";

export const Skeleton = ({ className = "", style }) => (
  <div className={`ss-skeleton ${className}`} style={style} aria-hidden="true" />
);

export const ProductCardSkeleton = () => (
  <div className="flex flex-col gap-3" aria-hidden="true">
    <Skeleton className="w-full aspect-[4/5] rounded-md" />
    <div className="flex flex-col gap-2 px-0.5">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="flex items-center justify-between pt-1">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-9 w-9 rounded-sm" />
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

export const LoadingState = ({ label = "Đang tải dữ liệu...", fullPage = false }) => (
  <div
    role="status"
    aria-live="polite"
    className={`flex flex-col items-center justify-center gap-3 text-ink-secondary ${
      fullPage ? "min-h-[60dvh]" : "py-16"
    }`}
  >
    <Loader2 className="w-7 h-7 animate-spin text-brand" aria-hidden="true" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);
