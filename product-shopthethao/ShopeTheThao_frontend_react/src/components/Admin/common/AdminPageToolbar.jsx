import React from "react";
import { Button, Input, Select, Tooltip } from "antd";
import {
  FilterOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { ArrowUpDown, RotateCcw } from "lucide-react";

/**
 * Unified Admin Search + Filters + Sort + Reset + Refresh + Primary Action Toolbar.
 * Mobile-first: stacked full-width controls on phones, crisp horizontal row on desktop.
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
  const hasActiveFilters =
    Number(activeFilterCount) > 0 ||
    (typeof searchValue === "string" && searchValue.trim().length > 0);

  const actionButton =
    actionLabel && onAction ? (
      <Button
        type="primary"
        icon={actionIcon}
        disabled={actionDisabled}
        onClick={onAction}
        className="w-full sm:w-auto !h-[42px] !px-4 !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324] shrink-0"
      >
        {actionLabel}
      </Button>
    ) : null;

  return (
    <div className={`flex flex-col gap-2 mb-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-2.5">
        {showSearch && (
          <Input
            allowClear
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            prefix={<SearchOutlined className="text-[#94A3B8]" />}
            placeholder={searchPlaceholder}
            className="w-full sm:flex-1 sm:min-w-[210px] !h-[42px] !rounded-lg"
          />
        )}

        {(extra || (Array.isArray(sortOptions) && sortOptions.length > 0) || (onResetFilters && hasActiveFilters)) && (
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
            {extra}

            {Array.isArray(sortOptions) && sortOptions.length > 0 && onSortChange && (
              <Select
                value={sortValue}
                onChange={onSortChange}
                placeholder={sortPlaceholder}
                suffixIcon={<ArrowUpDown size={13} className="text-[#64748B]" />}
                className="w-full sm:w-[175px] !h-[42px]"
                options={sortOptions}
                aria-label="Sắp xếp danh sách"
              />
            )}

            {onResetFilters && hasActiveFilters && (
              <Tooltip title="Xóa toàn bộ bộ lọc & sắp xếp">
                <Button
                  icon={<RotateCcw size={13} />}
                  onClick={onResetFilters}
                  className="!h-[42px] !px-3 !rounded-lg !font-semibold !text-[#B83B23] !border-[#FECACA] !bg-[#FEF2F2] hover:!bg-[#FEE2E2] inline-flex items-center gap-1.5 shrink-0"
                >
                  Đặt lại
                  {Number(activeFilterCount) > 0 ? ` (${activeFilterCount})` : ""}
                </Button>
              </Tooltip>
            )}
          </div>
        )}

        {(onRefresh || actionButton) && (
          <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0">
            {onRefresh && (
              <Tooltip title="Làm mới dữ liệu">
                <Button
                  icon={<ReloadOutlined spin={refreshLoading} />}
                  onClick={onRefresh}
                  disabled={refreshLoading}
                  aria-label="Làm mới dữ liệu"
                  className="!h-[42px] !w-[42px] !p-0 !rounded-lg shrink-0 inline-flex items-center justify-center"
                />
              </Tooltip>
            )}
            {actionTooltip && actionButton ? (
              <Tooltip title={actionTooltip} className="flex-1 sm:flex-none">
                <span className="inline-flex w-full sm:w-auto">{actionButton}</span>
              </Tooltip>
            ) : (
              actionButton
            )}
          </div>
        )}
      </div>

      {resultText && (
        <div className="flex items-center gap-1.5 text-[11.5px] text-[#64748B] px-0.5">
          <FilterOutlined className="text-[11px]" />
          <span>{resultText}</span>
        </div>
      )}
    </div>
  );
};

export default AdminPageToolbar;
