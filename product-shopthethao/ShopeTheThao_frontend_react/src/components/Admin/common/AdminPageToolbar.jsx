import React, { useState } from "react";
import { Button, Input, Select, Tooltip } from "components/ui/shadcn";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Filter as FilterOutlined,
  Plus as PlusOutlined,
  RotateCcw,
  RotateCw,
  Search as SearchOutlined,
  SlidersHorizontal,
} from "lucide-react";

/**
 * Unified Admin Search + Filters + Sort + Reset + Refresh + Primary Action Toolbar.
 * Responsive across 320px phones, phablets, tablets (iPad), and wide desktops:
 * - Mobile (<640px): Compact 2-row header with collapsible filter drawer (keeps table/list visible above the fold).
 * - Tablet/Desktop (>=640px): Search + Refresh + Primary Action always stay cleanly anchored on Row 1;
 *   Filters + Sort + Reset flow neatly in Row 2 with zero orphan wrapped buttons.
 */
const AdminPageToolbar = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Tìm kiếm...",
  showSearch = true,
  sortValue,
  onSortChange,
  sortOptions = null,
  sortPlaceholder = "Sắp xếp",
  activeFilterCount = 0,
  onResetFilters = null,
  resultText = null,
  actionLabel,
  onAction,
  actionIcon = <PlusOutlined />,
  actionDisabled = false,
  actionTooltip,
  onRefresh,
  refreshLoading = false,
  extra = null,
  className = "",
}) => {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const count = Number(activeFilterCount) || 0;
  const hasSearch = typeof searchValue === "string" && searchValue.trim().length > 0;
  const hasActiveFilters = count > 0 || hasSearch;
  const hasSort = Array.isArray(sortOptions) && sortOptions.length > 0 && Boolean(onSortChange);
  const hasExtra = Boolean(extra);
  const hasAnyFilterControl = hasExtra || hasSort;
  const useMobileDrawer = hasAnyFilterControl;

  const actionButton =
    actionLabel && onAction ? (
      <Button
        type="primary"
        icon={actionIcon}
        disabled={actionDisabled}
        onClick={onAction}
        className="!h-[38px] !px-2.5 sm:!px-4 !rounded-md !font-medium !bg-[#18181b] !border-[#18181b] hover:!bg-[#27272a] !text-[#fafafa] shrink-0 whitespace-nowrap !text-[12px] sm:!text-[13px] !gap-1 sm:!gap-1.5 max-w-full overflow-hidden"
      >
        <span className="truncate">{actionLabel}</span>
      </Button>
    ) : null;

  const refreshButton = onRefresh ? (
    <Tooltip title="Làm mới dữ liệu">
      <Button
        icon={<RotateCw className={`w-3.5 h-3.5 ${refreshLoading ? "animate-spin" : ""}`} />}
        onClick={onRefresh}
        disabled={refreshLoading}
        aria-label="Làm mới dữ liệu"
        className="!h-[38px] !w-[38px] !p-0 !rounded-md !border-[#e4e4e7] shrink-0 inline-flex items-center justify-center"
      />
    </Tooltip>
  ) : null;

  const sortSelect = hasSort ? (
    <Select
      value={sortValue}
      onChange={onSortChange}
      placeholder={sortPlaceholder}
      suffixIcon={<ArrowUpDown size={13} className="text-[#71717a]" />}
      className="w-full sm:w-auto sm:min-w-[168px] !h-[38px]"
      options={sortOptions}
      aria-label="Sắp xếp danh sách"
    />
  ) : null;

  const resetButton =
    onResetFilters && hasActiveFilters ? (
      <Tooltip title="Xóa toàn bộ bộ lọc & sắp xếp">
        <Button
          icon={<RotateCcw size={13} />}
          onClick={onResetFilters}
          className="!h-[38px] !px-3 !rounded-md !font-medium !text-[#b91c1c] !border-[#fecaca] !bg-[#fef2f2] hover:!bg-[#fee2e2] inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <span>
            Đặt lại{count > 0 ? ` (${count})` : ""}
          </span>
        </Button>
      </Tooltip>
    ) : null;

  const wrappedAction =
    actionTooltip && actionButton ? (
      <Tooltip title={actionTooltip}>
        <span className="inline-flex min-w-0 max-w-full">{actionButton}</span>
      </Tooltip>
    ) : (
      actionButton
    );

  return (
    <div className={`ss-admin-toolbar flex flex-col gap-2 mb-4 ${className}`}>
      {/* ROW 1 — Search (full width on mobile, flex-1 on >=640px) + Refresh & Action anchored cleanly on >=640px */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        {showSearch && (
          <Input
            allowClear
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            prefix={<SearchOutlined className="text-[#a1a1aa]" />}
            placeholder={searchPlaceholder}
            className="w-full sm:flex-1 sm:min-w-[200px] !h-[38px] !rounded-md"
          />
        )}

        {/* Desktop / Tablet inline Refresh + Primary Action (never wraps onto orphan Row 3!) */}
        {(refreshButton || wrappedAction) && (
          <div className="hidden sm:flex items-center gap-2 shrink-0 sm:ml-auto">
            {refreshButton}
            {wrappedAction}
          </div>
        )}

        {/* Mobile (<640px) compact single-row controls bar */}
        {(hasAnyFilterControl || refreshButton || wrappedAction) && (
          <div className="flex flex-nowrap sm:hidden items-center gap-1.5 w-full min-w-0">
            {useMobileDrawer && (
              <Button
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                aria-label="Mở hoặc thu gọn bộ lọc"
                className={`!h-[38px] !px-2.5 sm:!px-3 !rounded-md shrink-0 inline-flex items-center gap-1 sm:gap-1.5 !text-[12px] sm:!text-[12.5px] !font-medium ${
                  filtersOpen || count > 0
                    ? "!bg-[#18181b] !text-[#fafafa] !border-[#18181b]"
                    : "!bg-white !text-[#09090b] !border-[#e4e4e7]"
                }`}
              >
                <SlidersHorizontal size={13.5} aria-hidden="true" />
                <span>Lọc{count > 0 ? ` (${count})` : ""}</span>
                {filtersOpen ? (
                  <ChevronUp size={13} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} aria-hidden="true" />
                )}
              </Button>
            )}

            {refreshButton}

            {wrappedAction ? (
              <div className="ml-auto min-w-0 flex justify-end">{wrappedAction}</div>
            ) : onResetFilters && hasActiveFilters ? (
              <Button
                icon={<RotateCcw size={13} />}
                onClick={onResetFilters}
                className="ml-auto shrink-0 !h-[38px] !px-2.5 !rounded-md !font-medium !text-[12.5px] !text-[#b91c1c] !border-[#fecaca] !bg-[#fef2f2] inline-flex items-center justify-center gap-1"
              >
                <span className="truncate">Đặt lại{count > 0 ? ` (${count})` : ""}</span>
              </Button>
            ) : null}
          </div>
        )}
      </div>

      {/* Mobile collapsible Filter & Sort Drawer */}
      {useMobileDrawer && filtersOpen && (
        <div className="sm:hidden p-2.5 rounded-lg bg-[#fafafa] border border-[#e4e4e7] flex flex-col gap-2">
          {hasExtra ? (
            <div className="ss-admin-toolbar-drawer grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              {extra}
              {sortSelect}
            </div>
          ) : (
            <div className="ss-admin-toolbar-drawer flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#71717a]">
                Sắp xếp danh sách
              </span>
              {sortSelect}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#e4e4e7]">
            {onResetFilters && hasActiveFilters ? (
              <Button
                icon={<RotateCcw size={13} />}
                onClick={onResetFilters}
                className="flex-1 !h-[38px] !px-2.5 !rounded-md !text-[12.5px] !font-medium !text-[#b91c1c] !border-[#fecaca] !bg-[#fef2f2]"
              >
                Đặt lại{count > 0 ? ` (${count})` : ""}
              </Button>
            ) : (
              <span className="text-[11px] text-[#71717a]">
                {hasExtra ? "Lọc trên toàn bộ dữ liệu hệ thống" : "Sắp xếp danh sách hiện tại"}
              </span>
            )}
            <Button
              type="primary"
              onClick={() => setFiltersOpen(false)}
              className="!h-[38px] !px-4 !rounded-md !text-[12.5px] !font-medium !bg-[#18181b] !border-[#18181b] shrink-0"
            >
              Xong
            </Button>
          </div>
        </div>
      )}

      {/* Desktop / Tablet Row 2 — Filters + Sort + Dynamic Reset */}
      {(hasExtra || hasSort || (onResetFilters && hasActiveFilters)) && (
        <div className="ss-admin-toolbar-filters hidden sm:flex flex-wrap items-center gap-2">
          {extra}
          {sortSelect}
          {resetButton}
        </div>
      )}

      {/* Summary Bar — Count + quick 1-tap Reset on mobile when Row 2 holds primary Add CTA & drawer is closed */}
      {(resultText || (wrappedAction && !filtersOpen && hasActiveFilters && onResetFilters)) && (
        <div className="flex items-center justify-between gap-2 px-0.5 min-h-[20px]">
          {resultText ? (
            <div className="flex items-center gap-1.5 text-[11.5px] text-[#71717a] min-w-0">
              <FilterOutlined className="text-[11px] shrink-0" />
              <span className="truncate">{resultText}</span>
            </div>
          ) : (
            <span />
          )}
          {wrappedAction && !filtersOpen && onResetFilters && hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="sm:hidden inline-flex items-center gap-1 text-[11.5px] font-medium text-[#b91c1c] bg-transparent border-0 py-1.5 px-2 -mr-2 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RotateCcw size={11.5} aria-hidden="true" />
              Đặt lại{count > 0 ? ` (${count})` : ""}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminPageToolbar;
