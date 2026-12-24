import React, { forwardRef } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Badge, Tag, Tooltip, Button } from "components/ui/shadcn";
import {
  Clock,
  Globe,
  Monitor,
  Smartphone,
  ExternalLink,
  FileSpreadsheet,
  Hash,
  Shield,
  Mail,
} from "lucide-react";
import { getActionMeta } from "pages/Admin/UserHistory/actionMeta";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { canAccessAdminRoute, getStoredRoles } from "utils/roleManager";
import { Avatar, resolveProductImage } from "components/ui";
import {
  buildReadableActivitySummary,
  extractOrderIdFromLog,
  formatIpDisplay,
  formatRelativeTimeVi,
  parseDeviceInfoDetailed,
} from "utils/activityLogHelpers";

const formatDateTime = (dateTime) => {
  if (!dateTime) return "—";
  try {
    const date = new Date(dateTime);
    if (Number.isNaN(date.getTime())) return String(dateTime);
    return date.toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return String(dateTime);
  }
};

const NotificationDetailModal = forwardRef(({ visible, notification, onClose }, ref) => {
  const navigate = useNavigate();

  if (!notification) return null;

  const meta = getActionMeta(notification.actionType);
  const summary = buildReadableActivitySummary(notification);
  const orderId = extractOrderIdFromLog(notification);
  const canViewOrders = canAccessAdminRoute(getStoredRoles(), ADMIN_ROUTES.INVOICES.LIST);
  const showOrderLinks = Boolean(orderId) && canViewOrders;
  const device = parseDeviceInfoDetailed(notification.deviceInfo);
  const DeviceIcon = device.deviceType === "mobile" ? Smartphone : Monitor;
  const isRead = notification.readStatus === 1 || Boolean(notification.read);
  const avatarSrc = notification.userAvatar
    ? resolveProductImage(notification.userAvatar)
    : null;

  const handleGoToOrder = () => {
    onClose?.();
    navigate(`${ADMIN_ROUTES.INVOICES.LIST}?orderId=${encodeURIComponent(orderId)}`);
  };

  const handleGoToInvoiceDetails = () => {
    onClose?.();
    navigate(`${ADMIN_ROUTES.INVOICES.DETAILS}?orderId=${encodeURIComponent(orderId)}`);
  };

  return (
    <Modal
      ref={ref}
      title={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 10,
            paddingRight: 28,
          }}
        >
          <span
            style={{
              whiteSpace: "nowrap",
              fontWeight: 700,
              fontSize: 16,
              color: "#141413",
            }}
          >
            Chi tiết thông báo
          </span>
          <Tag color={meta.color} style={{ marginInlineEnd: 0, fontWeight: 600 }}>
            {meta.label}
          </Tag>
          {summary.method && (
            <Tag color="geekblue" style={{ marginInlineEnd: 0 }}>
              {summary.method}
            </Tag>
          )}
        </div>
      }
      open={visible}
      onCancel={onClose}
      width={620}
      maskClosable={true}
      centered
      className="notification-detail-modal"
      footer={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: showOrderLinks ? "space-between" : "flex-end",
            gap: 8,
            paddingTop: 4,
          }}
        >
          {showOrderLinks && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Button
                type="primary"
                onClick={handleGoToOrder}
                icon={<ExternalLink size={14} strokeWidth={2} />}
              >
                Xem đơn hàng #{orderId}
              </Button>
              <Button
                onClick={handleGoToInvoiceDetails}
                icon={<FileSpreadsheet size={14} strokeWidth={2} />}
              >
                Chi tiết hóa đơn
              </Button>
            </div>
          )}
          <Button onClick={onClose}>Đóng</Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pt-2">
        {/* Actor & Environment Metadata Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-[#e7e5e0] bg-[#fafaf8] p-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              src={avatarSrc}
              name={notification.username || notification.userId || "U"}
              size="sm"
              className="shrink-0 border border-[#e7e5e0]"
            />
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
                Người thực hiện
              </div>
              <div className="text-xs font-semibold text-[#141413] truncate">
                {notification.username || notification.userId || "N/A"}
                {notification.userId && notification.username !== notification.userId && (
                  <span className="font-mono text-[#6b6a65] ml-1">
                    ({notification.userId})
                  </span>
                )}
              </div>
              {notification.userEmail && (
                <div className="text-[11px] text-[#6b6a65] flex items-center gap-1 truncate">
                  <Mail size={10} className="shrink-0" />
                  <span className="truncate">{notification.userEmail}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white border border-[#e7e5e0] text-[#141413]">
              <Clock size={15} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
                Thời gian
              </div>
              <div className="text-xs font-semibold text-[#141413] tabular-nums truncate">
                {formatDateTime(notification.historyDateTime)}
              </div>
              {notification.historyDateTime && (
                <div className="text-[11px] text-[#6b6a65]">
                  {formatRelativeTimeVi(notification.historyDateTime)}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white border border-[#e7e5e0] text-[#141413]">
              <Globe size={15} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
                Địa chỉ IP
              </div>
              <div className="text-xs font-mono font-medium text-[#141413] truncate">
                {formatIpDisplay(notification.ipAddress)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white border border-[#e7e5e0] text-[#141413]">
              <DeviceIcon size={15} strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] uppercase tracking-wider text-[#6b6a65]">
                Thiết bị / Trình duyệt
              </div>
              <Tooltip title={notification.deviceInfo || "Không có thông tin thiết bị"}>
                <div className="text-xs font-medium text-[#141413] truncate">
                  {device.label}
                </div>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Structured Detail Content */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#6b6a65] mb-2">
            Nội dung chi tiết
          </div>
          <div className="rounded-lg border border-[#e7e5e0] bg-white p-4">
            {summary.headline && (
              <div className="text-sm font-semibold text-[#141413] leading-snug">
                {summary.headline}
              </div>
            )}

            {summary.parsed.keyValues.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-[#f0efe9] pt-3">
                {summary.parsed.keyValues.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded-md bg-[#fafaf8] px-3 py-2 border border-[#f0efe9]"
                  >
                    <div className="text-[11px] text-[#6b6a65]">{item.label}</div>
                    <div className="text-xs font-semibold text-[#141413] mt-0.5 break-words tabular-nums">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {summary.parsed.lines.length > 0 && (
              <div className="mt-2.5 flex flex-col gap-1 text-xs text-[#3f3e3b] leading-relaxed">
                {summary.parsed.lines.map((line, idx) => (
                  <div key={idx} className="break-words">
                    • {line}
                  </div>
                ))}
              </div>
            )}

            {!summary.headline &&
              summary.parsed.keyValues.length === 0 &&
              summary.parsed.lines.length === 0 && (
                <div className="text-xs text-[#6b6a65] italic">
                  Không có nội dung ghi chú.
                </div>
              )}
          </div>
        </div>

        {/* Clean System Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-[#f0efe9] bg-[#fafaf8] px-3.5 py-2.5">
          <div>
            <div className="text-[11px] text-[#6b6a65] flex items-center gap-1">
              <Hash size={11} /> Mã bản ghi
            </div>
            <div className="text-xs font-mono font-semibold text-[#141413] mt-0.5">
              #{notification.idHistory ?? "N/A"}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#6b6a65] flex items-center gap-1">
              <Shield size={11} /> Vai trò
            </div>
            <div className="mt-0.5">
              <Tag color={summary.roleMeta.tagColor} style={{ margin: 0, fontSize: 11 }}>
                {summary.roleMeta.label}
              </Tag>
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#6b6a65]">Kết quả</div>
            <div className="mt-0.5">
              {notification.status === 1 ? (
                <Badge status="success" text={<span className="text-xs">Thành công</span>} />
              ) : (
                <Badge status="error" text={<span className="text-xs">Thất bại</span>} />
              )}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#6b6a65]">Trạng thái đọc</div>
            <div className="mt-0.5">
              {isRead ? (
                <Badge status="success" text={<span className="text-xs">Đã đọc</span>} />
              ) : (
                <Badge status="processing" text={<span className="text-xs">Chưa đọc</span>} />
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
});

export default NotificationDetailModal;
