import React from "react";
import { Printer, Pencil, Trash2 } from "lucide-react";
import ResponsiveRowActions from "components/Admin/common/ResponsiveRowActions";

const TableActions = ({ record, onEdit, onDelete, onView }) => {
  const actions = [];

  if (onView) {
    actions.push({
      key: "view",
      label: "Xem & In phiếu nhập",
      ariaLabel: `Xem và in phiếu nhập #${record.id}`,
      tone: "default",
      icon: <Printer size={15} strokeWidth={2} aria-hidden="true" />,
      onClick: () => onView(record),
    });
  }

  if (onEdit) {
    actions.push({
      key: "edit",
      label: "Chỉnh sửa phiếu nhập",
      ariaLabel: `Chỉnh sửa phiếu nhập #${record.id}`,
      tone: "primary",
      icon: <Pencil size={15} strokeWidth={2} aria-hidden="true" />,
      onClick: () => onEdit(record),
    });
  }

  if (onDelete) {
    actions.push({
      key: "delete",
      label: "Xóa phiếu nhập",
      ariaLabel: `Xóa phiếu nhập #${record.id}`,
      tone: "danger",
      icon: <Trash2 size={15} strokeWidth={2} aria-hidden="true" />,
      onClick: () => onDelete(record.id),
      confirm: {
        title: "Xóa phiếu nhập kho?",
        description: `Bạn có chắc chắn muốn xóa phiếu nhập #${record.id}? Tồn kho sẽ được hoàn lại tương ứng.`,
        okText: "Xóa",
        cancelText: "Hủy",
        danger: true,
      },
    });
  }

  return <ResponsiveRowActions actions={actions} />;
};

export default TableActions;
