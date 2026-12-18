import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const PaginationComponent = ({ totalPages = 1, currentPage = 1, setCurrentPage }) => {
  const safeTotal = !totalPages || totalPages < 1 ? 1 : totalPages;
  const safeCurrent = Math.min(safeTotal, Math.max(1, currentPage || 1));

  const getPages = () => {
    if (safeTotal <= 6) {
      return Array.from({ length: safeTotal }, (_, i) => i + 1);
    }
    if (safeCurrent <= 3) {
      return [1, 2, 3, 4, "...", safeTotal];
    }
    if (safeCurrent >= safeTotal - 2) {
      return [1, "...", safeTotal - 3, safeTotal - 2, safeTotal - 1, safeTotal];
    }
    return [1, "...", safeCurrent - 1, safeCurrent, safeCurrent + 1, "...", safeTotal];
  };

  const pages = getPages();

  return (
    <nav
      aria-label="Phân trang"
      className="flex flex-wrap items-center justify-center gap-1.5 select-none"
    >
      <button
        type="button"
        disabled={safeCurrent === 1}
        onClick={() => setCurrentPage(Math.max(1, safeCurrent - 1))}
        aria-label="Trang trước"
        className="inline-flex items-center justify-center gap-1 min-h-[36px] px-3 rounded-sm border border-line-strong bg-surface text-xs font-semibold text-ink hover:border-brand hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">Trang trước</span>
      </button>

      <div className="inline-flex items-center gap-1">
        {pages.map((page, index) =>
          typeof page === "number" ? (
            <button
              key={`p-${page}`}
              type="button"
              onClick={() => setCurrentPage(page)}
              aria-current={page === safeCurrent ? "page" : undefined}
              aria-label={`Trang ${page}`}
              className={[
                "inline-flex items-center justify-center min-w-[36px] min-h-[36px] px-2 rounded-sm text-xs font-mono font-semibold tabular-nums border transition-colors",
                page === safeCurrent
                  ? "bg-brand text-ink-inverse border-brand shadow-ss-xs"
                  : "bg-surface text-ink-secondary border-line hover:border-brand hover:text-ink",
              ].join(" ")}
            >
              {page}
            </button>
          ) : (
            <span
              key={`e-${index}`}
              aria-hidden="true"
              className="inline-flex items-center justify-center w-7 h-9 text-xs text-ink-muted"
            >
              …
            </span>
          )
        )}
      </div>

      <button
        type="button"
        disabled={safeCurrent === safeTotal}
        onClick={() => setCurrentPage(Math.min(safeTotal, safeCurrent + 1))}
        aria-label="Trang sau"
        className="inline-flex items-center justify-center gap-1 min-h-[36px] px-3 rounded-sm border border-line-strong bg-surface text-xs font-semibold text-ink hover:border-brand hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <span className="hidden sm:inline">Trang sau</span>
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </nav>
  );
};

export default PaginationComponent;
