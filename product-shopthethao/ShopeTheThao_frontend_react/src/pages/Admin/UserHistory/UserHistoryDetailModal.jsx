import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Descriptions, Tag, Space, Button, Tooltip } from "antd";
import { ExternalLink, FileSpreadsheet } from "lucide-react";
import dayjs from "dayjs";
import { getActionMeta } from "./actionMeta";
import { ADMIN_ROUTES } from "constants/routeConstants";
import {
  extractOrderIdFromLog,
  parseDeviceInfo,
  parseLogSegments,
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
  const orderId = extractOrderIdFromLog(record);
  const parsedNote = parseLogSegments(record.note);
  const deviceLabel = parseDeviceInfo(record.deviceInfo);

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
      width={680}
      footer={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: orderId ? "space-between" : "flex-end",
            gap: 8,
            paddingTop: 4,
          }}
        >
          {orderId && (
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
          <Space wrap size="small">
            <span className="font-semibold">{record.username || "—"}</span>
            {record.userId && <Tag color="purple">{record.userId}</Tag>}
            {record.userRole && <Tag color="cyan">{record.userRole}</Tag>}
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="Loại hành động">
          <Space wrap size="small">
            <Tag color={meta.color}>{meta.label}</Tag>
            <span className="text-xs font-mono text-ink-muted">
              ({record.actionType || "SYSTEM"})
            </span>
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái">
          <Tag color={record.status === 1 ? "success" : "error"}>
            {record.status === 1 ? "Thành công" : "Thất bại"}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Chi tiết nội dung">
          <div className="flex flex-col gap-2">
            {parsedNote.headline && (
              <div className="font-semibold text-[#141413]">{parsedNote.headline}</div>
            )}
            {parsedNote.keyValues.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {parsedNote.keyValues.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded bg-[#fafaf8] px-2.5 py-1.5 border border-[#f0efe9]"
                  >
                    <span className="text-[11px] text-[#6b6a65] block">{item.label}</span>
                    <span className="text-xs font-semibold text-[#141413] tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {parsedNote.lines.length > 0 && (
              <div className="text-xs text-[#3f3e3b] leading-relaxed">
                {parsedNote.lines.map((line, idx) => (
                  <div key={idx}>• {line}</div>
                ))}
              </div>
            )}
            {!parsedNote.headline &&
              parsedNote.keyValues.length === 0 &&
              parsedNote.lines.length === 0 && (
                <span className="text-xs text-[#6b6a65] italic">Không có ghi chú</span>
              )}
          </div>
        </Descriptions.Item>
        <Descriptions.Item label="Thời gian">
          {record.historyDateTime
            ? dayjs(record.historyDateTime).format("HH:mm:ss DD/MM/YYYY")
            : "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Địa chỉ IP">
          <span className="font-mono">{record.ipAddress || "N/A"}</span>
        </Descriptions.Item>
        <Descriptions.Item label="Thiết bị / Trình duyệt">
          <Tooltip title={record.deviceInfo || "—"}>
            <span className="text-xs font-medium">{deviceLabel}</span>
          </Tooltip>
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};

export default UserHistoryDetailModal;
