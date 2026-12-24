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
        className="inline-flex items-center justify-center gap-1 min-w-[34px] min-h-[34px] px-2 sm:px-3 rounded-md border border-[#e4e4e7] bg-white text-xs font-medium text-[#09090b] hover:bg-[#f4f4f5] hover:border-[#d4d4d8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Trước</span>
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
                "inline-flex items-center justify-center min-w-[34px] min-h-[34px] px-2 rounded-md text-xs font-mono font-medium tabular-nums border transition-colors cursor-pointer",
                page === safeCurrent
                  ? "bg-[#18181b] text-[#fafafa] border-[#18181b] shadow-sm"
                  : "bg-white text-[#52525b] border-[#e4e4e7] hover:bg-[#f4f4f5] hover:text-[#09090b]",
              ].join(" ")}
            >
              {page}
            </button>
          ) : (
            <span
              key={`e-${index}`}
              aria-hidden="true"
              className="inline-flex items-center justify-center w-5 sm:w-6 h-8 text-xs text-[#71717a]"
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
        className="inline-flex items-center justify-center gap-1 min-w-[34px] min-h-[34px] px-2 sm:px-3 rounded-md border border-[#e4e4e7] bg-white text-xs font-medium text-[#09090b] hover:bg-[#f4f4f5] hover:border-[#d4d4d8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
      >
        <span className="hidden sm:inline">Sau</span>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </nav>
  );
};

export default PaginationComponent;
