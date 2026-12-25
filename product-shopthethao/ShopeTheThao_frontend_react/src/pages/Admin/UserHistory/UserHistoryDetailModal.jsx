import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, Tag, Button } from "components/ui/shadcn";
import { ExternalLink, FileSpreadsheet, ArrowUpRight } from "lucide-react";
import { getActionMeta } from "./actionMeta";
import { ADMIN_ROUTES } from "constants/routeConstants";
import { canAccessAdminRoute, getStoredRoles } from "utils/roleManager";
import {
  buildReadableActivitySummary,
  extractOrderIdFromLog,
} from "utils/activityLogHelpers";
import ActivityDetailContent from "components/Admin/Notifications/ActivityDetailContent";

const UserHistoryDetailModal = ({ visible, record, onClose }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (visible && record && record.readStatus === 0) {
      window.dispatchEvent(
        new CustomEvent("notificationRead", {
          detail: { idHistory: record.idHistory },
        })
      );
    }
  }, [visible, record]);

  if (!record) return null;

  const meta = getActionMeta(record.actionType);
  const summary = buildReadableActivitySummary(record);
  const storedRoles = getStoredRoles();
  const orderId = extractOrderIdFromLog(record);
  const canViewOrders = canAccessAdminRoute(storedRoles, ADMIN_ROUTES.INVOICES.LIST);
  const showOrderLinks = Boolean(orderId) && canViewOrders;
  const canOpenPage =
    Boolean(summary.route) && canAccessAdminRoute(storedRoles, summary.route);

  const handleGoToOrder = () => {
    onClose?.();
    navigate(`${ADMIN_ROUTES.INVOICES.LIST}?orderId=${encodeURIComponent(orderId)}`);
  };

  const handleGoToInvoiceDetails = () => {
    onClose?.();
    navigate(`${ADMIN_ROUTES.INVOICES.DETAILS}?orderId=${encodeURIComponent(orderId)}`);
  };

  const handleGoToModulePage = () => {
    onClose?.();
    navigate(summary.route);
  };

  return (
    <Modal
      title={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            paddingRight: 28,
          }}
        >
          <span style={{ whiteSpace: "nowrap", fontWeight: 700, fontSize: 16 }}>
            Chi tiết nhật ký hoạt động
          </span>
          <Tag color={meta.color} style={{ marginInlineEnd: 0, fontWeight: 600 }}>
            {meta.label}
          </Tag>
          <Tag color="default" style={{ marginInlineEnd: 0 }}>
            {summary.pageLabel}
          </Tag>
        </div>
      }
      open={visible}
      onCancel={onClose}
      centered
      destroyOnClose
      width={720}
      footer={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: showOrderLinks || canOpenPage ? "space-between" : "flex-end",
            gap: 8,
            paddingTop: 4,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {showOrderLinks && (
              <>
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
              </>
            )}
            {canOpenPage && !showOrderLinks && (
              <Button
                onClick={handleGoToModulePage}
                icon={<ArrowUpRight size={14} strokeWidth={2} />}
              >
                Mở trang {summary.pageLabel}
              </Button>
            )}
          </div>
          <Button onClick={onClose}>Đóng</Button>
        </div>
      }
    >
      <ActivityDetailContent record={record} />
    </Modal>
  );
};

export default UserHistoryDetailModal;
