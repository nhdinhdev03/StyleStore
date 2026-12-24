import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import useCountdown from "hooks/useCountdown";
import { ROUTES, sanitizeRedirectPath } from "constants/routeConstants";
import { Input, Button } from "components/ui";
import GoogleSignInButton from "../Google/GoogleSignInButton";
import {
  AuthStepIndicator,
  OtpSpamHint,
  AccountRestrictedAlert,
  isAccountRestrictedError,
} from "../AuthShared";

const RegisterForm = ({
  onLoginClick,
  redirectTo,
  onAuthSuccessStart,
  onAuthSuccessFail,
  initialEmail = "",
}) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Nhập Email -> 2: Nhập OTP & tự động đăng nhập
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, startCountdown] = useCountdown(0);

  const [email, setEmail] = useState(initialEmail);
  const [accountId, setAccountId] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [restrictedNotice, setRestrictedNotice] = useState(null);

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
    setRestrictedNotice(null);
    try {
      const res = await authApi.signupByEmail(email.trim().toLowerCase());
      setAccountId(res?.id || "");
      setStep(2);
      startCountdown(60);
      message.success("Đã gửi mã OTP 6 số đến email của bạn.");
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Không thể gửi mã OTP. Vui lòng thử lại.";
      if (isAccountRestrictedError(err)) {
        setRestrictedNotice(serverMsg);
        message.error("Tài khoản hiện đang bị hạn chế", serverMsg, 7000);
      } else {
        setError(serverMsg);
        message.error(serverMsg);
      }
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
    setRestrictedNotice(null);
    onAuthSuccessStart?.();
    try {
      const result = await authApi.getVerifyAccount({
        id: accountId,
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
      });
      const displayName = result?.fullname || email.trim().toLowerCase();
      const target = sanitizeRedirectPath(
        redirectTo || sessionStorage.getItem("postLoginRedirect"),
        ROUTES.HOME
      );
      sessionStorage.removeItem("postLoginRedirect");
      message.success(
        "Đăng ký thành công!",
        target === ROUTES.USER.CHECKOUT
          ? `Chào mừng ${displayName}! Đang chuyển bạn quay lại trang thanh toán.`
          : `Chào mừng ${displayName} đến với StyleStore. Tài khoản của bạn đã được đăng nhập tự động.`,
        5500
      );
      navigate(target, { replace: true });
    } catch (err) {
      onAuthSuccessFail?.();
      const serverMsg =
        err.response?.data?.message || "Mã OTP không chính xác hoặc đã hết hạn.";
      if (isAccountRestrictedError(err)) {
        setRestrictedNotice(serverMsg);
        message.error("Tài khoản hiện đang bị hạn chế", serverMsg, 7000);
      } else {
        setError(serverMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    setRestrictedNotice(null);
    try {
      await authApi.regenerateOtp(email.trim().toLowerCase());
      startCountdown(60);
      message.success("Đã gửi lại mã OTP mới tới email của bạn.");
    } catch (err) {
      const serverMsg = err.response?.data?.message || "Không thể gửi lại mã OTP.";
      if (isAccountRestrictedError(err)) {
        setRestrictedNotice(serverMsg);
        message.error("Tài khoản hiện đang bị hạn chế", serverMsg, 7000);
      } else {
        message.error(serverMsg);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl sm:text-[26px] font-display font-extrabold tracking-[-0.03em] text-ink m-0">
          {step === 1 ? "Tạo tài khoản nhanh" : "Nhập mã xác thực OTP"}
        </h2>
        <p className="text-[13.5px] text-ink-muted mt-1.5 leading-relaxed m-0">
          {step === 1
            ? "Chỉ cần Email & mã OTP 6 số — hoàn tất trong 30 giây, không cần mật khẩu ngay."
            : "Nhập mã xác thực vừa gửi tới hộp thư của bạn để kích hoạt và vào cửa hàng."}
        </p>
      </div>

      <AuthStepIndicator
        currentStep={step}
        steps={["Nhập Email", "Xác thực OTP"]}
      />

      {restrictedNotice && (
        <AccountRestrictedAlert
          message={restrictedNotice}
          onDismiss={() => setRestrictedNotice(null)}
        />
      )}

      {step === 1 ? (
        <form
          key="register-step-1"
          onSubmit={handleRequestOtp}
          noValidate
          className="ss-page-enter flex flex-col gap-4"
        >
          <Input
            label="Địa chỉ Email"
            type="email"
            required
            autoComplete="email"
            placeholder="ban@email.com"
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
          />

          <p className="flex items-start gap-2 text-xs text-ink-muted leading-relaxed m-0">
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#C81E2B] shrink-0 mt-1.5"
              aria-hidden="true"
            />
            <span>
              Họ tên, số điện thoại, sổ địa chỉ 34 Tỉnh/Thành và mật khẩu có thể cập nhật linh hoạt trong{" "}
              <strong className="text-ink font-semibold">Hồ sơ cá nhân</strong>.
            </span>
          </p>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            leftIcon={<Mail className="w-4 h-4" />}
            className="rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
          >
            {loading ? "Đang gửi mã OTP..." : "Tiếp tục & Nhận mã OTP"}
          </Button>

          <div className="relative my-1">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-[#0B1324]/[0.08]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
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
              const target = sanitizeRedirectPath(
                redirectTo || sessionStorage.getItem("postLoginRedirect"),
                ROUTES.HOME
              );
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
        <form
          key="register-step-2"
          onSubmit={handleVerifyAndComplete}
          noValidate
          className="ss-page-enter flex flex-col gap-4"
        >
          <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] border border-[#0B1324]/[0.07] flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-secondary truncate">
              Email: <strong className="text-ink font-semibold">{email}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtp("");
                setError("");
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#C81E2B] hover:underline bg-transparent border-0 shrink-0 min-h-[30px] px-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Đổi email
            </button>
          </div>

          <Input
            label="Mã xác thực OTP (6 chữ số)"
            required
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="● ● ● ● ● ●"
            inputClassName="font-mono tracking-[0.34em] text-center text-lg font-extrabold rounded-xl"
            value={otp}
            error={error}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\s+/g, ""));
              if (error) setError("");
            }}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            leftIcon={<ShieldCheck className="w-4 h-4" />}
            className="rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
          >
            {loading ? "Đang xác thực..." : "Hoàn tất & Vào trang chủ"}
          </Button>

          <OtpSpamHint delayMs={10000} />

          <div className="flex items-center justify-between text-xs text-ink-muted pt-1">
            <span>Chưa nhận được mã?</span>
            <button
              type="button"
              disabled={countdown > 0 || resending}
              onClick={handleResendOtp}
              className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-[#C81E2B] disabled:opacity-50 bg-transparent border-0 min-h-[34px] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {countdown > 0 ? `Gửi lại sau ${countdown}s` : "Gửi lại mã OTP"}
            </button>
          </div>
        </form>
      )}

      <p className="text-center text-xs text-ink-secondary pt-3.5 mt-1 border-t border-[#0B1324]/[0.07] m-0">
        Đã có tài khoản StyleStore?{" "}
        <button
          type="button"
          onClick={onLoginClick}
          className="font-bold text-[#0B1324] hover:text-[#C81E2B] underline underline-offset-4 bg-transparent border-0 cursor-pointer transition-colors"
        >
          Đăng nhập ngay
        </button>
      </p>
    </div>
  );
};

export default RegisterForm;
