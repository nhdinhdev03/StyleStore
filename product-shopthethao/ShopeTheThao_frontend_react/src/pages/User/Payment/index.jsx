import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  FlaskConical,
  QrCode,
  RefreshCw,
  ShieldCheck,
  XCircle,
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

const METHOD_LABEL_MAP = {
  BANK_TRANSFER: "Ngân hàng / VietQR",
  SEPAY_PG: "Cổng SePay (VietQR / Thẻ)",
  CARD: "Thẻ quốc tế",
  PAYOS: "payOS / VietQR",
  VNPAY: "VNPay",
  ZALOPAY: "ZaloPay",
  COD: "Thanh toán khi nhận hàng",
};

const isSafeHttpUrl = (val) => {
  if (!val || typeof val !== "string") return false;
  try {
    const u = new URL(val);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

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
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Không thể sao chép tự động.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Sao chép ${label}`}
      className="inline-flex items-center gap-1 px-2.5 h-8 bg-white border border-[#0C0D10]/20 hover:border-[#0C0D10] hover:bg-[#0C0D10] hover:text-white text-[#0C0D10] text-[11px] font-mono font-bold uppercase transition-colors cursor-pointer shrink-0"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
          <span>Xong</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Chép</span>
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

  // Never trust status/paid flags in URL query params; always verify from backend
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
  const [redirectingPg, setRedirectingPg] = useState(false);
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
          setSecondsLeft(Math.max(0, Math.floor((expireMs - serverMs) / 1000)));
        } else {
          setSecondsLeft(0);
        }
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            "Không thể tải thông tin thanh toán của đơn hàng này."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [invoiceId, isAuthenticated]
  );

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

  useEffect(() => {
    if (!payment || payment.status !== "PENDING" || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [payment, secondsLeft]);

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
      if (!document.hidden) loadPaymentState(true);
    }, 4000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [payment, loadPaymentState]);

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
      toast.success("Đã tạo phiên thanh toán mới", `Mã mới: ${fresh.paymentCode}`);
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
      toast.info("Đã hủy phiên thanh toán");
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

  const handleRedirectSePayPg = async () => {
    if (!payment?.paymentCode || redirectingPg) return;
    setRedirectingPg(true);
    try {
      const formPayload = await paymentApi.getCheckoutForm(payment.paymentCode);
      if (!isSafeHttpUrl(formPayload?.actionUrl) || !formPayload?.fields) {
        throw new Error("Thiếu thông tin chuyển hướng cổng SePay.");
      }
      const form = document.createElement("form");
      form.method = "POST";
      form.action = formPayload.actionUrl;
      form.style.display = "none";
      Object.entries(formPayload.fields).forEach(([name, value]) => {
        if (value === undefined || value === null || value === "") return;
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = String(value);
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      toast.error(
        "Không thể mở cổng SePay",
        err?.response?.data?.message || err?.message || "Vui lòng thử lại."
      );
      setRedirectingPg(false);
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
        toast.success("Đã xác nhận thanh toán thử thành công");
      } else if (outcome === "AMOUNT_MISMATCH") {
        toast.warning("Đã mô phỏng sai số tiền — chuyển chờ đối soát");
      } else {
        toast.warning(`Đã mô phỏng trạng thái: ${outcome}`);
      }
    } catch (err) {
      toast.error(
        "Không thể mô phỏng",
        err?.response?.data?.message || "Vui lòng thử lại."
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
          description="Đường dẫn thanh toán không hợp lệ."
          onRetry={() => navigate(ROUTES.USER.ORDERS)}
        />
      </div>
    );
  }

  if (loading) {
    return <LoadingState fullPage label="Đang kiểm tra trạng thái thanh toán..." />;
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
  const isSePayPg = payment.provider === "SEPAY_PG";
  const isLocalMock = payment.provider === "MOCK_SANDBOX";
  const safeQrUrl = isSafeHttpUrl(payment.qrUrl) ? payment.qrUrl : null;
  const methodDisplay =
    METHOD_LABEL_MAP[String(payment.method || "").toUpperCase()] || payment.provider;
  const hasUrlTamperAttempt =
    searchParams.has("status") || searchParams.has("paid") || searchParams.has("success");

  return (
    <div className="bg-[#F6F5F2] min-h-[72dvh] pb-14">
      {/* Compact Header */}
      <div className="bg-[#0C0D10] text-white border-b border-white/10">
        <div className="ss-container pt-7 sm:pt-8 pb-5 sm:pb-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Đơn hàng", to: ROUTES.USER.ORDERS },
              { label: `Thanh toán ${payment.orderCode || `#${invoiceId}`}` },
            ]}
            className="pt-0 pb-2.5 [&_a]:!text-white/60 [&_a:hover]:!text-white [&_span]:!text-white [&_svg]:!text-white/40"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="ss-athletic-heading text-2xl sm:text-3xl font-extrabold text-white leading-none m-0">
                Thanh toán {payment.orderCode || `#${invoiceId}`}
              </h1>
              {payment.sandbox && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none bg-[#E07A2F] text-white text-[10.5px] font-mono font-bold uppercase tracking-[0.08em]">
                  <FlaskConical className="w-3 h-3" aria-hidden="true" />
                  Sandbox
                </span>
              )}
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={refreshing}
              onClick={() => loadPaymentState(true)}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="!bg-white !text-[#0C0D10] hover:!bg-[#E5E5E5] shrink-0"
            >
              Cập nhật
            </Button>
          </div>
        </div>
      </div>

      <div className="ss-container pt-6 sm:pt-8">
        {hasUrlTamperAttempt && !isPaid && (
          <div
            role="status"
            className="mb-4 p-3 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Trạng thái thanh toán chỉ được xác thực từ máy chủ StyleStore.</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Primary Action Card */}
          <section className="lg:col-span-7 bg-white border border-[#0C0D10]/15 p-5 sm:p-6 flex flex-col gap-4">
            {isPaid || isRefunded ? (
              <div className="py-6 flex flex-col items-center text-center gap-3">
                <div className="w-14 h-14 bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] inline-flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
                </div>
                <StatusBadge status={payment.status} className="!rounded-none" />
                <h2 className="font-display text-2xl font-extrabold text-[#0C0D10] m-0">
                  {isRefunded ? "Đã hoàn tiền" : "Thanh toán thành công"}
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[40ch] m-0">
                  {isRefunded
                    ? "Khoản thanh toán của đơn hàng đã được đánh dấu hoàn tiền."
                    : `Đã nhận đủ ${formatVND(payment.amount)} cho đơn ${payment.orderCode}. Đơn hàng đang được chuẩn bị.`}
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 mt-3">
                  <Button variant="primary" onClick={() => navigate(ROUTES.USER.ORDERS)}>
                    Xem đơn hàng
                  </Button>
                  <Button variant="secondary" onClick={() => navigate("/products")}>
                    Tiếp tục mua
                  </Button>
                </div>
              </div>
            ) : isProcessing ? (
              <div className="py-6 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] inline-flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                </div>
                <StatusBadge status="PROCESSING" label="Chờ đối soát" />
                <h2 className="font-display text-xl font-extrabold text-[#0C0D10] m-0">
                  Giao dịch đang chờ đối soát
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[44ch] m-0">
                  {payment.failureReason ||
                    "Vui lòng không thanh toán lại lúc này. Liên hệ CSKH 1900 6868 để được kiểm tra nhanh."}
                </p>
                <span className="font-mono text-xs px-3 py-1.5 bg-[#F6F5F2] border border-[#0C0D10]/10">
                  Mã: <strong>{payment.paymentCode}</strong>
                </span>
              </div>
            ) : isExpired || isFailed ? (
              <div className="py-6 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] inline-flex items-center justify-center">
                  <XCircle className="w-6 h-6" aria-hidden="true" />
                </div>
                <StatusBadge status={payment.status} className="!rounded-none" />
                <h2 className="font-display text-xl font-extrabold text-[#0C0D10] m-0">
                  {isExpired ? "Phiên thanh toán đã hết hạn" : "Thanh toán chưa hoàn tất"}
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[42ch] m-0">
                  {payment.failureReason ||
                    "Bạn có thể tạo lại mã thanh toán mới mà không cần đặt lại đơn hàng."}
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 mt-3">
                  {payment.retryable && (
                    <Button
                      variant="primary"
                      loading={retrying}
                      onClick={handleRetryPayment}
                      leftIcon={<RefreshCw className="w-4 h-4" />}
                    >
                      Thanh toán lại
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => navigate(ROUTES.USER.ORDERS)}>
                    Về đơn hàng
                  </Button>
                </div>
              </div>
            ) : isPendingOnline && isSePayPg ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0C0D10]/10">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[#0C0D10]" aria-hidden="true" />
                    <h2 className="font-display font-extrabold text-lg text-[#0C0D10] m-0">
                      Thanh toán qua Cổng SePay
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-mono font-bold tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>

                <div className="p-5 sm:p-6 border bg-[#F6F5F2] border-[#0C0D10]/12 flex flex-col items-center text-center gap-4">
                  <div className="w-12 h-12 bg-[#0C0D10] text-white inline-flex items-center justify-center">
                    <QrCode className="w-6 h-6" aria-hidden="true" />
                  </div>

                  <div className="flex flex-col gap-1 max-w-[40ch]">
                    <p className="text-sm sm:text-base font-bold text-[#0C0D10] m-0">
                      VietQR · NAPAS QR · Visa / Mastercard / JCB
                    </p>
                    <p className="text-xs text-[#4A4D55] m-0">
                      Tự động cập nhật khi hệ thống nhận xác nhận thanh toán.
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    loading={redirectingPg}
                    onClick={handleRedirectSePayPg}
                    className="!bg-[#0C0D10] hover:!bg-[#C8102E] !px-7 uppercase tracking-[0.06em]"
                  >
                    {redirectingPg ? "Đang mở SePay..." : "Tiếp tục tới Cổng SePay"}
                  </Button>

                  <p className="text-[11px] text-[#666A73] m-0 inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-[#047857] animate-pulse motion-reduce:animate-none" />
                    Đang tự động kiểm tra mỗi 4 giây
                  </p>
                </div>

                <div className="pt-2 border-t border-[#0C0D10]/10 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={ROUTES.USER.ORDERS}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A4D55] hover:text-[#0C0D10] no-underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Để sau</span>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={cancelling}
                    onClick={handleCancelSession}
                  >
                    Hủy phiên này
                  </Button>
                </div>
              </>
            ) : isPendingOnline ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0C0D10]/10">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[#0C0D10]" aria-hidden="true" />
                    <h2 className="font-display font-extrabold text-lg text-[#0C0D10] m-0">
                      Quét mã VietQR
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-mono font-bold tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-5 flex flex-col items-center gap-2">
                    <div className="w-full max-w-[230px] aspect-square bg-[#F6F6F4] border border-[#0C0D10]/15 p-2.5 flex items-center justify-center">
                      {safeQrUrl ? (
                        <img
                          src={safeQrUrl}
                          alt={`Mã VietQR ${payment.paymentCode}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="text-center p-3 flex flex-col items-center gap-2 text-[#4A4D55]">
                          <QrCode className="w-12 h-12 text-[#0C0D10]/30" aria-hidden="true" />
                          <span className="text-[11px] font-mono uppercase font-bold">
                            QR Sandbox
                          </span>
                          <span className="text-[11.5px] leading-snug">
                            Mã QR thật hiện khi gắn tài khoản nhận tiền.
                          </span>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-[#666A73] m-0 inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-[#047857] animate-pulse motion-reduce:animate-none" />
                      Tự động kiểm tra mỗi 4 giây
                    </p>
                  </div>

                  <div className="md:col-span-7 flex flex-col gap-2">
                    <div className="p-2.5 bg-[#F6F5F2] border border-[#0C0D10]/10">
                      <p className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#666A73] m-0">
                        Ngân hàng thụ hưởng
                      </p>
                      <p className="text-sm font-bold text-[#0C0D10] mt-0.5 m-0 inline-flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#E07A2F]" aria-hidden="true" />
                        <span>{payment.bankCode || "Ngân hàng liên kết"}</span>
                      </p>
                    </div>

                    <div className="p-2.5 bg-[#F6F5F2] border border-[#0C0D10]/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#666A73] m-0">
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

                    <div className="p-2.5 bg-[#F6F5F2] border border-[#0C0D10]/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#666A73] m-0">
                          Số tiền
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

                    <div className="p-2.5 bg-[#FFFBEB] border border-[#FCD34D] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#92400E] m-0">
                          Nội dung bắt buộc
                        </p>
                        <p className="text-sm font-mono font-extrabold text-[#0C0D10] mt-0.5 m-0 tracking-[0.05em]">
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

                <div className="pt-2 border-t border-[#0C0D10]/10 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={ROUTES.USER.ORDERS}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A4D55] hover:text-[#0C0D10] no-underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Để sau</span>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={cancelling}
                    onClick={handleCancelSession}
                  >
                    Hủy phiên này
                  </Button>
                </div>
              </>
            ) : (
              <div className="py-6 text-center flex flex-col items-center gap-3">
                <StatusBadge status={payment.status} className="!rounded-none" />
                <h2 className="font-display text-xl font-extrabold text-[#0C0D10] m-0">
                  Thanh toán khi nhận hàng (COD)
                </h2>
                <p className="text-sm text-[#4A4D55] max-w-[40ch] m-0">
                  Thanh toán <strong>{formatVND(payment.amount)}</strong> tiền mặt khi nhận gói hàng.
                </p>
                <Button variant="primary" onClick={() => navigate(ROUTES.USER.ORDERS)}>
                  Xem đơn hàng
                </Button>
              </div>
            )}

            {/* Dev/QA Local Sandbox Controls (strictly hidden for real gateways) */}
            {isLocalMock && ["PENDING", "PROCESSING"].includes(payment.status) && (
              <div className="p-3.5 bg-[#FFF7ED] border border-dashed border-[#E07A2F] flex flex-col gap-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.06em] text-[#9A3412]">
                  <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Kiểm thử nội bộ (không phải tiền thật)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("PAID")}
                  >
                    Thanh toán thành công
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("AMOUNT_MISMATCH")}
                  >
                    Lệch tiền
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("FAILED")}
                  >
                    Thất bại
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={simulating}
                    onClick={() => handleSandboxSimulate("EXPIRED")}
                  >
                    Hết hạn
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Compact Summary Sidebar */}
          <aside className="lg:col-span-5 flex flex-col gap-3.5">
            <div className="bg-white border border-[#0C0D10]/15 p-5 flex flex-col gap-3">
              <h3 className="font-display text-base font-extrabold text-[#0C0D10] m-0 pb-2.5 border-b border-[#0C0D10]/10">
                Tóm tắt giao dịch
              </h3>
              <dl className="flex flex-col gap-2 text-xs m-0">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#666A73]">Đơn hàng</dt>
                  <dd className="font-mono font-bold text-[#0C0D10] m-0">
                    {payment.orderCode || `#${invoiceId}`}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#666A73]">Mã giao dịch</dt>
                  <dd className="font-mono font-bold text-[#0C0D10] m-0">
                    {payment.paymentCode}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#666A73]">Phương thức</dt>
                  <dd className="font-semibold text-[#0C0D10] m-0 text-right">
                    {methodDisplay}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 items-center">
                  <dt className="text-[#666A73]">Trạng thái</dt>
                  <dd className="m-0">
                    <StatusBadge status={payment.status} size="xs" className="!rounded-none" />
                  </dd>
                </div>
                <div className="flex justify-between gap-2 pt-2.5 mt-1 border-t border-[#0C0D10]/10">
                  <dt className="font-bold text-[#0C0D10]">Tổng cộng</dt>
                  <dd className="font-mono text-base font-extrabold text-[#C8102E] m-0 tabular-nums">
                    {formatVND(payment.amount)}
                  </dd>
                </div>
              </dl>
              <p className="flex items-center gap-2 text-[11.5px] text-[#4A4D55] bg-[#F6F5F2] border border-[#0C0D10]/10 px-3 py-2 m-0">
                <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                <span>Xác thực tự động từ máy chủ StyleStore</span>
              </p>
            </div>

            {events.length > 0 && (
              <details className="bg-white border border-[#0C0D10]/15 group">
                <summary className="px-5 py-3.5 text-xs font-bold uppercase tracking-[0.06em] text-[#0C0D10] cursor-pointer list-none flex items-center justify-between gap-2 select-none">
                  <span>Nhật ký xác thực ({events.length})</span>
                  <ChevronDown
                    className="w-4 h-4 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <ul className="flex flex-col gap-2.5 m-0 px-5 pb-4 pt-1 list-none max-h-[240px] overflow-y-auto border-t border-[#0C0D10]/10">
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
              </details>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
