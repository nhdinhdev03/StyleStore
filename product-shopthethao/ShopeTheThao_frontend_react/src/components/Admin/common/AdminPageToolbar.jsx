import React from "react";
import { Button, Input, Tooltip } from "antd";
import { PlusOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";

/**
 * Unified Admin Search + Filters + Refresh + Primary Action Toolbar.
 * Mobile-first: stacked full-width search + full-width filter/action controls on narrow phones,
 * single aligned horizontal row on tablet/desktop.
 */
const AdminPageToolbar = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Tìm kiếm...",
  showSearch = true,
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
    <div
      className={`flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 mb-4 ${className}`}
    >
      {showSearch && (
        <Input
          allowClear
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
          prefix={<SearchOutlined className="text-[#94A3B8]" />}
          placeholder={searchPlaceholder}
          className="w-full sm:flex-1 sm:min-w-[200px] !h-[42px] !rounded-lg"
        />
      )}
      {extra && (
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
          {extra}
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
  );
};

export default AdminPageToolbar;
