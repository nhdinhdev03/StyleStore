import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Descriptions, Tag, Space, Button, Tooltip } from "components/ui/shadcn";
import { ExternalLink, FileSpreadsheet, Mail, Monitor, Smartphone, Globe } from "lucide-react";
import dayjs from "dayjs";
import { getActionMeta } from "./actionMeta";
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

const UserHistoryDetailModal = ({ visible, record, onClose }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (visible && record && record.readStatus === 0) {
      const event = new CustomEvent("notificationRead", {
        detail: { idHistory: record.idHistory },
      });
      window.dispatchEvent(event);
    }
  }, [visible, record]);

  if (!record) return null;

  const meta = getActionMeta(record.actionType);
  const summary = buildReadableActivitySummary(record);
  const orderId = extractOrderIdFromLog(record);
  const canViewOrders = canAccessAdminRoute(getStoredRoles(), ADMIN_ROUTES.INVOICES.LIST);
  const showOrderLinks = Boolean(orderId) && canViewOrders;
  const device = parseDeviceInfoDetailed(record.deviceInfo);
  const DeviceIcon = device.deviceType === "mobile" ? Smartphone : Monitor;
  const avatarSrc = record.userAvatar ? resolveProductImage(record.userAvatar) : null;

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
          <span style={{ whiteSpace: "nowrap", fontWeight: 700, fontSize: 16 }}>
            Chi tiết nhật ký hoạt động
          </span>
          <Tag color={meta.color} style={{ marginInlineEnd: 0, fontWeight: 600 }}>
            {meta.label}
          </Tag>
        </div>
      }
      open={visible}
      onCancel={onClose}
      centered
      destroyOnClose
      width={680}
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
      <Descriptions bordered column={1} size="small" style={{ marginTop: 8 }}>
        <Descriptions.Item label="Mã bản ghi">
          <span className="font-mono font-semibold">#{record.idHistory}</span>
        </Descriptions.Item>
        <Descriptions.Item label="Người thực hiện">
          <div className="flex items-center gap-2.5">
            <Avatar
              src={avatarSrc}
              name={record.username || record.userId || "U"}
              size="sm"
              className="shrink-0 border border-line"
            />
            <div className="flex flex-col gap-0.5 min-w-0">
              <Space wrap size={6}>
                <span className="font-semibold text-ink">
                  {record.username || record.userId || "—"}
                </span>
                {record.userId && <Tag color="purple" style={{ margin: 0 }}>{record.userId}</Tag>}
                <Tag color={summary.roleMeta.tagColor} style={{ margin: 0 }}>
                  {summary.roleMeta.fullLabel}
                </Tag>
              </Space>
              {record.userEmail && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <Mail size={12} />
                  {record.userEmail}
                </span>
              )}
            </div>
          </div>
        </Descriptions.Item>
        <Descriptions.Item label="Loại hành động">
          <Space wrap size="small">
            <Tag color={meta.color}>{meta.label}</Tag>
            {summary.method && <Tag color="geekblue">{summary.method}</Tag>}
            <span className="text-xs font-mono text-ink-muted">
              ({record.actionType || "SYSTEM"})
            </span>
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="Kết quả">
          <Tag color={record.status === 1 ? "success" : "error"}>
            {record.status === 1 ? "Thành công" : "Thất bại"}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Chi tiết nội dung">
          <div className="flex flex-col gap-2">
            {summary.headline && (
              <div className="font-semibold text-[#141413]">{summary.headline}</div>
            )}
            {summary.parsed.keyValues.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {summary.parsed.keyValues.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded bg-[#fafaf8] px-2.5 py-1.5 border border-[#f0efe9]"
                  >
                    <span className="text-[11px] text-[#6b6a65] block">{item.label}</span>
                    <span className="text-xs font-semibold text-[#141413] tabular-nums break-words">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {summary.parsed.lines.length > 0 && (
              <div className="text-xs text-[#3f3e3b] leading-relaxed">
                {summary.parsed.lines.map((line, idx) => (
                  <div key={idx}>• {line}</div>
                ))}
              </div>
            )}
            {!summary.headline &&
              summary.parsed.keyValues.length === 0 &&
              summary.parsed.lines.length === 0 && (
                <span className="text-xs text-[#6b6a65] italic">Không có ghi chú</span>
              )}
          </div>
        </Descriptions.Item>
        <Descriptions.Item label="Thời gian">
          <Space size={8}>
            <span className="font-mono text-xs font-semibold">
              {record.historyDateTime
                ? dayjs(record.historyDateTime).format("HH:mm:ss DD/MM/YYYY")
                : "—"}
            </span>
            {record.historyDateTime && (
              <span className="text-xs text-ink-muted">
                ({formatRelativeTimeVi(record.historyDateTime)})
              </span>
            )}
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="Địa chỉ IP">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
            <Globe size={13} className="text-ink-muted" />
            {formatIpDisplay(record.ipAddress)}
          </span>
        </Descriptions.Item>
        <Descriptions.Item label="Thiết bị / Trình duyệt">
          <Tooltip title={record.deviceInfo || "—"}>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <DeviceIcon size={13} className="text-ink-muted" />
              {device.label}
            </span>
          </Tooltip>
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};

export default UserHistoryDetailModal;
