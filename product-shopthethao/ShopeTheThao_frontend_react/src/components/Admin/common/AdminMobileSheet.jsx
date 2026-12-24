import React from "react";
import { Button, Drawer, Popconfirm, Tag } from "components/ui/shadcn";
import { ChevronLeft, Edit3, Trash2 } from "lucide-react";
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
  height = "100dvh",
  fullScreen = true,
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
      height={fullScreen ? "100dvh" : height}
      zIndex={1100}
      closable={false}
      destroyOnClose
      rootClassName={
        fullScreen
          ? "ss-admin-mobile-sheet"
          : "ss-admin-mobile-sheet ss-admin-mobile-sheet--sheet"
      }
      styles={{
        wrapper: fullScreen
          ? {
              borderRadius: 0,
              overflow: "hidden",
              height: "100dvh",
              maxHeight: "100dvh",
              boxShadow: "none",
            }
          : {
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              overflow: "hidden",
              maxHeight: "92dvh",
              boxShadow: "0 -14px 44px -4px rgba(11, 19, 36, 0.24)",
            },
        content: fullScreen
          ? {
              borderRadius: 0,
              overflow: "hidden",
              background: "#FFFFFF",
            }
          : {
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              overflow: "hidden",
              background: "#FFFFFF",
            },
        body: {
          padding: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          minHeight: 0,
          background: "#FFFFFF",
        },
      }}
    >
      {/* Compact Sticky Top Bar */}
      <div className="ss-admin-mobile-sheet-topbar">
        {!fullScreen && (
          <div
            className="w-11 h-[5px] rounded-full bg-[#94A3B8] mx-auto mb-2.5"
            aria-hidden="true"
          />
        )}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Quay lại danh sách"
            className="h-10 pl-1 pr-3 -ml-1.5 rounded-md bg-transparent hover:bg-[#f4f4f5] active:scale-95 text-[#09090b] border-0 inline-flex items-center gap-1 text-[13.5px] font-semibold cursor-pointer transition-all shrink-0"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            <span>Quay lại</span>
          </button>

          {((code !== undefined && code !== null && code !== "") || badge) && (
            <div className="flex items-center gap-1.5 min-w-0 justify-end">
              {code !== undefined && code !== null && code !== "" && (
                <span className="text-[11px] font-mono font-medium text-[#52525b] bg-[#f4f4f5] border border-[#e4e4e7] px-2 py-0.5 rounded-md shrink-0">
                  {String(code).startsWith("#") ? code : `#${code}`}
                </span>
              )}
              {badge &&
                (typeof badge === "object" && badge.label ? (
                  <Tag
                    color={badge.color || "default"}
                    className="!m-0 !text-[11px] !font-bold !leading-tight !rounded-md !px-2 !py-0.5 shrink-0"
                  >
                    {badge.label}
                  </Tag>
                ) : (
                  badge
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 flex flex-col gap-4">
        {(title || subtitle) && (
          <div className="pb-3 border-b border-[#e4e4e7]">
            <h3 className="text-[17px] font-semibold text-[#09090b] leading-[1.35] m-0 break-words tracking-[-0.02em]">
              {title || "Chi tiết"}
            </h3>
            {subtitle && (
              <p className="text-[13px] text-[#71717a] m-0 mt-1 break-words">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {fields.length > 0 && (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
            {fields
              .filter((f) => f && f.hidden !== true)
              .map((field, idx) => (
                <div
                  key={field.key || field.label || idx}
                  className={`p-3 rounded-lg bg-[#fafafa] border border-[#e4e4e7] min-w-0 ${
                    field.fullWidth ? "min-[360px]:col-span-2" : ""
                  }`}
                >
                  <span className="block text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#71717a]">
                    {field.label}
                  </span>
                  <div
                    className={`mt-1 text-[13.5px] font-semibold break-words leading-snug ${
                      field.mono ? "font-mono tabular-nums" : ""
                    } ${field.valueClassName || "text-[#09090b]"}`}
                  >
                    {field.value ?? "—"}
                  </div>
                </div>
              ))}
          </div>
        )}
        <div className={children ? "pb-2 flex flex-col gap-4" : "hidden"}>
          {children}
        </div>
      </div>

      {/* Sticky Footer Actions with Safe-Area Clearance */}
      {hasFooter && (
        <div className="ss-admin-mobile-sheet-footer flex flex-wrap items-center gap-2">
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
                  className="flex-1 min-w-[120px] !h-[42px] !rounded-md !text-[13px] !font-medium !bg-[#18181b] !border-[#18181b] !text-[#fafafa] shadow-sm"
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
                    className="!h-[42px] !px-3.5 !rounded-md !text-[13px] !font-medium !border-[#fecaca] !bg-[#fef2f2] !text-[#b91c1c] hover:!bg-[#fee2e2] shrink-0"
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
