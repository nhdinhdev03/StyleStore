import React from "react";
import { Button, Input } from "antd";
import { PlusOutlined, SearchOutlined } from "@ant-design/icons";

/**
 * Unified Admin Search + Primary Action Toolbar.
 * Mobile-first: stacked full-width search + full-width primary button on narrow phones,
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
  extra = null,
  className = "",
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 mb-4 ${className}`}
    >
      {showSearch && (
        <Input
          allowClear
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
          prefix={<SearchOutlined className="text-[#94A3B8]" />}
          placeholder={searchPlaceholder}
          className="flex-1 min-w-0 !h-[42px] !rounded-lg"
        />
      )}
      {extra && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{extra}</div>
      )}
      {actionLabel && onAction && (
        <Button
          type="primary"
          icon={actionIcon}
          disabled={actionDisabled}
          onClick={onAction}
          className="w-full sm:w-auto !h-[42px] !px-4 !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324] shrink-0"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default AdminPageToolbar;
