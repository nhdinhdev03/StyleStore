import React from "react";
import { Button, Drawer, Popconfirm, Tag } from "antd";
import { Edit3, Trash2, X } from "lucide-react";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";

/**
 * Reusable mobile bottom-sheet detail drawer for Admin management pages.
 * Renders header (code badge, status tag, title, close button),
 * crisp 2-column detail grid + custom body slot, and RBAC-aware sticky action bar.
 */
const AdminMobileSheet = ({
  open,
  onClose,
  code,
  badge,
  title,
  subtitle,
  fields = [],
  children,
  extraActions = null,
  onEdit = null,
  editLabel = "Chỉnh sửa",
  onDelete = null,
  deleteLabel = "Xóa",
  deleteTitle = "Xác nhận xóa mục này?",
  deleteDescription,
  deleteOkText,
  softDelete = true,
  height = "84dvh",
  footerContent = null,
}) => {
  const isAdmin = isStrictAdmin(getStoredRoles());
  const useTrashCopy = softDelete && isAdmin && !deleteDescription;
  const resolvedDeleteDesc =
    deleteDescription ||
    (useTrashCopy
      ? "Bản ghi sẽ được chuyển vào Thùng rác và có thể khôi phục sau."
      : "Thao tác này không thể hoàn tác.");
  const resolvedDeleteOk =
    deleteOkText || (useTrashCopy ? "Chuyển vào thùng rác" : "Xóa");
  const hasFooter = Boolean(footerContent || extraActions || onEdit || onDelete);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="bottom"
      height={height}
      closable={false}
      destroyOnClose
      styles={{
        wrapper: {
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          overflow: "hidden",
        },
        body: {
          padding: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          background: "#FFFFFF",
        },
      }}
    >
      {/* Drag Handle & Header */}
      <div className="shrink-0 px-4 pt-2.5 pb-3 border-b border-[#E2E8F0] bg-white">
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mb-3"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {(code !== undefined && code !== null && code !== "" || badge) && (
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                {code !== undefined && code !== null && code !== "" && (
                  <span className="text-[11px] font-mono font-bold text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded">
                    {String(code).startsWith("#") ? code : `#${code}`}
                  </span>
                )}
                {badge &&
                  (typeof badge === "object" && badge.label ? (
                    <Tag
                      color={badge.color || "default"}
                      className="!m-0 !text-[11px] !font-semibold !leading-tight"
                    >
                      {badge.label}
                    </Tag>
                  ) : (
                    badge
                  ))}
              </div>
            )}
            <h3 className="text-[16px] font-bold text-[#0B1324] leading-snug m-0 break-words">
              {title || "Chi tiết"}
            </h3>
            {subtitle && (
              <p className="text-[12px] text-[#64748B] m-0 mt-0.5 break-words">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="w-9 h-9 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] border-0 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 flex flex-col gap-4">
        {fields.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {fields
              .filter((f) => f && f.hidden !== true)
              .map((field, idx) => (
                <div
                  key={field.key || field.label || idx}
                  className={`p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-w-0 ${
                    field.fullWidth ? "col-span-2" : ""
                  }`}
                >
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
                    {field.label}
                  </span>
                  <div
                    className={`mt-0.5 text-[13px] font-bold break-words ${
                      field.mono ? "font-mono tabular-nums" : ""
                    } ${field.valueClassName || "text-[#0B1324]"}`}
                  >
                    {field.value ?? "—"}
                  </div>
                </div>
              ))}
          </div>
        )}
        {children}
      </div>

      {/* Sticky Footer Actions */}
      {hasFooter && (
        <div className="shrink-0 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[#E2E8F0] bg-white flex flex-wrap items-center gap-2">
          {footerContent || (
            <>
              {extraActions}
              {onEdit && (
                <Button
                  type="primary"
                  icon={<Edit3 className="w-4 h-4" />}
                  onClick={() => {
                    onClose?.();
                    onEdit();
                  }}
                  className="flex-1 min-w-[120px] !h-[42px] !rounded-lg !font-semibold !bg-[#0B1324] !border-[#0B1324]"
                >
                  {editLabel}
                </Button>
              )}
              {onDelete && (
                <Popconfirm
                  title={deleteTitle}
                  description={resolvedDeleteDesc}
                  okText={resolvedDeleteOk}
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                  onConfirm={async () => {
                    const result = await onDelete();
                    if (result !== false) {
                      onClose?.();
                    }
                  }}
                >
                  <Button
                    danger
                    icon={<Trash2 className="w-4 h-4" />}
                    className="!h-[42px] !px-3.5 !rounded-lg !font-semibold shrink-0"
                  >
                    {deleteLabel}
                  </Button>
                </Popconfirm>
              )}
            </>
          )}
        </div>
      )}
    </Drawer>
  );
};

export default AdminMobileSheet;
