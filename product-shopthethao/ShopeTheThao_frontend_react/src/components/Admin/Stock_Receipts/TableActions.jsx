import React from "react";
import { Tooltip, Space, Popconfirm } from "antd";
import { Printer, Pencil, Trash2 } from "lucide-react";
import { ExclamationCircleOutlined } from "@ant-design/icons";

const TableActions = ({ record, onEdit, onDelete, onView }) => (
  <Space size={8}>
    {onView && (
      <Tooltip title="Xem & In phiếu nhập">
        <button
          type="button"
          className="ss-action-btn"
          onClick={() => onView(record)}
          aria-label={`Xem và in phiếu nhập #${record.id}`}
        >
          <Printer size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>
    )}
    {onEdit && (
      <Tooltip title="Chỉnh sửa phiếu nhập">
        <button
          type="button"
          className="ss-action-btn ss-action-btn--primary"
          onClick={() => onEdit(record)}
          aria-label={`Chỉnh sửa phiếu nhập #${record.id}`}
        >
          <Pencil size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </Tooltip>
    )}
    {onDelete && (
      <Popconfirm
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ExclamationCircleOutlined style={{ color: "#dc2626" }} />
            <span>Xóa phiếu nhập kho?</span>
          </div>
        }
        description={`Bạn có chắc chắn muốn xóa phiếu nhập #${record.id}? Tồn kho sẽ được hoàn lại tương ứng.`}
        okText="Xóa"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
        onConfirm={() => onDelete(record.id)}
      >
        <Tooltip title="Xóa phiếu nhập">
          <button
            type="button"
            className="ss-action-btn ss-action-btn--danger"
            aria-label={`Xóa phiếu nhập #${record.id}`}
          >
            <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </Tooltip>
      </Popconfirm>
    )}
  </Space>
);

export default TableActions;
