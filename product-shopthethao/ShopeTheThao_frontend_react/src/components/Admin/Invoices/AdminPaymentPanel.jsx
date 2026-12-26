import React, { useCallback, useEffect, useState } from "react";
import { Button, Popconfirm, Tag } from "components/ui/shadcn";
import { toast as message } from "components/ui/Toast";
import { RefreshCw, ShieldCheck, RotateCcw, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import dayjs from "dayjs";
import paymentApi from "api/service/paymentApi";
import { formatVND } from "context/ShopContext";
import {
  getPaymentEventLabel,
  getPaymentMethodLabel,
  getPaymentProviderLabel,
  PAYMENT_STATUS_META,
} from "constants/orderStatus";

const AdminPaymentPanel = ({ invoiceId, onPaymentUpdated }) => {
  const [payment, setPayment] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!invoiceId) return;
    setLoading(true);
    try {
      const [pay, evs] = await Promise.all([
        paymentApi.getByInvoice(invoiceId),
        paymentApi.getInvoiceEvents(invoiceId).catch(() => []),
      ]);
      setPayment(pay);
      setEvents(evs);
    } catch {
      setPayment(null);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReconcile = async () => {
    if (!payment?.id || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await paymentApi.adminReconcile(payment.id);
      setPayment(res);
      await loadData();
      onPaymentUpdated?.(res);
      message.success("Đã chạy đối soát giao dịch qua cổng thanh toán.");
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể đối soát lúc này.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRefund = async () => {
    if (!payment?.id || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await paymentApi.adminRefund(payment.id, "Quản trị viên xác nhận hoàn tiền thủ công.");
      setPayment(res);
      await loadData();
      onPaymentUpdated?.(res);
      message.success("Đã đánh dấu hoàn tiền cho giao dịch.");
    } catch (err) {
      message.error(err?.response?.data?.message || "Không thể hoàn tiền giao dịch này.");
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !payment) {
    return <p className="text-xs text-[#71717a] m-0">Đang tải thông tin thanh toán...</p>;
  }

  if (!payment) {
    return <p className="text-xs text-[#71717a] m-0">Chưa có bản ghi thanh toán chi tiết cho đơn hàng này.</p>;
  }

  const tagMeta = PAYMENT_STATUS_META[payment.status] || { label: payment.status, color: "default" };
  const isPaid = payment.status === "PAID";
  const isOnline = payment.provider && payment.provider !== "COD";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono font-bold text-[#09090b]">{payment.paymentCode}</span>
          <Tag color={tagMeta.color} style={{ margin: 0 }}>
            {tagMeta.label}
          </Tag>
          <span className="px-2 py-0.5 bg-[#f4f4f5] border border-[#e4e4e7] rounded text-[11px] font-medium text-[#52525b]">
            {getPaymentMethodLabel(payment.method)}
          </span>
          <span className="px-2 py-0.5 bg-[#f4f4f5] border border-[#e4e4e7] rounded text-[11px] font-medium text-[#52525b]">
            {getPaymentProviderLabel(payment.provider)}
          </span>
          {payment.sandbox && (
            <span className="px-2 py-0.5 bg-[#fff7ed] border border-[#fdba74] rounded text-[11px] font-semibold text-[#c2410c]">
              Sandbox
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isOnline && payment.reconcileAvailable && !isPaid && (
            <Button
              size="small"
              loading={actionBusy}
              icon={<RefreshCw size={13} />}
              onClick={handleReconcile}
            >
              Đối soát API
            </Button>
          )}
          {isPaid && (
            <Popconfirm
              title="Xác nhận đánh dấu hoàn tiền?"
              description="Thao tác này chuyển trạng thái giao dịch sang Đã hoàn tiền và không thể hoàn tác."
              okText="Xác nhận hoàn tiền"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={handleRefund}
            >
              <Button
                size="small"
                danger
                loading={actionBusy}
                icon={<RotateCcw size={13} />}
              >
                Đánh dấu hoàn tiền
              </Button>
            </Popconfirm>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-[#fafafa] border border-[#e4e4e7] rounded-md p-3">
        <div>
          <span className="block text-[11px] text-[#71717a]">Số tiền</span>
          <span className="font-mono font-bold text-[#09090b]">{formatVND(payment.amount)}</span>
        </div>
        <div>
          <span className="block text-[11px] text-[#71717a]">Mã tham chiếu NH</span>
          <span className="font-mono text-[#09090b]">
            {payment.providerReference || payment.providerTxId || "—"}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#71717a]">
            {payment.paidAt ? "Thời gian nhận tiền" : "Hạn thanh toán"}
          </span>
          <span className="font-mono text-[#09090b]">
            {payment.paidAt
              ? dayjs(payment.paidAt).format("DD/MM/YYYY HH:mm")
              : payment.expiresAt
                ? dayjs(payment.expiresAt).format("DD/MM/YYYY HH:mm")
                : "—"}
          </span>
        </div>
      </div>

      {payment.failureReason && (
        <div className="flex items-start gap-2 text-xs text-[#9a3412] bg-[#fff7ed] border border-[#fed7aa] rounded-md p-2.5">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
          <span>{payment.failureReason}</span>
        </div>
      )}

      {events.length > 0 && (
        <div className="flex flex-col gap-1.5 border border-[#e4e4e7] rounded-md p-3 max-h-[200px] overflow-y-auto">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#71717a] mb-1">
            <ShieldCheck size={12} />
            <span>Nhật ký sự kiện thanh toán ({events.length})</span>
          </div>
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-start justify-between gap-3 text-xs border-t border-[#f4f4f5] pt-1.5 first:border-t-0 first:pt-0"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ev.eventType === "PAID" ? (
                    <CheckCircle2 size={12} className="text-[#059669] shrink-0" />
                  ) : (
                    <Clock size={12} className="text-[#71717a] shrink-0" />
                  )}
                  <span className="font-semibold text-[#09090b]">
                    {getPaymentEventLabel(ev.eventType)}
                  </span>
                  {ev.oldStatus && ev.newStatus && (
                    <span className="text-[11px] text-[#71717a]">
                      ({PAYMENT_STATUS_META[ev.oldStatus]?.label || ev.oldStatus} →{" "}
                      {PAYMENT_STATUS_META[ev.newStatus]?.label || ev.newStatus})
                    </span>
                  )}
                </div>
                {ev.message && (
                  <p className="text-[11px] text-[#52525b] m-0 mt-0.5 leading-snug">{ev.message}</p>
                )}
              </div>
              <span className="font-mono text-[10.5px] text-[#71717a] shrink-0 whitespace-nowrap">
                {ev.createdAt ? dayjs(ev.createdAt).format("DD/MM HH:mm:ss") : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminPaymentPanel;
