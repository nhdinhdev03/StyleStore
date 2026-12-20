import React from "react";
import { Eye, Pencil, Trash2, Lock, Unlock, UserCog } from "lucide-react";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";
import { getIsMobileViewport } from "hooks/useIsMobileViewport";
import ResponsiveRowActions from "components/Admin/common/ResponsiveRowActions";

const ActionColumn = (handleEditData, handleDelete, options = {}) => {
  const {
    onView,
    viewTooltip = "Xem chi tiết",
    onToggleLock,
    onChangeRole,
    canEdit = true,
    canDelete = true,
    deleteTitle = "Xác nhận xóa",
    deleteDescription,
    deleteOkText,
    isMobile: isMobileOption,
  } = options;

  const showView = typeof onView === "function";
  const showEdit = canEdit && typeof handleEditData === "function";
  const showDelete = canDelete && typeof handleDelete === "function";
  const showLockToggle = typeof onToggleLock === "function";
  const showRoleChange =
    typeof onChangeRole === "function" && isStrictAdmin(getStoredRoles());

  const visibleCount =
    (showView ? 1 : 0) +
    (showEdit ? 1 : 0) +
    (showDelete ? 1 : 0) +
    (showLockToggle ? 1 : 0) +
    (showRoleChange ? 1 : 0);

  if (visibleCount === 0) {
    return null;
  }

  const isMobile =
    typeof isMobileOption === "boolean"
      ? isMobileOption
      : getIsMobileViewport(640);

  const computedWidth = isMobile
    ? visibleCount >= 2
      ? 92
      : 68
    : Math.max(84, 28 + visibleCount * 40);

  return {
    title: "Thao tác",
    key: "actions",
    fixed: options.fixed ?? "right",
    align: "center",
    width: computedWidth,
    render: (_, record) => {
      const isActive = record?.status === 1;
      const isAdmin = isStrictAdmin(getStoredRoles());
      const actions = [];

      if (showView) {
        actions.push({
          key: "view",
          label: viewTooltip,
          ariaLabel: `${viewTooltip} #${record?.id ?? ""}`,
          tone: "edit",
          icon: <Eye size={15} strokeWidth={2} aria-hidden="true" />,
          onClick: () => onView(record),
        });
      }

      if (showEdit) {
        actions.push({
          key: "edit",
          label: "Chỉnh sửa",
          ariaLabel: `Chỉnh sửa #${record?.id ?? ""}`,
          tone: "primary",
          icon: <Pencil size={15} strokeWidth={2} aria-hidden="true" />,
          onClick: () => handleEditData(record),
        });
      }

      if (showRoleChange) {
        actions.push({
          key: "role",
          label: "Đổi vai trò / chức vụ",
          ariaLabel: `Đổi vai trò ${record?.id ?? ""}`,
          tone: "info",
          icon: <UserCog size={15} strokeWidth={2} aria-hidden="true" />,
          onClick: () => onChangeRole(record),
        });
      }

      if (showLockToggle) {
        if (isActive) {
          actions.push({
            key: "lock",
            label: "Khóa tài khoản",
            ariaLabel: `Khóa tài khoản ${record?.id ?? ""}`,
            tone: "warning",
            icon: <Lock size={15} strokeWidth={2} aria-hidden="true" />,
            onClick: () => onToggleLock(record),
          });
        } else {
          actions.push({
            key: "unlock",
            label: "Mở khóa tài khoản",
            ariaLabel: `Mở khóa tài khoản ${record?.id ?? ""}`,
            tone: "edit",
            icon: <Unlock size={15} strokeWidth={2} aria-hidden="true" />,
            onClick: () => onToggleLock(record),
            confirm: {
              title: "Mở khóa tài khoản?",
              description: `Khôi phục quyền đăng nhập cho tài khoản ${record?.fullname || record?.id || ""}?`,
              okText: "Mở khóa",
              cancelText: "Hủy",
            },
          });
        }
      }

      if (showDelete) {
        actions.push({
          key: "delete",
          label: "Xóa",
          ariaLabel: `Xóa #${record?.id ?? ""}`,
          tone: "danger",
          icon: <Trash2 size={15} strokeWidth={2} aria-hidden="true" />,
          onClick: () => handleDelete(record.id),
          confirm: {
            title: deleteTitle,
            description:
              deleteDescription ||
              (isAdmin
                ? "Bản ghi sẽ được chuyển vào Thùng rác và có thể khôi phục sau."
                : "Bạn có chắc chắn muốn xóa mục này?"),
            okText:
              deleteOkText ||
              (deleteDescription
                ? "Xóa"
                : isAdmin
                ? "Chuyển vào thùng rác"
                : "Xóa"),
            cancelText: "Hủy",
            danger: true,
          },
        });
      }

      return <ResponsiveRowActions actions={actions} />;
    },
  };
};

export default ActionColumn;
