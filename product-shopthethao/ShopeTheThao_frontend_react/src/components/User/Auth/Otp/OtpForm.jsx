import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { ROUTES } from "constants/routeConstants";
import { Input, Button } from "components/ui";

const OtpForm = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    if (token && user) {
      navigate(ROUTES.HOME, { replace: true });
      return;
    }

    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem("pendingVerification") || "null");
    } catch {
      saved = null;
    }

    setUserId(location.state?.id || saved?.id || "");
    setEmail(location.state?.email || saved?.email || "");
  }, [navigate, location.state]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    if (!userId) {
      setError("Không tìm thấy mã tài khoản cần xác thực.");
      return;
    }
    if (!otp.trim() || otp.trim().length < 4) {
      setError("Vui lòng nhập đầy đủ mã OTP.");
      return;
    }

    setLoading(true);
    try {
      const result = await authApi.getVerifyAccount({
        id: userId,
        email: email.trim(),
        otp: otp.trim(),
      });
      localStorage.removeItem("pendingVerification");
      if (result?.token) {
        const displayName = result?.fullname || email.trim() || userId;
        const target =
          location.state?.from ||
          sessionStorage.getItem("postLoginRedirect") ||
          ROUTES.HOME;
        sessionStorage.removeItem("postLoginRedirect");
        message.success(
          "Đăng ký & Xác thực thành công!",
          `Chào mừng ${displayName} đến với StyleStore. Bạn đã được đăng nhập tự động.`,
          5500
        );
        navigate(target, { replace: true });
      } else {
        message.success(
          "Xác thực tài khoản thành công!",
          "Bạn có thể đăng nhập ngay bây giờ.",
          5000
        );
        navigate(ROUTES.AUTH.LOGIN);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Mã OTP không đúng hoặc đã hết hạn."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      message.warning("Vui lòng nhập email để nhận mã OTP mới.");
      return;
    }
    setResending(true);
    try {
      await authApi.regenerateOtp(email.trim());
      message.success("Đã gửi mã OTP mới đến email của bạn.");
      setCountdown(60);
      localStorage.setItem(
        "pendingVerification",
        JSON.stringify({ id: userId, email: email.trim(), timestamp: Date.now() })
      );
    } catch (err) {
      message.error(err.response?.data?.message || "Không thể gửi lại mã OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md bg-surface border border-line rounded-lg p-6 sm:p-8 shadow-ss-xs">
        <Link
          to={ROUTES.AUTH.LOGIN}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Quay lại đăng nhập
        </Link>

        <div className="flex items-start gap-3 mb-6">
          <div className="w-10 h-10 rounded-sm bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-ink">
              Xác thực tài khoản
            </h1>
            <p className="text-xs text-ink-muted mt-1">
              Nhập mã OTP đã được gửi tới email đăng ký của bạn.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
          {userId && (
            <div className="px-3.5 py-2.5 rounded-sm bg-canvas border border-line-subtle text-xs text-ink-secondary">
              Tài khoản: <strong className="font-mono text-ink">{userId}</strong>
            </div>
          )}

          <Input
            label="Mã xác thực OTP"
            required
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Nhập mã 6 ký tự"
            inputClassName="font-mono tracking-[0.22em] font-semibold"
            value={otp}
            error={error}
            onChange={(e) => {
              setOtp(e.target.value);
              if (error) setError("");
            }}
          />

          <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            Xác thực ngay
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-line-subtle flex flex-col gap-3">
          <p className="text-xs font-medium text-ink-secondary">
            Chưa nhận được mã? Gửi lại mã xác thực:
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email đăng ký"
              aria-label="Email nhận lại OTP"
              className="flex-1 min-w-0 min-h-[40px] px-3 text-xs bg-canvas border border-line rounded-sm focus:bg-surface focus:border-brand focus:outline-none"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={countdown > 0}
              loading={resending}
              onClick={handleResend}
            >
              {countdown > 0 ? `${countdown}s` : "Gửi lại"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OtpForm;
