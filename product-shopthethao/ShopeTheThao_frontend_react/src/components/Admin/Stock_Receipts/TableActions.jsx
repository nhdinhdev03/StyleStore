import React from "react";
import { Button, Tooltip, Space, Popconfirm } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashAlt, faEdit, faPrint } from "@fortawesome/free-solid-svg-icons";

const TableActions = ({ record, onEdit, onDelete, onView }) => (
  <Space size="small">
    <Tooltip title="Xem & In phiếu nhập">
      <Button
        size="small"
        icon={<FontAwesomeIcon icon={faPrint} />}
        onClick={() => onView(record)}
        aria-label={`Xem phiếu nhập #${record.id}`}
      />
    </Tooltip>
    <Tooltip title="Chỉnh sửa">
      <Button
        type="primary"
        size="small"
        icon={<FontAwesomeIcon icon={faEdit} />}
        onClick={() => onEdit(record)}
        aria-label={`Sửa phiếu nhập #${record.id}`}
      />
    </Tooltip>
    <Popconfirm
      title="Xóa phiếu nhập kho?"
      description={`Bạn có chắc chắn muốn xóa phiếu nhập #${record.id}?`}
      okText="Xóa"
      cancelText="Hủy"
      okButtonProps={{ danger: true }}
      onConfirm={() => onDelete(record.id)}
    >
      <Tooltip title="Xóa phiếu">
        <Button
          danger
          size="small"
          icon={<FontAwesomeIcon icon={faTrashAlt} />}
          aria-label={`Xóa phiếu nhập #${record.id}`}
        />
      </Tooltip>
    </Popconfirm>
  </Space>
);

export default TableActions;
