import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { Input, Button } from "components/ui";

const ForgotPasswordForm = ({
  forgotPasswordEmail,
  setForgotPasswordEmail,
  onCancel,
}) => {
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    const email = (forgotPasswordEmail || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }

    setLoading(true);
    try {
      await authApi.sendOtpEmail({ email });
      message.success("Mã OTP đặt lại mật khẩu đã được gửi đến email của bạn.");
      setOtpSent(true);
    } catch (err) {
      message.error(
        err.response?.data?.message || "Không thể gửi OTP. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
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
    try {
      await authApi.resetPassword({
        email: forgotPasswordEmail.trim(),
        code: otp.trim(),
        newPassword,
      });
      message.success("Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.");
      onCancel?.();
    } catch (err) {
      message.error(
        err.response?.data?.message || "Đặt lại mật khẩu thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink bg-transparent border-0 w-fit"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Quay lại đăng nhập
      </button>

      <div>
        <h2 className="text-xl font-display font-bold text-ink">
          Khôi phục mật khẩu
        </h2>
        <p className="text-xs text-ink-muted mt-1">
          {otpSent
            ? `Nhập mã OTP đã gửi tới ${forgotPasswordEmail} và đặt mật khẩu mới.`
            : "Nhập email đã đăng ký để nhận mã xác thực đặt lại mật khẩu."}
        </p>
      </div>

      {!otpSent ? (
        <form onSubmit={handleSendOtp} noValidate className="flex flex-col gap-4">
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
          <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            Gửi mã OTP
          </Button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} noValidate className="flex flex-col gap-4">
          <Input
            label="Mã OTP"
            required
            maxLength={6}
            placeholder="Nhập mã 6 ký tự"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          <Input
            label="Mật khẩu mới"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Tối thiểu 6 ký tự"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            label="Xác nhận mật khẩu mới"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            error={error}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={loading}
              onClick={() => setOtpSent(false)}
            >
              Đổi email
            </Button>
            <Button type="submit" variant="accent" loading={loading}>
              Đặt lại mật khẩu
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ForgotPasswordForm;
