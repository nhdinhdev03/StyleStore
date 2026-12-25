import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  XCircle,
  FlaskConical,
  QrCode,
  Building2,
} from "lucide-react";
import paymentApi from "api/service/paymentApi";
import { useAuth } from "hooks/useAuth";
import { formatVND } from "context/ShopContext";
import { ROUTES } from "constants/routeConstants";
import { toast } from "components/ui/Toast";
import {
  Breadcrumb,
  Button,
  ErrorState,
  LoadingState,
  StatusBadge,
} from "components/ui";

const formatCountdown = (remainingSec) => {
  if (remainingSec <= 0) return "00:00";
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const CopyButton = ({ value, label }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(value ?? ""));
      setCopied(true);
      toast.success(`Đã sao chép ${label}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Không thể sao chép tự động. Vui lòng chọn và sao chép thủ công.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Sao chép ${label}`}
      className="inline-flex items-center gap-1 px-2.5 h-8 bg-white border border-[#0C0D10]/20 hover:border-[#0C0D10] hover:bg-[#0C0D10] hover:text-white text-[#0C0D10] text-[11px] font-mono font-bold uppercase tracking-[0.04em] transition-colors cursor-pointer shrink-0"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
          <span>Đã chép</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sao chép</span>
        </>
      )}
    </button>
  );
};

const PaymentPage = () => {
  const { invoiceId: routeInvoiceId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // NEVER trust status/paid flags inside URL query parameters!
  // We only read invoiceId to query the authoritative backend state.
  const invoiceId = useMemo(() => {
    const raw =
      routeInvoiceId ||
      searchParams.get("invoiceId") ||
      searchParams.get("orderId") ||
      "";
    const parsed = parseInt(String(raw).replace(/[^0-9]/g, ""), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [routeInvoiceId, searchParams]);

  const [payment, setPayment] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const pollRef = useRef(null);

  const loadPaymentState = useCallback(
    async (silent = false) => {
      if (!invoiceId || !isAuthenticated) return;
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError(null);
      try {
        const [payData, evList] = await Promise.all([
          paymentApi.getByInvoice(invoiceId),
          paymentApi.getInvoiceEvents(invoiceId).catch(() => []),
        ]);
        setPayment(payData);
        setEvents(evList);
        if (payData?.expiresAt && payData?.status === "PENDING") {
          const serverMs = payData.serverTime
            ? new Date(payData.serverTime).getTime()
            : Date.now();
          const expireMs = new Date(payData.expiresAt).getTime();
          const diffSec = Math.max(0, Math.floor((expireMs - serverMs) / 1000));
          setSecondsLeft(diffSec);
        } else {
          setSecondsLeft(0);
        }
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          "Không thể tải thông tin thanh toán của đơn hàng này.";
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [invoiceId, isAuthenticated]
  );

  // Redirect unauthenticated users back to login cleanly
  useEffect(() => {
    if (!isAuthenticated) {
      const returnPath = invoiceId ? `/payment/${invoiceId}` : ROUTES.USER.ORDERS;
      sessionStorage.setItem("postLoginRedirect", returnPath);
      navigate(ROUTES.AUTH.LOGIN, { replace: true, state: { from: returnPath } });
    }
  }, [isAuthenticated, invoiceId, navigate]);

  useEffect(() => {
    loadPaymentState(false);
  }, [loadPaymentState]);

  // Countdown tick (local UI timer synced to backend serverTime)
  useEffect(() => {
    if (!payment || payment.status !== "PENDING" || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [payment, secondsLeft]);

  // Safe background polling ONLY while PENDING / PROCESSING and tab is visible
  useEffect(() => {
    if (
      !payment ||
      !["PENDING", "PROCESSING"].includes(payment.status) ||
      payment.provider === "COD"
    ) {
      if (pollRef.current) clearInterval(pollRef.current);
      return undefined;
    }

    pollRef.current = setInterval(() => {
      if (!document.hidden) {
        loadPaymentState(true);
      }
    }, 4000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [payment, loadPaymentState]);

  // Notify once when countdown hits zero -> sync authoritative state from backend
  useEffect(() => {
    if (payment?.status === "PENDING" && payment?.expiresAt && secondsLeft === 0) {
      const t = setTimeout(() => loadPaymentState(true), 1500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [payment?.status, payment?.expiresAt, secondsLeft, loadPaymentState]);

  const handleRetryPayment = async () => {
    if (!invoiceId || retrying) return;
    setRetrying(true);
    try {
      const fresh = await paymentApi.retryPayment(invoiceId);
      setPayment(fresh);
      toast.success("Đã tạo mã thanh toán mới", `Mã nội dung mới: ${fresh.paymentCode}`);
      loadPaymentState(true);
    } catch (err) {
      toast.error(
        "Không thể tạo mã mới",
        err?.response?.data?.message || "Vui lòng thử lại sau."
      );
    } finally {
      setRetrying(false);
    }
  };

  const handleCancelSession = async () => {
    if (!payment?.paymentCode || cancelling) return;
    setCancelling(true);
    try {
      const updated = await paymentApi.cancelPayment(payment.paymentCode);
      setPayment(updated);
      toast.info("Đã hủy phiên thanh toán hiện tại");
      loadPaymentState(true);
    } catch (err) {
      toast.error(
        "Không thể hủy phiên thanh toán",
        err?.response?.data?.message || "Vui lòng thử lại."
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleSandboxSimulate = async (outcome) => {
    if (!payment?.paymentCode || simulating) return;
    setSimulating(true);
    try {
      const updated = await paymentApi.simulateSandbox(payment.paymentCode, outcome);
      setPayment(updated);
      await loadPaymentState(true);
      if (outcome === "PAID") {
        toast.success("Sandbox: Đã xác nhận thanh toán thành công!");
      } else if (outcome === "DUPLICATE") {
        toast.info("Sandbox: Đã gửi lặp webhook — hệ thống bỏ qua an toàn (idempotent).");
      } else if (outcome === "AMOUNT_MISMATCH") {
        toast.warning("Sandbox: Đã mô phỏng sai số tiền — chuyển sang chờ đối soát.");
      } else {
        toast.warning(`Sandbox: Đã mô phỏng trạng thái ${outcome}.`);
      }
    } catch (err) {
      toast.error(
        "Mô phỏng thất bại",
        err?.response?.data?.message || "Không thể chạy mô phỏng Sandbox."
      );
    } finally {
      setSimulating(false);
    }
  };

  if (!isAuthenticated) {
    return <LoadingState fullPage label="Đang chuyển hướng đăng nhập..." />;
  }

  if (!invoiceId) {
    return (
      <div className="ss-container py-16">
        <ErrorState
          title="Không tìm thấy mã đơn hàng"
          description="Đường dẫn thanh toán không hợp lệ. Vui lòng kiểm tra lại trong danh sách đơn hàng."
          onRetry={() => navigate(ROUTES.USER.ORDERS)}
        />
      </div>
    );
  }

  if (loading) {
    return <LoadingState fullPage label="Đang kiểm tra trạng thái thanh toán từ máy chủ..." />;
  }

  if (error || !payment) {
    return (
      <div className="ss-container py-16">
        <ErrorState
          title="Không thể truy cập giao dịch"
          description={error || "Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn."}
          onRetry={() => loadPaymentState(false)}
        />
      </div>
    );
  }

  const isPaid = payment.status === "PAID";
  const isRefunded = payment.status === "REFUNDED";
  const isProcessing = payment.status === "PROCESSING";
  const isExpired = payment.status === "EXPIRED";
  const isFailed = payment.status === "FAILED" || payment.status === "CANCELLED";
  const isPendingOnline = payment.status === "PENDING" && payment.provider !== "COD";
  const hasUrlTamperAttempt =
    searchParams.has("status") || searchParams.has("paid") || searchParams.has("success");

  return (
    <div className="bg-[#F6F5F2] min-h-[75dvh] pb-16">
      <div className="bg-[#0C0D10] text-white border-b border-white/10">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Đơn hàng của tôi", to: ROUTES.USER.ORDERS },
              { label: `Thanh toán ${payment.orderCode || `#${invoiceId}`}` },
            ]}
            className="pt-0 pb-3 [&_a]:!text-white/60 [&_a:hover]:!text-white [&_span]:!text-white [&_svg]:!text-white/40"
          />
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="ss-athletic-heading text-[1.8rem] sm:text-[2.45rem] font-extrabold text-white leading-none m-0">
                  Thanh Toán Đơn Hàng {payment.orderCode || `#${invoiceId}`}
                </h1>
                {payment.sandbox && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E07A2F] text-white text-[10.5px] font-mono font-bold uppercase tracking-[0.1em]">
                    <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                    Sandbox cục bộ
                  </span>
                )}
              </div>
              <p className="text-[13px] text-white/70 mt-2 m-0">
                Trạng thái luôn được xác thực trực tiếp từ máy chủ — không dựa vào URL trình duyệt.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={refreshing}
              onClick={() => loadPaymentState(true)}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="!bg-white !text-[#0C0D10] hover:!bg-[#E5E5E5] shrink-0"
            >
              Kiểm tra trạng thái
            </Button>
          </div>
        </div>
      </div>

      <div className="ss-container pt-7 sm:pt-9">
        {hasUrlTamperAttempt && !isPaid && (
          <div
            role="status"
            className="mb-5 p-3.5 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Hệ thống không xác nhận thanh toán từ tham số URL. Trạng thái hiển thị bên dưới là kết quả đối chiếu trực tiếp từ máy chủ StyleStore.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left: Primary Payment State / QR Instruction */}
          <section className="lg:col-span-7 bg-white border border-[#0C0D10]/15 p-5 sm:p-7 flex flex-col gap-5">
            {isPaid || isRefunded ? (
              <div className="text-center py-6 flex flex-col items-center gap-3">
                <div className="w-14 h-14 bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] inline-flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <StatusBadge status={payment.status} />
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0C0D10] m-0">
                  {isRefunded ? "Giao dịch đã được hoàn tiền" : "Thanh toán thành công!"}
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[46ch] m-0 leading-relaxed">
                  {isRefunded
                    ? "Khoản thanh toán của đơn hàng này đã được đánh dấu hoàn tiền."
                    : `Hệ thống đã xác nhận nhận đủ ${formatVND(payment.amount)} cho đơn ${payment.orderCode}. Đơn hàng đã sẵn sàng chuẩn bị xuất kho.`}
                </p>
                <div className="w-full max-w-md mt-3 p-4 bg-[#F6F5F2] border border-[#0C0D10]/10 text-left text-xs flex flex-col gap-2">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#666A73]">Mã thanh toán</span>
                    <span className="font-mono font-bold text-[#0C0D10]">{payment.paymentCode}</span>
                  </div>
                  {payment.providerReference && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#666A73]">Mã tham chiếu NH</span>
                      <span className="font-mono font-bold text-[#0C0D10]">{payment.providerReference}</span>
                    </div>
                  )}
                  {payment.paidAt && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#666A73]">Thời gian ghi nhận</span>
                      <span className="font-mono text-[#0C0D10]">
                        {new Date(payment.paidAt).toLocaleString("vi-VN")}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-3 mt-4">
                  <Button variant="primary" onClick={() => navigate(ROUTES.USER.ORDERS)}>
                    Theo dõi đơn hàng
                  </Button>
                  <Button variant="secondary" onClick={() => navigate("/products")}>
                    Tiếp tục mua sắm
                  </Button>
                </div>
              </div>
            ) : isProcessing ? (
              <div className="py-6 flex flex-col items-center text-center gap-3">
                <div className="w-14 h-14 bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] inline-flex items-center justify-center">
                  <AlertTriangle className="w-7 h-7" aria-hidden="true" />
                </div>
                <StatusBadge status="PROCESSING" label="Chờ đối soát" />
                <h2 className="font-display text-2xl font-extrabold text-[#0C0D10] m-0">
                  Giao dịch đang chờ đối soát thủ công
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[48ch] m-0 leading-relaxed">
                  {payment.failureReason ||
                    "Hệ thống ghi nhận giao dịch có sự chênh lệch hoặc chưa đủ thông tin xác thực tự động. Vui lòng không chuyển khoản thêm và liên hệ CSKH 1900 6868."}
                </p>
                <div className="mt-3 p-3.5 bg-[#F6F5F2] border border-[#0C0D10]/10 font-mono text-xs">
                  Mã tham chiếu đối soát: <strong>{payment.paymentCode}</strong>
                </div>
              </div>
            ) : isExpired || isFailed ? (
              <div className="py-6 flex flex-col items-center text-center gap-3">
                <div className="w-14 h-14 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] inline-flex items-center justify-center">
                  <XCircle className="w-7 h-7" aria-hidden="true" />
                </div>
                <StatusBadge status={payment.status} />
                <h2 className="font-display text-2xl font-extrabold text-[#0C0D10] m-0">
                  {isExpired ? "Phiên thanh toán đã hết hạn" : "Thanh toán chưa hoàn tất"}
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[48ch] m-0 leading-relaxed">
                  {payment.failureReason ||
                    "Phiên thanh toán trước đã kết thúc hoặc bị hủy. Nếu đơn hàng vẫn còn hiệu lực, bạn có thể tạo lại mã QR mới mà không cần đặt lại đơn hàng."}
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-4">
                  {payment.retryable && (
                    <Button
                      variant="primary"
                      loading={retrying}
                      onClick={handleRetryPayment}
                      leftIcon={<RefreshCw className="w-4 h-4" />}
                    >
                      Tạo mã thanh toán mới
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => navigate(ROUTES.USER.ORDERS)}>
                    Về danh sách đơn hàng
                  </Button>
                </div>
              </div>
            ) : isPendingOnline ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#0C0D10]/10">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[#0C0D10]" aria-hidden="true" />
                    <h2 className="font-display font-extrabold text-lg sm:text-xl text-[#0C0D10] m-0">
                      Quét mã VietQR để thanh toán
                    </h2>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-xs font-mono font-bold tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hết hạn sau {formatCountdown(secondsLeft)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  {/* Dynamic QR Frame */}
                  <div className="md:col-span-5 flex flex-col items-center gap-3">
                    <div className="w-full max-w-[260px] aspect-square bg-[#F6F6F4] border border-[#0C0D10]/15 p-3 flex items-center justify-center">
                      {payment.qrUrl ? (
                        <img
                          src={payment.qrUrl}
                          alt={`Mã VietQR thanh toán ${payment.paymentCode}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="text-center p-4 flex flex-col items-center gap-2 text-[#4A4D55]">
                          <QrCode className="w-16 h-16 text-[#0C0D10]/30" aria-hidden="true" />
                          <span className="text-[11px] font-mono uppercase tracking-[0.08em] font-bold">
                            Chế độ Sandbox cục bộ
                          </span>
                          <span className="text-xs leading-snug">
                            Mã QR thật sẽ tự động hiển thị khi gắn tài khoản ngân hàng SePay trong biến môi trường.
                          </span>
                        </div>
                      )}
                    </div>
                    {payment.paymentUrl && (
                      <a
                        href={payment.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[#0C0D10] hover:text-[#C8102E] no-underline"
                      >
                        <span>Mở cổng thanh toán</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <p className="text-[11.5px] text-[#666A73] text-center m-0 inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#047857] animate-pulse motion-reduce:animate-none shrink-0" />
                      Tự động kiểm tra mỗi 4 giây
                    </p>
                  </div>

                  {/* Manual Transfer Copyable Details */}
                  <div className="md:col-span-7 flex flex-col gap-2.5">
                    <div className="p-3 bg-[#F6F5F2] border border-[#0C0D10]/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#666A73] m-0">
                          Ngân hàng thụ hưởng
                        </p>
                        <p className="text-sm font-bold text-[#0C0D10] mt-0.5 m-0 inline-flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-[#E07A2F]" aria-hidden="true" />
                          <span>{payment.bankCode || "Techcombank"}</span>
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-[#F6F5F2] border border-[#0C0D10]/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#666A73] m-0">
                          Số tài khoản
                        </p>
                        <p className="text-sm font-mono font-extrabold text-[#0C0D10] mt-0.5 m-0 tabular-nums">
                          {payment.accountNumber || "—"}
                        </p>
                      </div>
                      {payment.accountNumber && (
                        <CopyButton value={payment.accountNumber} label="số tài khoản" />
                      )}
                    </div>

                    <div className="p-3 bg-[#F6F5F2] border border-[#0C0D10]/10">
                      <p className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#666A73] m-0">
                        Chủ tài khoản
                      </p>
                      <p className="text-sm font-bold text-[#0C0D10] mt-0.5 m-0 uppercase">
                        {payment.accountName || "—"}
                      </p>
                    </div>

                    <div className="p-3 bg-[#F6F5F2] border border-[#0C0D10]/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#666A73] m-0">
                          Số tiền chính xác
                        </p>
                        <p className="text-base font-mono font-extrabold text-[#C8102E] mt-0.5 m-0 tabular-nums">
                          {formatVND(payment.amount)}
                        </p>
                      </div>
                      <CopyButton
                        value={Math.round(Number(payment.amount || 0))}
                        label="số tiền"
                      />
                    </div>

                    <div className="p-3 bg-[#FFFBEB] border border-[#FCD34D] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#92400E] m-0">
                          Nội dung chuyển khoản (Bắt buộc giữ nguyên)
                        </p>
                        <p className="text-base font-mono font-extrabold text-[#0C0D10] mt-0.5 m-0 tracking-[0.06em]">
                          {payment.transferContent || payment.paymentCode}
                        </p>
                      </div>
                      <CopyButton
                        value={payment.transferContent || payment.paymentCode}
                        label="nội dung CK"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#0C0D10]/10 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={ROUTES.USER.ORDERS}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A4D55] hover:text-[#0C0D10] no-underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Để sau — xem đơn hàng</span>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={cancelling}
                    onClick={handleCancelSession}
                  >
                    Hủy phiên thanh toán
                  </Button>
                </div>
              </>
            ) : (
              <div className="py-6 text-center flex flex-col items-center gap-3">
                <StatusBadge status={payment.status} />
                <h2 className="font-display text-xl font-extrabold text-[#0C0D10] m-0">
                  Đơn hàng thanh toán khi nhận hàng (COD)
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[44ch] m-0">
                  Bạn không cần chuyển khoản trước. Vui lòng thanh toán{" "}
                  <strong>{formatVND(payment.amount)}</strong> cho đơn vị vận chuyển khi nhận hàng.
                </p>
                <Button variant="primary" onClick={() => navigate(ROUTES.USER.ORDERS)}>
                  Theo dõi đơn hàng
                </Button>
              </div>
            )}

            {/* Local Dev/QA Sandbox Simulator — strictly hidden & backend-403 in Production */}
            {payment.sandbox && ["PENDING", "PROCESSING"].includes(payment.status) && (
              <div className="mt-2 p-4 bg-[#FFF7ED] border border-dashed border-[#E07A2F] flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.08em] text-[#9A3412]">
                  <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Khu vực kiểm thử Sandbox cục bộ (Không phải giao dịch thật)</span>
                </div>
                <p className="text-xs text-[#7C2D12] m-0 leading-relaxed">
                  Các nút dưới đây gửi sự kiện kiểm thử qua cùng máy trạng thái, khóa dòng DB và bảng chống trùng lặp Webhook như Production.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("PAID")}
                  >
                    Mô phỏng Đã thanh toán
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("AMOUNT_MISMATCH")}
                  >
                    Mô phỏng Lệch số tiền
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("FAILED")}
                  >
                    Mô phỏng Thất bại
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("EXPIRED")}
                  >
                    Mô phỏng Hết hạn
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Right: Summary & Verification Event Trail */}
          <aside className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-white border border-[#0C0D10]/15 p-5 flex flex-col gap-3">
              <h3 className="font-display text-base font-extrabold text-[#0C0D10] m-0 pb-3 border-b border-[#0C0D10]/10">
                Thông tin giao dịch
              </h3>
              <dl className="flex flex-col gap-2 text-xs m-0">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#666A73]">Mã đơn hàng</dt>
                  <dd className="font-mono font-bold text-[#0C0D10] m-0">{payment.orderCode || `#${invoiceId}`}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#666A73]">Mã thanh toán</dt>
                  <dd className="font-mono font-bold text-[#0C0D10] m-0">{payment.paymentCode}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#666A73]">Cổng xử lý</dt>
                  <dd className="font-mono font-semibold text-[#0C0D10] m-0">{payment.provider}</dd>
                </div>
                <div className="flex justify-between gap-2 items-center">
                  <dt className="text-[#666A73]">Trạng thái giao dịch</dt>
                  <dd className="m-0">
                    <StatusBadge status={payment.status} size="xs" />
                  </dd>
                </div>
                <div className="flex justify-between gap-2 pt-2 mt-1 border-t border-[#0C0D10]/10">
                  <dt className="font-bold text-[#0C0D10]">Số tiền thanh toán</dt>
                  <dd className="font-mono text-base font-extrabold text-[#C8102E] m-0 tabular-nums">
                    {formatVND(payment.amount)}
                  </dd>
                </div>
              </dl>
              <p className="flex items-start gap-2 text-[11.5px] text-[#4A4D55] bg-[#F6F5F2] border border-[#0C0D10]/10 p-3 m-0 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Mọi giao dịch chuyển khoản được xác thực chữ ký HMAC-SHA256 và đối chiếu số tiền chính xác ở máy chủ trước khi xác nhận đơn hàng.
                </span>
              </p>
            </div>

            {events.length > 0 && (
              <div className="bg-white border border-[#0C0D10]/15 p-5 flex flex-col gap-3">
                <h3 className="font-display text-sm font-extrabold uppercase tracking-[0.06em] text-[#0C0D10] m-0 pb-2.5 border-b border-[#0C0D10]/10">
                  Nhật ký xác thực ({events.length})
                </h3>
                <ul className="flex flex-col gap-2.5 m-0 p-0 list-none max-h-[260px] overflow-y-auto">
                  {events.map((ev) => (
                    <li
                      key={ev.id}
                      className="text-xs border-l-2 border-[#0C0D10]/20 pl-3 py-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#0C0D10]">
                          {ev.eventType}
                        </span>
                        <span className="font-mono text-[10.5px] text-[#666A73] tabular-nums">
                          {ev.createdAt
                            ? new Date(ev.createdAt).toLocaleTimeString("vi-VN")
                            : ""}
                        </span>
                      </div>
                      {ev.message && (
                        <p className="text-[11.5px] text-[#4A4D55] m-0 mt-0.5 leading-snug">
                          {ev.message}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
