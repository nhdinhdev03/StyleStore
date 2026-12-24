import React, { useEffect, useState } from "react";
import { AlertCircle, Inbox, RefreshCw, RotateCw, ServerOff, WifiOff } from "lucide-react";
import Button from "./Button";
import { FullPageBrandLoader } from "./BrandPreloader";
import {
  CONNECTING_MESSAGE,
  networkStatus,
  useNetworkStatus,
  getFriendlyApiError,
} from "utils/networkStatus";

export const Skeleton = ({ className = "", style }) => (
  <div className={`ss-skeleton ${className}`} style={style} aria-hidden="true" />
);

export const ProductCardSkeleton = () => (
  <div className="flex flex-col gap-3" aria-hidden="true">
    <Skeleton className="w-full aspect-[4/5] rounded-none bg-[#F4F2EE]" />
    <div className="flex flex-col gap-2">
      <Skeleton className="h-3.5 w-3/4 rounded-[2px]" />
      <Skeleton className="h-3 w-1/2 rounded-[2px]" />
      <Skeleton className="h-4 w-24 rounded-[2px]" />
    </div>
  </div>
);

export const ProductGridSkeleton = ({ count = 8, colsClass = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" }) => (
  <div className={`grid gap-3 sm:gap-4 ${colsClass}`} aria-label="Đang tải danh sách sản phẩm">
    {Array.from({ length: count }).map((_, idx) => (
      <ProductCardSkeleton key={idx} />
    ))}
  </div>
);

export const DetailSkeleton = () => (
  <div className="ss-container py-8" aria-label="Đang tải chi tiết sản phẩm">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      <div className="lg:col-span-7 grid grid-cols-2 gap-1.5">
        <Skeleton className="w-full aspect-[4/5] rounded-none bg-[#F4F2EE]" />
        <Skeleton className="w-full aspect-[4/5] rounded-none bg-[#F4F2EE]" />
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
    className={`flex flex-col items-center justify-center text-center py-14 px-6 rounded-[var(--ss-radius-lg,16px)] border border-dashed border-line bg-surface ${className}`}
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

export const AdminWorkspaceSkeleton = ({ rows = 7 }) => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Đang đồng bộ dữ liệu quản trị"
    className="w-full min-w-0 flex flex-col gap-4 py-1"
  >
    {/* Page Header */}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-36 rounded-[4px]" />
        <Skeleton className="h-6 w-56 sm:w-72 rounded-[6px]" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-9 w-24 rounded-[8px]" />
        <Skeleton className="h-9 w-32 rounded-[8px]" />
      </div>
    </div>

    {/* Stat Strip */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="p-3.5 rounded-[10px] border border-line-subtle bg-surface flex flex-col gap-2"
        >
          <Skeleton className="h-3 w-20 rounded-[4px]" />
          <Skeleton className="h-6 w-16 rounded-[6px]" />
        </div>
      ))}
    </div>

    {/* Search / Filter Toolbar */}
    <div className="flex flex-wrap items-center gap-2.5">
      <Skeleton className="h-10 flex-1 min-w-[200px] rounded-[8px]" />
      <Skeleton className="h-10 w-36 rounded-[8px]" />
      <Skeleton className="h-10 w-32 rounded-[8px]" />
    </div>

    {/* Table Rows */}
    <TableSkeleton rows={rows} cols={5} />
  </div>
);

export const StorefrontPageSkeleton = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Đang tải không gian StyleStore"
    className="ss-container py-8 sm:py-10 flex flex-col gap-8"
  >
    <div className="flex flex-col gap-3">
      <Skeleton className="h-3.5 w-32 rounded-none" />
      <Skeleton className="h-9 w-2/3 sm:w-1/2 rounded-none" />
      <Skeleton className="h-4 w-full max-w-xl rounded-none" />
    </div>
    <ProductGridSkeleton count={8} />
  </div>
);

const NetworkErrorFallback = ({ onRetry, className = "" }) => {
  const { reason, checking, retryInSec, retryStartedAt, retryDurationMs } =
    useNetworkStatus();
  const isBrowserOffline = reason === "BROWSER_OFFLINE";
  const Icon = isBrowserOffline ? WifiOff : ServerOff;
  const handleRetry = onRetry || (() => networkStatus.probeNow({ force: true }));
  const fillRef = React.useRef(null);

  useEffect(() => {
    const el = fillRef.current;
    if (!el || checking) return undefined;
    if (!retryStartedAt || !retryDurationMs) {
      el.style.transform = "scaleX(0)";
      return undefined;
    }
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) {
      el.style.transform = "scaleX(0.35)";
      return undefined;
    }
    let rafId = null;
    const tick = () => {
      const ratio = Math.min(
        1,
        Math.max(0, Date.now() - retryStartedAt) / retryDurationMs
      );
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (ratio < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [checking, retryStartedAt, retryDurationMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      data-keep-round="true"
      className={`flex flex-col items-center justify-center text-center py-12 sm:py-16 px-6 rounded-2xl border border-line bg-surface shadow-ss-xs ${className}`}
    >
      <div className="relative mb-6 flex items-center justify-center w-20 h-20">
        <span
          data-keep-round="true"
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[var(--ss-danger-border)]/70 motion-safe:animate-ping opacity-40"
        />
        <div
          data-keep-round="true"
          className="relative w-14 h-14 rounded-full bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] text-[var(--ss-danger)] flex items-center justify-center"
          aria-hidden="true"
        >
          {checking ? (
            <RefreshCw className="w-6 h-6 motion-safe:animate-spin" strokeWidth={1.75} />
          ) : (
            <Icon className="w-6 h-6" strokeWidth={1.75} />
          )}
        </div>
      </div>

      <h3 className="m-0 text-base sm:text-lg font-display font-bold text-ink tracking-[-0.02em]">
        {isBrowserOffline ? "Thiết bị đang ngoại tuyến" : "Không thể kết nối máy chủ"}
      </h3>
      <p className="mt-2 mb-0 text-xs sm:text-sm text-ink-secondary max-w-md leading-relaxed tabular-nums">
        {checking
          ? "Đang gửi tín hiệu kiểm tra kết nối máy chủ..."
          : retryInSec > 0
          ? `Hệ thống sẽ tự động kết nối lại sau ${retryInSec} giây.`
          : "Kết nối đến máy chủ tạm thời bị gián đoạn. Vui lòng thử lại."}
      </p>

      <div
        data-keep-round="true"
        aria-hidden="true"
        className="mt-5 w-full max-w-[260px] h-[3px] rounded-full bg-surface-muted overflow-hidden"
      >
        <div
          ref={fillRef}
          data-keep-round="true"
          className={`h-full w-full origin-left rounded-full ${
            checking
              ? "bg-ink/40 motion-safe:animate-pulse"
              : "bg-[var(--ss-accent)]"
          }`}
          style={{ transform: checking ? "scaleX(1)" : "scaleX(0)" }}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Button
          data-keep-round="true"
          variant="primary"
          size="sm"
          disabled={checking}
          onClick={handleRetry}
          className="!rounded-full px-5 min-h-[40px]"
          leftIcon={
            <RefreshCw
              className={`w-3.5 h-3.5 ${checking ? "motion-safe:animate-spin" : ""}`}
            />
          }
        >
          {checking ? "Đang kết nối..." : "Kết nối lại ngay"}
        </Button>
        <Button
          data-keep-round="true"
          variant="secondary"
          size="sm"
          onClick={() => window.location.reload()}
          className="!rounded-full px-4 min-h-[40px]"
          leftIcon={<RotateCw className="w-3.5 h-3.5" />}
        >
          Tải lại trang
        </Button>
      </div>
    </div>
  );
};

export const ErrorState = ({
  title = "",
  description = "",
  error = null,
  onRetry = null,
  retryLabel = "Thử lại",
  className = "",
}) => {
  const isNetworkErr =
    Boolean(error?.isNetworkError) ||
    /đang kết nối với server|mất kết nối|không thể kết nối|backend api|phản hồi quá lâu|network error/i.test(
      `${title} ${description}`
    );

  if (isNetworkErr) {
    return <NetworkErrorFallback onRetry={onRetry} className={className} />;
  }

  const resolvedTitle = title || "Không thể tải dữ liệu";
  const resolvedDesc =
    description ||
    (error
      ? getFriendlyApiError(error, CONNECTING_MESSAGE)
      : "Đã xảy ra sự cố khi xử lý yêu cầu. Vui lòng thử lại.");

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center text-center py-12 px-6 rounded-[var(--ss-radius-lg,16px)] border border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)]/50 ${className}`}
    >
      <div
        className="w-12 h-12 rounded-full bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mb-4"
        aria-hidden="true"
      >
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-base font-display font-bold text-ink">{resolvedTitle}</h3>
      {resolvedDesc && (
        <p className="text-sm text-ink-secondary mt-1.5 max-w-md leading-relaxed">
          {resolvedDesc}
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
};

export const LoadingState = ({
  label = "Đang tải dữ liệu...",
  subtitle = "",
  fullPage = false,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!fullPage) return undefined;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setProgress(100);
      return undefined;
    }

    setProgress(0);
    const start = performance.now();
    let raf = null;
    let lastPct = -1;

    const tick = (now) => {
      const elapsed = Math.max(0, now - start);
      // Smooth asymptotic sweep 0 -> 92% while Suspense / API resolves
      const next = Math.min(92, Math.round((1 - Math.exp(-elapsed / 650)) * 92));
      if (next !== lastPct) {
        lastPct = next;
        setProgress(next);
      }
      if (next < 92) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [fullPage]);

  if (!fullPage) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-center py-8 px-4"
      >
        <div className="inline-flex items-center gap-2.5 text-ink-secondary">
          <span
            className="inline-block w-4 h-4 rounded-full border-2 border-line border-t-ink animate-spin shrink-0"
            aria-hidden="true"
          />
          <span className="text-xs font-medium tracking-wide">{label}</span>
        </div>
      </div>
    );
  }

  return (
    <FullPageBrandLoader
      progress={progress}
      label={label}
      subtitle={subtitle}
      zIndexClass="z-[9990]"
    />
  );
};
