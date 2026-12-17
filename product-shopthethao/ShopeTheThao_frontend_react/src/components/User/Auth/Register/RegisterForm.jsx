import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { ROUTES } from "constants/routeConstants";
import { Input, Button } from "components/ui";
import GoogleSignInButton from "../Google/GoogleSignInButton";

const RegisterForm = ({ onLoginClick, redirectTo, onAuthSuccessStart, onAuthSuccessFail }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Nhập Email -> 2: Nhập OTP & tự động đăng nhập
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const [email, setEmail] = useState("");
  const [accountId, setAccountId] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const validateEmail = (value) => {
    const v = String(value || "").trim();
    if (!v) return "Vui lòng nhập địa chỉ email.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Địa chỉ email không hợp lệ.";
    return "";
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const errMsg = validateEmail(email);
    if (errMsg) {
      setError(errMsg);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await authApi.signupByEmail(email.trim().toLowerCase());
      setAccountId(res?.id || "");
      setStep(2);
      setCountdown(60);
      message.success("Đã gửi mã OTP 6 số đến email của bạn.");
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Không thể gửi mã OTP. Vui lòng thử lại.";
      setError(serverMsg);
      message.error(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndComplete = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length < 4) {
      setError("Vui lòng nhập đầy đủ mã OTP 6 chữ số.");
      return;
    }

    setLoading(true);
    setError("");
    onAuthSuccessStart?.();
    try {
      const result = await authApi.getVerifyAccount({
        id: accountId,
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
      });
      const displayName = result?.fullname || email.trim().toLowerCase();
      const target =
        redirectTo || sessionStorage.getItem("postLoginRedirect") || ROUTES.HOME;
      sessionStorage.removeItem("postLoginRedirect");
      message.success(
        "Đăng ký thành công!",
        target === ROUTES.USER.CHECKOUT || target === "/checkout"
          ? `Chào mừng ${displayName}! Đang chuyển bạn quay lại trang thanh toán.`
          : `Chào mừng ${displayName} đến với StyleStore. Tài khoản của bạn đã được đăng nhập tự động.`,
        5500
      );
      navigate(target, { replace: true });
    } catch (err) {
      onAuthSuccessFail?.();
      const serverMsg =
        err.response?.data?.message || "Mã OTP không chính xác hoặc đã hết hạn.";
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    try {
      await authApi.regenerateOtp(email.trim().toLowerCase());
      setCountdown(60);
      message.success("Đã gửi lại mã OTP mới tới email của bạn.");
    } catch (err) {
      message.error(err.response?.data?.message || "Không thể gửi lại mã OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between mb-1">
        <div>
          <h2 className="text-xl font-display font-bold text-ink">
            {step === 1 ? "Đăng ký nhanh bằng Email" : "Nhập mã xác thực OTP"}
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            {step === 1
              ? "Chỉ cần email & mã OTP — không cần tạo mật khẩu ngay."
              : "Nhập mã 6 số vừa gửi tới email để hoàn tất & vào thẳng cửa hàng."}
          </p>
        </div>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-6 h-1.5 rounded-full bg-brand" />
          <span
            className={`w-6 h-1.5 rounded-full ${
              step === 2 ? "bg-brand" : "bg-line"
            }`}
          />
        </div>
      </div>

      {step === 1 ? (
        <form onSubmit={handleRequestOtp} noValidate className="flex flex-col gap-4">
          <Input
            label="Địa chỉ Email"
            type="email"
            required
            autoFocus
            autoComplete="email"
            placeholder="ban@email.com"
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
          />

          <div className="px-3.5 py-2.5 rounded-sm bg-canvas border border-line-subtle text-xs text-ink-secondary flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Các thông tin cá nhân (họ tên, số điện thoại, địa chỉ, mật khẩu) có thể tự bổ sung sau bất kỳ lúc nào trong mục <strong>Hồ sơ cá nhân</strong>.
            </span>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            loading={loading}
          >
            {loading ? "Đang gửi mã OTP..." : "Tiếp tục & Nhận mã OTP"}
          </Button>

          <div className="relative my-1">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-line-subtle" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-surface px-3 text-xs text-ink-muted">
                Hoặc tiếp tục với
              </span>
            </div>
          </div>

          <GoogleSignInButton
            mode="register"
            disabled={loading}
            onStart={() => onAuthSuccessStart?.()}
            onSuccess={(result) => {
              const displayName =
                result?.user?.fullname || result?.user?.email || "";
              const target =
                redirectTo ||
                sessionStorage.getItem("postLoginRedirect") ||
                ROUTES.HOME;
              sessionStorage.removeItem("postLoginRedirect");
              message.success(
                result?.isNewUser
                  ? "Đăng ký bằng Google thành công!"
                  : "Đăng nhập bằng Google thành công!",
                displayName
                  ? `Chào mừng ${displayName} đến với StyleStore.`
                  : "Chào mừng bạn đến với StyleStore.",
                5000
              );
              navigate(target, { replace: true });
            }}
            onError={(errMsg) => {
              onAuthSuccessFail?.();
              if (errMsg) message.error(errMsg);
            }}
          />
        </form>
      ) : (
        <form onSubmit={handleVerifyAndComplete} noValidate className="flex flex-col gap-4">
          <div className="px-3.5 py-2.5 rounded-sm bg-canvas border border-line-subtle flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-secondary truncate">
              Email: <strong className="text-ink">{email}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtp("");
                setError("");
              }}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline bg-transparent border-0 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Đổi email
            </button>
          </div>

          <Input
            label="Mã xác thực OTP"
            required
            autoFocus
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Nhập mã 6 chữ số"
            value={otp}
            error={error}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\s+/g, ""));
              if (error) setError("");
            }}
          />

          <Button
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            loading={loading}
            leftIcon={<ShieldCheck className="w-4 h-4" />}
          >
            {loading ? "Đang xác thực..." : "Hoàn tất & Vào trang chủ"}
          </Button>

          <div className="flex items-center justify-between text-xs text-ink-muted pt-1">
            <span>Chưa nhận được mã?</span>
            <button
              type="button"
              disabled={countdown > 0 || resending}
              onClick={handleResendOtp}
              className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent disabled:opacity-50 bg-transparent border-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} aria-hidden="true" />
              {countdown > 0 ? `Gửi lại sau ${countdown}s` : "Gửi lại mã OTP"}
            </button>
          </div>
        </form>
      )}

      <p className="text-center text-xs text-ink-secondary pt-2 border-t border-line-subtle">
        Đã có tài khoản?{" "}
        <button
          type="button"
          onClick={onLoginClick}
          className="font-semibold text-ink hover:text-accent underline bg-transparent border-0"
        >
          Đăng nhập ngay
        </button>
      </p>
    </div>
  );
};

export default RegisterForm;
