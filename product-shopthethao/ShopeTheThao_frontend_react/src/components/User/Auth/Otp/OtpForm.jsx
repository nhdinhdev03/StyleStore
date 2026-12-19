import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import useCountdown from "hooks/useCountdown";
import { ROUTES } from "constants/routeConstants";
import { Input, Button } from "components/ui";
import {
  AUTH_PANEL_TRANSITION,
  AuthBrandLockup,
  SovereigntyMark,
} from "../AuthShared";

const OtpForm = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, startCountdown] = useCountdown(0);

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
      startCountdown(60);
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
      className="min-h-dvh flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      style={{
        backgroundColor: "#F2F4F8",
        backgroundImage:
          "radial-gradient(circle at 15% 15%, rgba(200,30,43,0.06), transparent 45%), radial-gradient(circle at 85% 85%, rgba(29,78,216,0.06), transparent 45%)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={AUTH_PANEL_TRANSITION}
        className="w-full max-w-[440px] flex flex-col gap-6 relative z-10"
      >
        {/* Top Brand + Back Navigation */}
        <div className="flex items-center justify-between">
          <AuthBrandLockup variant="light" />
          <Link
            to={ROUTES.AUTH.LOGIN}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3.5 py-2 rounded-full bg-white border border-[#0B1324]/[0.1] shadow-[0_1px_2px_rgba(11,19,36,0.04)] hover:border-[#0B1324]/30 transition-all"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Đăng nhập</span>
          </Link>
        </div>

        {/* Main Card */}
        <div className="bg-white border border-[#0B1324]/[0.08] rounded-2xl shadow-[0_2px_6px_rgba(11,19,36,0.04),0_24px_60px_-20px_rgba(11,19,36,0.14)] overflow-hidden">
          <div
            className="h-[3px] w-full bg-gradient-to-r from-[#0B1324] via-[#1B2A4A] to-[#C81E2B]"
            aria-hidden="true"
          />
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-3.5 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#0B1324] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_-6px_rgba(11,19,36,0.45)]">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl sm:text-[22px] font-display font-extrabold tracking-[-0.025em] text-ink m-0">
                  Xác thực tài khoản
                </h1>
                <p className="text-xs sm:text-[13.5px] text-ink-muted mt-1 leading-relaxed m-0">
                  Nhập mã OTP 6 chữ số đã được gửi tới email đăng ký của bạn.
                </p>
              </div>
            </div>

            <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
              {userId && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] border border-[#0B1324]/[0.07] text-xs text-ink-secondary">
                  Mã tài khoản:{" "}
                  <strong className="font-mono font-bold text-ink">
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
                className="rounded-[10px] ss-btn-sheen shadow-[0_6px_18px_-6px_rgba(11,19,36,0.45)]"
              >
                {loading ? "Đang xác thực..." : "Xác thực ngay"}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#0B1324]/[0.07] flex flex-col gap-3">
              <p className="text-xs font-medium text-ink-secondary m-0">
                Chưa nhận được mã? Nhập email để gửi lại mã mới:
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Nhập email đăng ký"
                  aria-label="Email nhận lại OTP"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 text-xs sm:text-sm bg-[#F5F7FB] border border-[#D5DDE8] rounded-[10px] focus:bg-white focus:border-[#0B1324] focus:shadow-[0_0_0_3px_rgba(11,19,36,0.08)] focus:outline-none transition-all"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={countdown > 0}
                  loading={resending}
                  className="rounded-[10px]"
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
          <p className="text-[11px] text-ink-muted m-0">
            © {new Date().getFullYear()} StyleStore Vietnam
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default OtpForm;
