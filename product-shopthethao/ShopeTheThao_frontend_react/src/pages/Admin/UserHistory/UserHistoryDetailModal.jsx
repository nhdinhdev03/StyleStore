import React, { useEffect } from "react";
import { Modal, Descriptions, Tag, Space } from "antd";
import dayjs from "dayjs";
import { getActionMeta } from "./actionMeta";

const UserHistoryDetailModal = ({ visible, record, onClose }) => {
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

  return (
    <Modal
      title="Chi tiết nhật ký hoạt động"
      open={visible}
      onCancel={onClose}
      footer={null}
      width={680}
    >
      <Descriptions bordered column={1} size="small">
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
          <div style={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>
            {record.note || "Không có ghi chú"}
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
          <span className="text-xs break-all">{record.deviceInfo || "—"}</span>
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};

export default UserHistoryDetailModal;
