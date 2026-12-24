import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "utils/cn";
import { Empty } from "./layout-feedback";

function getByPath(record, dataIndex) {
  if (dataIndex === undefined || dataIndex === null) return undefined;
  if (Array.isArray(dataIndex)) {
    return dataIndex.reduce((acc, k) => (acc == null ? undefined : acc[k]), record);
  }
  return record?.[dataIndex];
}

function getRowKeyValue(rowKey, record, index) {
  if (typeof rowKey === "function") return rowKey(record, index);
  if (typeof rowKey === "string" && record && record[rowKey] !== undefined) {
    return record[rowKey];
  }
  return record?.key ?? record?.id ?? index;
}

// Flatten AntD-style grouped columns (`col.children`) into header rows + leaf columns
function parseColumns(columns = []) {
  const valid = Array.isArray(columns) ? columns.filter(Boolean) : [];
  const hasGroups = valid.some((c) => Array.isArray(c.children) && c.children.length > 0);
  if (!hasGroups) {
    return { headerRows: [valid.map((c) => ({ col: c, rowSpan: 1, colSpan: 1 }))], leafColumns: valid };
  }

  const leafColumns = [];
  const row0 = [];
  const row1 = [];

  valid.forEach((col) => {
    if (Array.isArray(col.children) && col.children.length > 0) {
      const activeKids = col.children.filter(Boolean);
      row0.push({ col, rowSpan: 1, colSpan: activeKids.length, isGroup: true });
      activeKids.forEach((kid) => {
        row1.push({ col: kid, rowSpan: 1, colSpan: 1 });
        leafColumns.push(kid);
      });
    } else {
      row0.push({ col, rowSpan: 2, colSpan: 1 });
      leafColumns.push(col);
    }
  });

  return { headerRows: [row0, row1], leafColumns };
}

export const Table = ({
  columns = [],
  dataSource = [],
  rowKey = "id",
  loading = false,
  pagination = false,
  scroll,
  locale,
  onRow,
  rowClassName,
  size = "middle",
  bordered = false,
  showHeader = true,
  tableLayout,
  className,
  summary,
  ...props
}) => {
  const [sortState, setSortState] = useState({ key: null, order: null });
  const [innerPage, setInnerPage] = useState(1);

  const { headerRows, leafColumns } = useMemo(() => parseColumns(columns), [columns]);

  const sortedData = useMemo(() => {
    const arr = Array.isArray(dataSource) ? [...dataSource] : [];
    if (!sortState.key || !sortState.order) return arr;
    const col = leafColumns.find((c, i) => (c.key ?? c.dataIndex ?? i) === sortState.key);
    if (!col || typeof col.sorter !== "function") return arr;
    arr.sort((a, b) => {
      const res = col.sorter(a, b);
      return sortState.order === "ascend" ? res : -res;
    });
    return arr;
  }, [dataSource, sortState, leafColumns]);

  const useBuiltinPagination = Boolean(pagination && typeof pagination === "object") || pagination === true;
  const pagCfg = typeof pagination === "object" ? pagination : {};
  const pageSize = Number(pagCfg.pageSize) || 10;
  const total = pagCfg.total !== undefined ? Number(pagCfg.total) : sortedData.length;
  const current = Number(pagCfg.current) || innerPage;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safeCurrent = Math.min(totalPages, Math.max(1, current));

  const visibleRows = useMemo(() => {
    if (!useBuiltinPagination) return sortedData;
    if (sortedData.length <= pageSize && pagCfg.total !== undefined) return sortedData;
    const start = (safeCurrent - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [useBuiltinPagination, sortedData, safeCurrent, pageSize, pagCfg.total]);

  const toggleSort = (col, colId) => {
    if (!col.sorter) return;
    setSortState((prev) => {
      if (prev.key !== colId) return { key: colId, order: "ascend" };
      if (prev.order === "ascend") return { key: colId, order: "descend" };
      return { key: null, order: null };
    });
  };

  const cellPad =
    size === "small"
      ? "px-2 py-1.5 text-xs"
      : size === "large"
      ? "px-4 py-3 text-[13.5px]"
      : "px-2.5 py-2.5 text-[12.5px]";

  const minTableWidth =
    scroll?.x && scroll.x !== true && scroll.x !== "max-content"
      ? typeof scroll.x === "number"
        ? `${Math.min(scroll.x, 960)}px`
        : scroll.x
      : undefined;

  return (
    <div className={cn("relative w-full min-w-0", className)} {...props}>
      <div
        className={cn(
          "w-full overflow-x-auto overscroll-x-contain rounded-[8px] border border-solid border-[#e4e4e7] bg-white",
          scroll?.y && "overflow-y-auto"
        )}
        style={{
          WebkitOverflowScrolling: "touch",
          maxHeight: scroll?.y ? (typeof scroll.y === "number" ? `${scroll.y}px` : scroll.y) : undefined,
        }}
      >
        <table
          className="w-full border-collapse text-left"
          style={{
            tableLayout: tableLayout || undefined,
            minWidth: minTableWidth || (scroll?.x ? "max-content" : undefined),
          }}
        >
          {showHeader && (
            <thead className="bg-[#fafafa]">
              {headerRows.map((hRow, rIdx) => (
                <tr key={`hr-${rIdx}`}>
                  {hRow.map(({ col, rowSpan, colSpan, isGroup }, idx) => {
                    const colId = col.key ?? col.dataIndex ?? `${rIdx}-${idx}`;
                    const isFixedRight = !isGroup && col.fixed === "right";
                    const isFixedLeft = !isGroup && col.fixed === "left";
                    const isSorted = sortState.key === colId;
                    const canSort = !isGroup && typeof col.sorter === "function";

                    return (
                      <th
                        key={String(colId)}
                        rowSpan={rowSpan > 1 ? rowSpan : undefined}
                        colSpan={colSpan > 1 ? colSpan : undefined}
                        style={{
                          width: !isGroup ? col.width : undefined,
                          textAlign: isGroup ? "center" : col.align || "left",
                        }}
                        onClick={canSort ? () => toggleSort(col, colId) : undefined}
                        className={cn(
                          cellPad,
                          "font-semibold text-[10.5px] uppercase tracking-[0.04em] text-[#71717a] border-0 border-b border-solid border-[#e4e4e7] whitespace-nowrap select-none",
                          isGroup ? "bg-[#f4f4f5]/80 border-r border-[#e4e4e7] py-1.5 text-[#52525b]" : "bg-[#fafafa]",
                          bordered && "border-r border-[#f4f4f5] last:border-r-0",
                          canSort && "cursor-pointer hover:text-[#09090b]",
                          isFixedRight &&
                            "sticky right-0 z-20 border-l border-[#e4e4e7] shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.06)]",
                          isFixedLeft &&
                            "sticky left-0 z-20 border-r border-[#e4e4e7] shadow-[4px_0_8px_-4px_rgba(0,0,0,0.06)]",
                          col.className
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex items-center gap-1",
                            (isGroup || col.align === "center") && "justify-center",
                            col.align === "right" && "justify-end"
                          )}
                        >
                          {typeof col.title === "function" ? col.title({}) : col.title}
                          {canSort &&
                            (isSorted && sortState.order === "ascend" ? (
                              <ArrowUp className="w-3 h-3 text-[#18181b]" />
                            ) : isSorted && sortState.order === "descend" ? (
                              <ArrowDown className="w-3 h-3 text-[#18181b]" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 opacity-45" />
                            ))}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
          )}

          <tbody className="divide-y divide-[#f4f4f5]">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(1, leafColumns.length)}
                  className="bg-white py-6 px-4 text-center"
                >
                  {locale?.emptyText ?? <Empty description="Không có dữ liệu" />}
                </td>
              </tr>
            ) : (
              visibleRows.map((record, rowIdx) => {
                const keyVal = getRowKeyValue(rowKey, record, rowIdx);
                const rowProps = onRow ? onRow(record, rowIdx) || {} : {};
                const extraRowCls =
                  typeof rowClassName === "function"
                    ? rowClassName(record, rowIdx)
                    : rowClassName;

                return (
                  <tr
                    key={String(keyVal)}
                    {...rowProps}
                    className={cn(
                      "group bg-white hover:bg-[#fafafa] transition-colors",
                      rowProps.className,
                      extraRowCls
                    )}
                  >
                    {leafColumns.map((col, colIdx) => {
                      const colId = col.key ?? col.dataIndex ?? colIdx;
                      const rawVal = getByPath(record, col.dataIndex);
                      const isFixedRight = col.fixed === "right";
                      const isFixedLeft = col.fixed === "left";
                      const content = col.render
                        ? col.render(rawVal, record, rowIdx)
                        : rawVal;

                      return (
                        <td
                          key={String(colId)}
                          style={{
                            width: col.width,
                            textAlign: col.align || "left",
                          }}
                          className={cn(
                            cellPad,
                            "text-[#09090b] align-middle border-0 border-b border-solid border-[#f4f4f5] group-last:border-b-0 bg-white group-hover:bg-[#fafafa] transition-colors",
                            bordered && "border-r border-[#f4f4f5] last:border-r-0",
                            col.ellipsis && "max-w-[240px] truncate",
                            isFixedRight &&
                              "sticky right-0 z-10 border-l border-[#f4f4f5] shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.06)] whitespace-nowrap",
                            isFixedLeft &&
                              "sticky left-0 z-10 border-r border-[#f4f4f5] shadow-[4px_0_8px_-4px_rgba(0,0,0,0.06)]",
                            col.className
                          )}
                        >
                          {content}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>

          {typeof summary === "function" && summary(visibleRows)}
        </table>
      </div>

      {loading && (
        <div className="absolute inset-0 z-30 flex items-center justify-center rounded-[8px] bg-white/60 backdrop-blur-[1px]">
          <div className="inline-flex items-center gap-2 rounded-md border border-solid border-[#e4e4e7] bg-white px-3.5 py-2 shadow-sm text-xs font-medium text-[#52525b]">
            <Loader2 className="w-4 h-4 animate-spin text-[#18181b]" />
            <span>Đang tải dữ liệu...</span>
          </div>
        </div>
      )}

      {useBuiltinPagination && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-0 border-t border-solid border-[#f4f4f5] text-xs text-[#71717a]">
          <span className="tabular-nums">
            {pagCfg.showTotal
              ? pagCfg.showTotal(total, [
                  (safeCurrent - 1) * pageSize + 1,
                  Math.min(total, safeCurrent * pageSize),
                ])
              : `Trang ${safeCurrent} / ${totalPages} (${total})`}
          </span>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={safeCurrent <= 1}
              onClick={() => {
                const next = safeCurrent - 1;
                setInnerPage(next);
                pagCfg.onChange?.(next, pageSize);
              }}
              className="w-8 h-8 rounded-md border border-solid border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer text-[#09090b]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-mono font-medium text-[#09090b] tabular-nums">
              {safeCurrent} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safeCurrent >= totalPages}
              onClick={() => {
                const next = safeCurrent + 1;
                setInnerPage(next);
                pagCfg.onChange?.(next, pageSize);
              }}
              className="w-8 h-8 rounded-md border border-solid border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer text-[#09090b]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Table.Summary / Row / Cell for PrintInvoiceModal, PrintReceiptModal & Invoices detail modal
const TableSummary = ({ children, className, style }) => (
  <tfoot style={style} className={cn("bg-[#fafafa] border-0 border-t border-solid border-[#e4e4e7]", className)}>
    {children}
  </tfoot>
);

TableSummary.Row = ({ children, className, style }) => (
  <tr style={style} className={cn("border-0 border-b border-solid border-[#f4f4f5] last:border-b-0", className)}>
    {children}
  </tr>
);

TableSummary.Cell = ({ children, colSpan, rowSpan, align, className, style }) => (
  <td
    colSpan={colSpan}
    rowSpan={rowSpan}
    style={{ textAlign: align || "left", ...style }}
    className={cn("px-3 py-2.5 text-[12.5px] text-[#09090b] align-middle", className)}
  >
    {children}
  </td>
);

Table.Summary = TableSummary;

export default Table;
