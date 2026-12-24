import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const buildPageRange = (current, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis-left");
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push("ellipsis-right");
  pages.push(total);
  return pages;
};

export const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 12,
  onPageChange,
  showSummary = true,
  className = "",
}) => {
  if (totalPages <= 1 && !showSummary) return null;

  const safeCurrent = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startItem = totalItems === 0 ? 0 : (safeCurrent - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safeCurrent * pageSize);
  const pages = buildPageRange(safeCurrent, totalPages);

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 ${className}`}
    >
      {showSummary && totalItems > 0 && (
        <p className="text-xs text-ink-muted tabular-nums">
          Hiển thị{" "}
          <span className="font-semibold text-ink">
            {startItem}–{endItem}
          </span>{" "}
          trên <span className="font-semibold text-ink">{totalItems}</span> mục
        </p>
      )}

      {totalPages > 1 && (
        <nav
        aria-label="Phân trang"
        className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 max-w-full"
      >
          <button
            type="button"
            disabled={safeCurrent <= 1}
            onClick={() => onPageChange?.(safeCurrent - 1)}
            aria-label="Trang trước"
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-2.5 rounded-[var(--ss-control-radius,4px)] border border-line bg-surface text-ink hover:border-brand disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          {pages.map((p) =>
            typeof p === "string" ? (
              <span
                key={p}
                aria-hidden="true"
                className="min-w-[32px] text-center text-sm text-ink-muted select-none"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-current={p === safeCurrent ? "page" : undefined}
                onClick={() => onPageChange?.(p)}
                className={[
                  "inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-3 rounded-[var(--ss-control-radius,4px)] text-sm font-mono font-bold tabular-nums border transition-colors cursor-pointer",
                  p === safeCurrent
                    ? "bg-brand text-ink-inverse border-brand"
                    : "bg-surface text-ink border-line hover:border-brand",
                ].join(" ")}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safeCurrent >= totalPages}
            onClick={() => onPageChange?.(safeCurrent + 1)}
            aria-label="Trang sau"
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-2.5 rounded-[var(--ss-control-radius,4px)] border border-line bg-surface text-ink hover:border-brand disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
};

export default Pagination;
