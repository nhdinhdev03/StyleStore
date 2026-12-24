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
      className="flex flex-nowrap items-center justify-center gap-1 sm:gap-1.5 select-none max-w-full overflow-x-auto ss-no-scrollbar py-0.5"
    >
      <button
        type="button"
        disabled={safeCurrent === 1}
        onClick={() => setCurrentPage(Math.max(1, safeCurrent - 1))}
        aria-label="Trang trước"
        className="inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[38px] sm:min-h-[36px] px-2 sm:px-3 rounded-[8px] border border-[#D5DDE8] bg-white text-xs font-semibold text-ink hover:border-[#0B1324] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">Trang trước</span>
      </button>

      <div className="inline-flex items-center gap-1 shrink-0">
        {pages.map((page, index) =>
          typeof page === "number" ? (
            <button
              key={`p-${page}`}
              type="button"
              onClick={() => setCurrentPage(page)}
              aria-current={page === safeCurrent ? "page" : undefined}
              aria-label={`Trang ${page}`}
              className={[
                "inline-flex items-center justify-center min-w-[34px] min-h-[38px] sm:min-w-[36px] sm:min-h-[36px] px-1.5 sm:px-2 rounded-[8px] text-xs font-mono font-semibold tabular-nums border transition-all cursor-pointer",
                page === safeCurrent
                  ? "bg-[#0B1324] text-white border-[#0B1324] shadow-[0_2px_8px_-2px_rgba(11,19,36,0.38)]"
                  : "bg-white text-ink-secondary border-[#E2E8F0] hover:border-[#0B1324] hover:text-ink",
              ].join(" ")}
            >
              {page}
            </button>
          ) : (
            <span
              key={`e-${index}`}
              aria-hidden="true"
              className="inline-flex items-center justify-center w-5 sm:w-7 h-8 text-xs text-ink-muted"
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
        className="inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[38px] sm:min-h-[36px] px-2 sm:px-3 rounded-[8px] border border-[#D5DDE8] bg-white text-xs font-semibold text-ink hover:border-[#0B1324] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
      >
        <span className="hidden sm:inline">Trang sau</span>
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </nav>
  );
};

export default PaginationComponent;
