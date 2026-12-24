import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck, ArrowLeft, RefreshCw, Lock } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import useCountdown from "hooks/useCountdown";
import { ROUTES, sanitizeRedirectPath } from "constants/routeConstants";
import { Input, Button } from "components/ui";
import {
  AUTH_PANEL_TRANSITION,
  AuthBrandLockup,
  OtpSpamHint,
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
        const target = sanitizeRedirectPath(
          location.state?.from || sessionStorage.getItem("postLoginRedirect"),
          ROUTES.HOME
        );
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
      className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-white"
    >
      {/* Left Bespoke Editorial Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-7 text-ink-inverse flex-col justify-between relative overflow-hidden bg-[#060B15] p-9 xl:p-12">
        <motion.img
          src="/images/auth-editorial.jpg"
          alt="StyleStore Athletic Studio Verification"
          initial={{ scale: 1.05, opacity: 0.9 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform select-none pointer-events-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(6,11,21,0.88) 0%, rgba(6,11,21,0.52) 48%, rgba(6,11,21,0.18) 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(6,11,21,0.62) 0%, rgba(6,11,21,0.08) 38%, rgba(6,11,21,0.72) 72%, rgba(6,11,21,0.96) 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-0 left-0 bottom-0 w-[3px] bg-gradient-to-b from-[#E12D39] via-[#E12D39]/60 to-transparent z-10"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <AuthBrandLockup variant="dark" />
          <Link
            to={ROUTES.AUTH.LOGIN}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white px-4 py-2 rounded-full bg-[#070D19]/60 hover:bg-[#070D19]/85 border border-white/20 backdrop-blur-md transition-all duration-150"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Về đăng nhập</span>
          </Link>
        </div>

        <div className="relative z-10 flex flex-col gap-6 mt-auto pt-12">
          <div className="max-w-[520px] flex flex-col gap-3.5">
            <div className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full bg-[#070D19]/65 border border-white/15 backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E12D39]" aria-hidden="true" />
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.16em] text-white/90">
                OTP SECURITY · VERIFICATION
              </span>
            </div>
            <h1
              className="text-4xl xl:text-[48px] font-display font-extrabold text-white leading-[1.06] tracking-[-0.035em] m-0"
              style={{ textWrap: "balance" }}
            >
              Xác thực nhanh.
              <span className="block text-white/85 mt-1">An toàn tuyệt đối.</span>
            </h1>
            <p className="text-sm xl:text-[15px] text-white/75 leading-relaxed m-0 max-w-[42ch]">
              Chỉ một bước xác nhận mã OTP 6 chữ số qua email để kích hoạt tài khoản thành viên chính hãng StyleStore.
            </p>
          </div>

          <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <SovereigntyMark variant="dark" />
            <p className="text-xs text-white/60 m-0 font-mono">
              © {new Date().getFullYear()} StyleStore Vietnam
            </p>
          </div>
        </div>
      </aside>

      {/* Right Pure-White Studio Form */}
      <main className="lg:col-span-5 relative flex flex-col justify-between bg-white border-l border-[#0B1324]/[0.06]">
        <div
          className="h-[3px] w-full bg-gradient-to-r from-[#0B1324] via-[#1B2A4A] to-[#C81E2B] shrink-0"
          aria-hidden="true"
        />

        <div className="lg:hidden px-5 pt-5 flex items-center justify-between">
          <AuthBrandLockup variant="light" />
          <Link
            to={ROUTES.AUTH.LOGIN}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3.5 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] transition-colors"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Đăng nhập</span>
          </Link>
        </div>

        <div className="flex-1 flex flex-col justify-center px-5 py-8 sm:px-10 xl:px-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={AUTH_PANEL_TRANSITION}
            className="w-full max-w-[404px] mx-auto"
          >
            <div className="flex items-start gap-3.5 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#0B1324] text-white flex items-center justify-center shrink-0 shadow-[0_8px_20px_-6px_rgba(11,19,36,0.48)]">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-2xl font-display font-extrabold tracking-[-0.03em] text-ink m-0">
                  Xác thực tài khoản
                </h1>
                <p className="text-[13.5px] text-ink-muted mt-1 leading-relaxed m-0">
                  Nhập mã OTP 6 chữ số đã được gửi tới email đăng ký của bạn.
                </p>
              </div>
            </div>

            <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
              {userId && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-ink-secondary">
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
                className="rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
              >
                {loading ? "Đang xác thực..." : "Xác thực ngay"}
              </Button>
            </form>

            <OtpSpamHint className="mt-4" delayMs={10000} />

            <div className="mt-5 pt-5 border-t border-[#E2E8F0] flex flex-col gap-3">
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
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 text-base md:text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-[10px] focus:bg-white focus:border-[#0B1324] focus:shadow-[0_0_0_3px_rgba(11,19,36,0.08)] focus:outline-none transition-all"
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
          </motion.div>
        </div>

        <div className="px-6 pb-6 pt-2 flex flex-col items-center gap-2.5 text-center">
          <div className="lg:hidden">
            <SovereigntyMark variant="light" />
          </div>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted m-0">
            <Lock className="w-3 h-3 text-ink-muted shrink-0" aria-hidden="true" />
            <span>Bảo vệ phiên đăng nhập an toàn · StyleStore Vietnam</span>
          </p>
        </div>
      </main>
    </div>
  );
};

export default OtpForm;
