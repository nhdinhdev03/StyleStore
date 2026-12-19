import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import { EmptyState, TableSkeleton } from "./FeedbackStates";
import Pagination from "./Pagination";

export const DataTable = ({
  columns = [],
  data = [],
  rowKey = "id",
  loading = false,
  searchValue = "",
  onSearchChange = null,
  searchPlaceholder = "Tìm kiếm...",
  filtersSlot = null,
  actionsSlot = null,
  sortBy = null,
  sortDir = "asc",
  onSortChange = null,
  pagination = null,
  emptyTitle = "Không có dữ liệu",
  emptyDescription = "Thử thay đổi bộ lọc hoặc tạo bản ghi mới.",
  className = "",
}) => {
  const getKey = (row, idx) =>
    typeof rowKey === "function" ? rowKey(row, idx) : row?.[rowKey] ?? idx;

  const handleSort = (col) => {
    if (!col.sortable || !onSortChange) return;
    const nextDir = sortBy === col.key && sortDir === "asc" ? "desc" : "asc";
    onSortChange(col.key, nextDir);
  };

  const hasToolbar = Boolean(onSearchChange || filtersSlot || actionsSlot);
  const scrollRadiusClass =
    hasToolbar && pagination
      ? ""
      : hasToolbar
      ? "rounded-b-xl"
      : pagination
      ? "rounded-t-xl"
      : "rounded-xl";

  return (
    <div className={`w-full min-w-0 max-w-full bg-surface border border-[#0B1324]/[0.08] rounded-xl overflow-visible shadow-[0_1px_2px_rgba(11,19,36,0.03)] ${className}`}>
      {hasToolbar && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 bg-[#FAFBFD] border-b border-[#0B1324]/[0.07] rounded-t-xl">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {onSearchChange && (
              <div className="relative w-full sm:w-80">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full min-h-[40px] pl-9 pr-8 text-sm bg-white border border-[#D5DDE8] rounded-[10px] focus:outline-none focus:border-[#0B1324] focus:shadow-[0_0_0_3px_rgba(11,19,36,0.08)] transition-all"
                />
                {searchValue && (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-xs text-ink-muted hover:text-ink bg-transparent border-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
            {filtersSlot}
          </div>
          {actionsSlot && <div className="flex items-center gap-2 shrink-0">{actionsSlot}</div>}
        </div>
      )}

      {loading ? (
        <div className="p-4">
          <TableSkeleton rows={5} cols={Math.min(columns.length || 5, 6)} />
        </div>
      ) : data.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            className="border-0 py-8"
          />
        </div>
      ) : (
        <div className={`overflow-x-auto ss-scrollbar ${scrollRadiusClass}`}>
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-[15]">
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                {columns.map((col, colIdx) => {
                  const isSorted = sortBy === col.key;
                  const ariaSort = col.sortable
                    ? isSorted
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                    : undefined;
                  const isFixedRight =
                    col.fixed === "right" ||
                    (colIdx === columns.length - 1 &&
                      columns.some((c) => c.fixed === "right"));
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      style={{ width: col.width, minWidth: isFixedRight ? undefined : col.width }}
                      className={`${
                        isFixedRight ? "px-2 sm:px-3.5" : "px-3 sm:px-4"
                      } py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-secondary whitespace-nowrap ${
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                          ? "text-center"
                          : "text-left"
                      } ${
                        isFixedRight
                          ? "sticky right-0 z-20 bg-[#F8FAFC] border-l border-[#E2E8F0] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.08)] text-center"
                          : ""
                      }`}
                    >
                      {col.sortable && onSortChange ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col)}
                          className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.05em] text-ink-secondary hover:text-ink bg-transparent border-0 p-0"
                        >
                          <span>{col.title}</span>
                          {isSorted ? (
                            sortDir === "asc" ? (
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 opacity-50" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        col.title
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {data.map((row, idx) => (
                <tr
                  key={getKey(row, idx)}
                  className="group border-b border-[#EFF3F8] last:border-b-0 hover:bg-[#F4F7FC] transition-colors"
                >
                  {columns.map((col, colIdx) => {
                    const isFixedRight =
                      col.fixed === "right" ||
                      (colIdx === columns.length - 1 &&
                        columns.some((c) => c.fixed === "right"));
                    const rawVal = row?.[col.dataIndex];
                    const cellContent = col.render
                      ? col.render(rawVal, row, idx)
                      : rawVal === null || rawVal === undefined || rawVal === ""
                      ? "—"
                      : rawVal;
                    return (
                      <td
                        key={col.key}
                        className={`${
                          isFixedRight ? "px-1.5 sm:px-3.5" : "px-3 sm:px-4"
                        } py-3 sm:py-3.5 text-sm text-ink align-middle ${
                          col.numeric ? "tabular-nums" : ""
                        } ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left"
                        } ${
                          isFixedRight
                            ? "sticky right-0 z-10 bg-white group-hover:bg-[#F4F7FC] border-l border-[#E2E8F0] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.08)] whitespace-nowrap text-center"
                            : ""
                        }`}
                      >
                        {cellContent}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && (
        <div className="px-4 pb-4 border-t border-line-subtle">
          <Pagination {...pagination} className="pt-4" />
        </div>
      )}
    </div>
  );
};

export default DataTable;
