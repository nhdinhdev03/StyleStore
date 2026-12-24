import React, { useState } from "react";
import { ArrowLeft, KeyRound, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import useCountdown from "hooks/useCountdown";
import { Input, Button } from "components/ui";
import {
  AuthStepIndicator,
  OtpSpamHint,
  AccountRestrictedAlert,
  isAccountRestrictedError,
} from "../AuthShared";

const ForgotPasswordForm = ({
  forgotPasswordEmail,
  setForgotPasswordEmail,
  onCancel,
}) => {
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, startCountdown] = useCountdown(0);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [restrictedNotice, setRestrictedNotice] = useState(null);

  const handleSendOtp = async (e) => {
    e?.preventDefault?.();
    setError("");
    const email = (forgotPasswordEmail || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }

    setLoading(true);
    setRestrictedNotice(null);
    try {
      await authApi.sendOtpEmail({ email });
      message.success("Mã OTP đặt lại mật khẩu đã được gửi đến email của bạn.");
      setOtpSent(true);
      startCountdown(60);
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Không thể gửi OTP. Vui lòng thử lại.";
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

  const handleResendOtp = async () => {
    if (countdown > 0 || resending) return;
    const email = (forgotPasswordEmail || "").trim();
    if (!email) return;

    setResending(true);
    setRestrictedNotice(null);
    try {
      await authApi.sendOtpEmail({ email });
      startCountdown(60);
      message.success("Đã gửi lại mã OTP đặt lại mật khẩu tới email của bạn.");
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Không thể gửi lại mã OTP. Vui lòng thử lại.";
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

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");

    if (!otp.trim()) {
      setError("Vui lòng nhập mã OTP từ email.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    setRestrictedNotice(null);
    try {
      await authApi.resetPassword({
        email: forgotPasswordEmail.trim(),
        code: otp.trim(),
        newPassword,
      });
      message.success("Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.");
      onCancel?.();
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Đặt lại mật khẩu thất bại.";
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

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onCancel}
        className="group inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink bg-transparent border-0 w-fit min-h-[34px] -ml-1.5 px-2 rounded-lg hover:bg-[#F5F7FB] transition-colors cursor-pointer"
      >
        <ArrowLeft
          className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
        Quay lại đăng nhập
      </button>

      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF2F2] border border-[#FECDD3] text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#C81E2B] font-bold mb-2.5">
          <KeyRound className="w-3 h-3" aria-hidden="true" />
          <span>Khôi phục tài khoản</span>
        </div>
        <h2 className="text-2xl sm:text-[26px] font-display font-extrabold tracking-[-0.03em] text-ink m-0">
          Quên mật khẩu
        </h2>
        <p className="text-[13.5px] text-ink-muted mt-1.5 leading-relaxed m-0">
          {otpSent
            ? `Nhập mã OTP 6 chữ số đã gửi tới ${forgotPasswordEmail} và thiết lập mật khẩu mới.`
            : "Nhập email đã đăng ký tài khoản để nhận mã OTP xác thực đặt lại mật khẩu."}
        </p>
      </div>

      <AuthStepIndicator
        currentStep={otpSent ? 2 : 1}
        steps={["Xác nhận Email", "Đặt mật khẩu mới"]}
      />

      {restrictedNotice && (
        <AccountRestrictedAlert
          message={restrictedNotice}
          onDismiss={() => setRestrictedNotice(null)}
        />
      )}

      {!otpSent ? (
        <form
          key="forgot-step-1"
          onSubmit={handleSendOtp}
          noValidate
          className="ss-page-enter flex flex-col gap-4"
        >
          <Input
            label="Email tài khoản"
            type="email"
            required
            autoComplete="email"
            placeholder="ban@email.com"
            value={forgotPasswordEmail}
            error={error}
            onChange={(e) => {
              setForgotPasswordEmail(e.target.value);
              if (error) setError("");
            }}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            leftIcon={<Mail className="w-4 h-4" />}
            className="rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
          >
            {loading ? "Đang gửi mã OTP..." : "Gửi mã xác thực OTP"}
          </Button>
        </form>
      ) : (
        <form
          key="forgot-step-2"
          onSubmit={handleResetPassword}
          noValidate
          className="ss-page-enter flex flex-col gap-4"
        >
          <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] border border-[#0B1324]/[0.07] flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-secondary truncate">
              Email:{" "}
              <strong className="text-ink font-semibold">
                {forgotPasswordEmail}
              </strong>
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setOtpSent(false);
                setOtp("");
                setError("");
              }}
              className="font-semibold text-[#C81E2B] hover:underline bg-transparent border-0 shrink-0 min-h-[30px] px-1.5 cursor-pointer"
            >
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
            onChange={(e) => {
              setOtp(e.target.value.replace(/\s+/g, ""));
              if (error) setError("");
            }}
          />

          <Input
            label="Mật khẩu mới"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Tối thiểu 6 ký tự"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (error) setError("");
            }}
          />

          <Input
            label="Xác nhận mật khẩu mới"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            error={error}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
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
            {loading ? "Đang cập nhật..." : "Xác nhận đặt lại mật khẩu"}
          </Button>

          <OtpSpamHint delayMs={10000} />

          <div className="flex items-center justify-between text-xs text-ink-muted pt-1">
            <span>Chưa nhận được mã OTP?</span>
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
    </div>
  );
};

export default ForgotPasswordForm;
