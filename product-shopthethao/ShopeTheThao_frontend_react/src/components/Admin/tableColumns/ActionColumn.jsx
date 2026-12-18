import React from "react";
import { Space, Tooltip, Popconfirm } from "antd";
import { Eye, Pencil, Trash2, Lock, Unlock, UserCog } from "lucide-react";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import { getStoredRoles, isStrictAdmin } from "utils/roleManager";

const ActionColumn = (handleEditData, handleDelete, options = {}) => {
  const {
    onView,
    viewTooltip = "Xem chi tiết",
    onToggleLock,
    onChangeRole,
    canEdit = true,
    canDelete = true,
    deleteDescription,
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

  return {
    title: "Thao tác",
    key: "actions",
    fixed: options.fixed ?? "right",
    align: "center",
    width: Math.max(88, 44 + visibleCount * 42),
    render: (_, record) => {
      const isActive = record?.status === 1;
      const isAdmin = isStrictAdmin(getStoredRoles());
      return (
        <Space size={8}>
          {showView && (
            <Tooltip title={viewTooltip}>
              <button
                type="button"
                className="ss-action-btn ss-action-btn--edit"
                onClick={() => onView(record)}
                aria-label={`${viewTooltip} #${record?.id ?? ""}`}
              >
                <Eye size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          )}

          {showEdit && (
            <Tooltip title="Chỉnh sửa">
              <button
                type="button"
                className="ss-action-btn ss-action-btn--primary"
                onClick={() => handleEditData(record)}
                aria-label={`Chỉnh sửa #${record?.id ?? ""}`}
              >
                <Pencil size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          )}

          {showRoleChange && (
            <Tooltip title="Đổi vai trò / chức vụ">
              <button
                type="button"
                className="ss-action-btn ss-action-btn--info"
                onClick={() => onChangeRole(record)}
                aria-label={`Đổi vai trò ${record?.id ?? ""}`}
              >
                <UserCog size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          )}

          {showLockToggle &&
            (isActive ? (
              <Tooltip title="Khóa tài khoản">
                <button
                  type="button"
                  className="ss-action-btn ss-action-btn--warning"
                  onClick={() => onToggleLock(record)}
                  aria-label={`Khóa tài khoản ${record?.id ?? ""}`}
                >
                  <Lock size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              </Tooltip>
            ) : (
              <Popconfirm
                title="Mở khóa tài khoản?"
                description={`Khôi phục quyền đăng nhập cho tài khoản ${record?.fullname || record?.id || ""}?`}
                okText="Mở khóa"
                cancelText="Hủy"
                onConfirm={() => onToggleLock(record)}
              >
                <Tooltip title="Mở khóa tài khoản">
                  <button
                    type="button"
                    className="ss-action-btn ss-action-btn--edit"
                    aria-label={`Mở khóa tài khoản ${record?.id ?? ""}`}
                  >
                    <Unlock size={15} strokeWidth={2} aria-hidden="true" />
                  </button>
                </Tooltip>
              </Popconfirm>
            ))}

          {showDelete && (
            <Popconfirm
              title={
                <div className="flex items-center gap-2">
                  <ExclamationCircleOutlined className="text-[var(--ss-danger)]" />
                  <span>Xác nhận xóa</span>
                </div>
              }
              description={
                deleteDescription ||
                (isAdmin
                  ? "Bản ghi sẽ được chuyển vào Thùng rác và có thể khôi phục sau."
                  : "Bạn có chắc chắn muốn xóa mục này?")
              }
              okText={deleteDescription ? "Xóa" : isAdmin ? "Chuyển vào thùng rác" : "Xóa"}
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={() => handleDelete(record.id)}
            >
              <Tooltip title="Xóa">
                <button
                  type="button"
                  className="ss-action-btn ss-action-btn--danger"
                  aria-label={`Xóa #${record?.id ?? ""}`}
                >
                  <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      );
    },
  };
};

export default ActionColumn;
