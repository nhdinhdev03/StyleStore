import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { ROUTES } from "constants/routeConstants";
import { Input, Button } from "components/ui";
import { AuthBrandLockup, SovereigntyMark } from "../AuthShared";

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
    if (authApi.isAuthenticated()) {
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
    <div
      data-theme="store"
      className="min-h-dvh flex flex-col items-center justify-center bg-[var(--bg-editorial)] px-4 py-10"
    >
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Top Brand + Back Navigation */}
        <div className="flex items-center justify-between">
          <AuthBrandLockup variant="light" />
          <Link
            to={ROUTES.AUTH.LOGIN}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3 py-2 rounded-full bg-surface border border-line transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Đăng nhập</span>
          </Link>
        </div>

        {/* Main Card */}
        <div className="bg-surface border border-line rounded-lg shadow-ss-md overflow-hidden">
          <div
            className="h-[3px] w-full bg-gradient-to-r from-brand via-brand to-accent"
            aria-hidden="true"
          />
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-3.5 mb-6">
              <div className="w-11 h-11 rounded-md bg-brand text-white flex items-center justify-center shrink-0 shadow-ss-xs">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-display font-extrabold tracking-[-0.02em] text-ink">
                  Xác thực tài khoản
                </h1>
                <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                  Nhập mã OTP 6 chữ số đã được gửi tới email đăng ký của bạn.
                </p>
              </div>
            </div>

            <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
              {userId && (
                <div className="px-3.5 py-2.5 rounded-md bg-[var(--bg-editorial)] border border-line-subtle text-xs text-ink-secondary">
                  Mã tài khoản:{" "}
                  <strong className="font-mono font-semibold text-ink">
                    {userId}
                  </strong>
                </div>
              )}

              <Input
                label="Mã xác thực OTP"
                required
                autoFocus
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="● ● ● ● ● ●"
                inputClassName="font-mono tracking-[0.28em] text-center text-base font-bold"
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
              >
                {loading ? "Đang xác thực..." : "Xác thực ngay"}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-line-subtle flex flex-col gap-3">
              <p className="text-xs font-medium text-ink-secondary">
                Chưa nhận được mã? Nhập email để gửi lại mã mới:
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email đăng ký"
                  aria-label="Email nhận lại OTP"
                  className="flex-1 min-w-0 min-h-[44px] px-3 text-xs sm:text-sm bg-[var(--bg-editorial)] border border-line rounded-sm focus:bg-surface focus:border-brand focus:outline-none transition-colors"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={countdown > 0}
                  loading={resending}
                  leftIcon={
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                    />
                  }
                  onClick={handleResend}
                >
                  {countdown > 0 ? `${countdown}s` : "Gửi lại"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Sovereignty Mark */}
        <div className="flex flex-col items-center gap-2 text-center">
          <SovereigntyMark variant="light" />
          <p className="text-[11px] text-ink-muted">
            © {new Date().getFullYear()} StyleStore Vietnam
          </p>
        </div>
      </div>
    </div>
  );
};

export default OtpForm;
