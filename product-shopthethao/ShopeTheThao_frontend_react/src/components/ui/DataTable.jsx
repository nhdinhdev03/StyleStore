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

  return (
    <div className={`bg-surface border border-line rounded-md overflow-hidden ${className}`}>
      {(onSearchChange || filtersSlot || actionsSlot) && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 border-b border-line-subtle">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {onSearchChange && (
              <div className="relative w-full sm:w-72">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full min-h-[40px] pl-9 pr-8 text-sm bg-canvas border border-line rounded-sm focus:outline-none focus:border-brand focus:bg-surface transition-colors"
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
        <div className="overflow-x-auto ss-scrollbar">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10">
              <tr className="bg-surface-subtle border-b border-line">
                {columns.map((col) => {
                  const isSorted = sortBy === col.key;
                  const ariaSort = col.sortable
                    ? isSorted
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                    : undefined;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      style={{ width: col.width }}
                      className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-secondary whitespace-nowrap ${
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                          ? "text-center"
                          : "text-left"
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
                  className="border-b border-line-subtle last:border-b-0 hover:bg-canvas/70 transition-colors"
                >
                  {columns.map((col) => {
                    const rawVal = row?.[col.dataIndex];
                    const cellContent = col.render
                      ? col.render(rawVal, row, idx)
                      : rawVal === null || rawVal === undefined || rawVal === ""
                      ? "—"
                      : rawVal;
                    return (
                      <td
                        key={col.key}
                        className={`px-4 py-3.5 text-sm text-ink align-middle ${
                          col.numeric ? "tabular-nums" : ""
                        } ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                            ? "text-center"
                            : "text-left"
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
