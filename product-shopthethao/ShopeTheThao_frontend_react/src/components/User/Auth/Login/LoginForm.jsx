import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ShieldCheck,
  Truck,
  MapPin,
  KeyRound,
  Mail,
  RefreshCw,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { useAuth } from "hooks/useAuth";
import useCountdown from "hooks/useCountdown";
import { getRedirectPath, getLoginMessage } from "utils/roleManager";
import { ROUTES } from "constants/routeConstants";
import { Input, Checkbox, Button } from "components/ui";
import RegisterForm from "../Register/RegisterForm";
import ForgotPasswordForm from "../ForgotPassword/ForgotPasswordForm";
import GoogleSignInButton from "../Google/GoogleSignInButton";
import {
  AUTH_PANEL_TRANSITION,
  AuthBrandLockup,
  SovereigntyMark,
} from "../AuthShared";

const MODE_EDITORIAL_COPY = {
  login: {
    eyebrow: "MEMBER ACCESS · ATHLETIC STUDIO",
    title: "Phong độ bắt đầu từ sự chuẩn bị.",
    description:
      "Đăng nhập để theo dõi đơn hàng theo thời gian thực, quản lý sổ địa chỉ 34 Tỉnh/Thành mới và nhận ưu đãi độc quyền dành cho thành viên StyleStore.",
  },
  register: {
    eyebrow: "QUICK MEMBERSHIP · 30 SECONDS",
    title: "Gia nhập cộng đồng thể thao StyleStore.",
    description:
      "Đăng ký tức thì chỉ với Email & mã OTP — không rườm rà thủ tục, lưu trữ kích cỡ yêu thích và nhận ưu đãi cho đơn đầu tiên.",
  },
  forgot: {
    eyebrow: "ACCOUNT RECOVERY · OTP SECURE",
    title: "Khôi phục quyền truy cập an toàn.",
    description:
      "Xác thực nhanh bằng mã OTP 6 chữ số gửi trực tiếp tới hộp thư của bạn để thiết lập mật khẩu mới an toàn trong tích tắc.",
  },
};

const TRUST_METRICS = [
  { value: "34+", label: "Tỉnh/Thành mới" },
  { value: "30 ngày", label: "Đổi size tận nhà" },
  { value: "100%", label: "Hàng chính hãng" },
];

const LoginForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading, isAuthenticated } = useAuth();

  const [mode, setMode] = useState(
    location.state?.activeTab === "register" ? "register" : "login"
  );
  const [loginMethod, setLoginMethod] = useState("password"); // "password" | "otp"
  const [formData, setFormData] = useState({
    id: "",
    password: "",
    remember: true,
  });
  const [errors, setErrors] = useState({ id: "", password: "" });
  const [forgotEmail, setForgotEmail] = useState("");

  // Email OTP quick login state
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpCountdown, startOtpCountdown] = useCountdown(0);
  const manualRedirectRef = useRef(false);

  const savedRedirect =
    location.state?.from || sessionStorage.getItem("postLoginRedirect") || null;
  const isReturningToCheckout =
    savedRedirect === ROUTES.USER.CHECKOUT || savedRedirect === "/checkout";

  const resolvePostAuthTarget = (roles) => {
    const defaultRedirect = getRedirectPath(roles);
    const from =
      location.state?.from || sessionStorage.getItem("postLoginRedirect") || null;
    sessionStorage.removeItem("postLoginRedirect");
    if (
      from &&
      (from === ROUTES.USER.CHECKOUT ||
        from === "/checkout" ||
        !defaultRedirect.startsWith("/nhdinh"))
    ) {
      return from;
    }
    return defaultRedirect;
  };

  useEffect(() => {
    if (isAuthenticated && !manualRedirectRef.current) {
      const target = savedRedirect || ROUTES.HOME;
      sessionStorage.removeItem("postLoginRedirect");
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, navigate, savedRedirect]);

  useEffect(() => {
    if (location.state?.activeTab === "register") {
      setMode("register");
    }
  }, [location.state?.activeTab]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthErr = params.get("error");
    if (!oauthErr) return;
    const errorMap = {
      unverified_email: "Email Google chưa được xác minh.",
      google_auth_failed: "Đăng nhập bằng Google thất bại. Vui lòng thử lại.",
      authentication_error: "Xác thực Google không thành công. Vui lòng thử lại.",
    };
    message.error(
      errorMap[oauthErr] || "Đăng nhập Google thất bại. Vui lòng thử lại."
    );
    window.history.replaceState(null, "", location.pathname);
  }, [location.search, location.pathname]);

  const validate = () => {
    const next = { id: "", password: "" };
    if (!formData.id.trim()) {
      next.id = "Vui lòng nhập tên tài khoản, email hoặc số điện thoại.";
    }
    if (!formData.password) {
      next.password = "Vui lòng nhập mật khẩu.";
    } else if (formData.password.length < 4) {
      next.password = "Mật khẩu phải có ít nhất 4 ký tự.";
    }
    setErrors(next);
    return !next.id && !next.password;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    manualRedirectRef.current = true;
    try {
      const response = await login({
        id: formData.id.trim(),
        password: formData.password,
      });

      const target = resolvePostAuthTarget(response.roles);
      const displayName =
        response?.fullname || response?.email || response?.id || "";

      message.success(
        "Đăng nhập thành công!",
        displayName
          ? `${getLoginMessage(response.roles)} Xin chào ${displayName}.`
          : getLoginMessage(response.roles),
        5000
      );
      navigate(target, { replace: true });
    } catch (err) {
      manualRedirectRef.current = false;
      const errorMessage =
        err.response?.data?.message ||
        "Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản và mật khẩu.";

      if (errorMessage.startsWith("Tài khoản chưa được xác thực:")) {
        message.info(errorMessage.split(":")[1] || errorMessage);
        navigate(ROUTES.AUTH.OTP, { state: { id: formData.id.trim() } });
        return;
      }

      message.error(errorMessage);
    }
  };

  const handleRequestLoginOtp = async (e) => {
    e?.preventDefault?.();
    const trimmed = otpEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setOtpError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    setOtpLoading(true);
    setOtpError("");
    try {
      await authApi.requestLoginOtp(trimmed);
      setOtpSent(true);
      startOtpCountdown(60);
      message.success("Mã OTP đăng nhập đã được gửi tới email của bạn.");
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Không thể gửi mã OTP đăng nhập.";
      setOtpError(serverMsg);
      message.error(serverMsg);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otpCode.trim();
    if (!cleanOtp || cleanOtp.length < 4) {
      setOtpError("Vui lòng nhập đầy đủ mã OTP 6 chữ số.");
      return;
    }
    setOtpLoading(true);
    setOtpError("");
    manualRedirectRef.current = true;
    try {
      const response = await authApi.verifyLoginOtp({
        email: otpEmail.trim().toLowerCase(),
        otp: cleanOtp,
      });
      const target = resolvePostAuthTarget(response.roles);
      const displayName =
        response?.fullname || response?.email || otpEmail.trim();
      message.success(
        "Đăng nhập thành công!",
        `Chào mừng ${displayName} quay trở lại StyleStore.`,
        5000
      );
      navigate(target, { replace: true });
    } catch (err) {
      manualRedirectRef.current = false;
      const serverMsg =
        err.response?.data?.message || "Mã OTP không đúng hoặc đã hết hạn.";
      setOtpError(serverMsg);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleGoogleSuccess = (response) => {
    const target = resolvePostAuthTarget(response.roles);
    const displayName =
      response?.user?.fullname ||
      response?.user?.email ||
      response?.user?.id ||
      "";
    const isNew = Boolean(response?.isNewUser);
    message.success(
      isNew
        ? "Đăng ký bằng Google thành công!"
        : "Đăng nhập bằng Google thành công!",
      displayName
        ? isNew
          ? `Chào mừng ${displayName} đến với StyleStore.`
          : `${getLoginMessage(response.roles)} Xin chào ${displayName}.`
        : getLoginMessage(response.roles),
      5000
    );
    navigate(target, { replace: true });
  };

  const handleGoogleError = (errMsg) => {
    manualRedirectRef.current = false;
    if (errMsg) {
      message.error(errMsg);
    }
  };

  const editorial = MODE_EDITORIAL_COPY[mode] || MODE_EDITORIAL_COPY.login;

  return (
    <div
      data-theme="store"
      className="min-h-dvh grid grid-cols-1 lg:grid-cols-12"
      style={{
        backgroundColor: "#F2F4F8",
        backgroundImage:
          "radial-gradient(circle at 82% 14%, rgba(200,30,43,0.045), transparent 40%), radial-gradient(circle at 64% 92%, rgba(29,78,216,0.05), transparent 42%)",
      }}
    >
      {/* Left Flagship Athletic Editorial Showcase (Desktop) */}
      <aside
        className="hidden lg:flex lg:col-span-5 xl:col-span-6 text-ink-inverse p-10 xl:p-14 flex-col justify-between relative overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 88% 8%, rgba(200, 30, 43, 0.20) 0%, transparent 62%), radial-gradient(ellipse 70% 60% at 10% 96%, rgba(37, 99, 235, 0.16) 0%, transparent 60%), linear-gradient(160deg, #060B15 0%, #0B1324 52%, #0F1A30 100%)",
        }}
      >
        {/* Soft Ambient Silk Aura Orbs (GPU transform/opacity only — zero grid lines) */}
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-40 -right-28 w-[520px] h-[520px] rounded-full pointer-events-none will-change-transform"
          style={{
            background:
              "radial-gradient(circle, rgba(225, 45, 57, 0.24) 0%, rgba(11, 19, 36, 0) 68%)",
          }}
          aria-hidden="true"
        />
        <motion.div
          animate={{ scale: [1, 1.07, 1], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 1.8 }}
          className="absolute -bottom-44 -left-28 w-[480px] h-[480px] rounded-full pointer-events-none will-change-transform"
          style={{
            background:
              "radial-gradient(circle, rgba(59, 130, 246, 0.18) 0%, rgba(11, 19, 36, 0) 68%)",
          }}
          aria-hidden="true"
        />
        {/* Subtle Diagonal Athletic Speed Sheen (clean, minimal, non-grid) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(125deg, transparent 36%, rgba(255,255,255,0.025) 50%, transparent 64%)",
          }}
          aria-hidden="true"
        />

        {/* Crisp Left Edge Accent Hairline */}
        <div
          className="absolute top-0 left-0 bottom-0 w-[3px] bg-gradient-to-b from-[#E12D39] via-[#E12D39]/55 to-transparent"
          aria-hidden="true"
        />

        {/* Top Bar: Brand Lockup + Return to Store */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <AuthBrandLockup variant="dark" />
          <Link
            to={ROUTES.HOME}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white px-4 py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.14] backdrop-blur-sm transition-all duration-150"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Về cửa hàng</span>
          </Link>
        </div>

        {/* Center Editorial Copy & Member Benefits (Smooth crossfade on mode change) */}
        <div className="relative z-10 flex flex-col gap-7 my-auto py-8 max-w-[520px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={AUTH_PANEL_TRANSITION}
              className="flex flex-col gap-4"
            >
              <div className="inline-flex items-center gap-2.5 w-fit">
                <span className="w-7 h-[2px] rounded-full bg-[#FB7185]" aria-hidden="true" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#FDA4AF]">
                  {editorial.eyebrow}
                </span>
              </div>

              <h1
                className="text-3xl xl:text-[42px] font-display font-extrabold text-white leading-[1.12] tracking-[-0.03em] m-0"
                style={{ textWrap: "balance" }}
              >
                {editorial.title}
              </h1>

              <p className="text-sm xl:text-[15px] text-white/75 leading-relaxed m-0 max-w-[46ch]">
                {editorial.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Clean Borderless Editorial Metrics Strip (separated by fine hairlines) */}
          <div className="grid grid-cols-3 py-4 border-y border-white/[0.1] divide-x divide-white/[0.1]">
            {TRUST_METRICS.map((m, idx) => (
              <div
                key={m.label}
                className={idx === 0 ? "pr-4" : idx === 1 ? "px-4" : "pl-4"}
              >
                <p className="text-xl xl:text-2xl font-display font-extrabold text-white m-0 leading-none tracking-[-0.02em] tabular-nums">
                  {m.value}
                </p>
                <p className="text-[11.5px] text-white/60 mt-1.5 m-0 truncate">
                  {m.label}
                </p>
              </div>
            ))}
          </div>

          {/* Open Editorial Member Benefits List (no boxy double border) */}
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-xl bg-[#E12D39]/15 border border-[#E12D39]/25 text-[#FDA4AF] flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-white m-0">
                  Xác thực đa lớp chuẩn bảo mật
                </p>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed m-0">
                  Hỗ trợ Mật khẩu, OTP Email tức thì & Google OAuth 2.0 với phiên JWT bảo vệ tự động.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/25 text-[#93C5FD] flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-white m-0">
                  Sổ địa chỉ 34 Tỉnh/Thành chuẩn mới
                </p>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed m-0">
                  Lưu địa chỉ nhận hàng mặc định, tự động điền thông tin ngay khi tiến hành thanh toán.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/25 text-[#6EE7B7] flex items-center justify-center shrink-0 mt-0.5">
                <Truck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-white m-0">
                  Freeship từ 500.000₫ & Đổi size 30 ngày
                </p>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed m-0">
                  Theo dõi hành trình giao nhận trực tuyến và hưởng voucher dành riêng cho thành viên.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Sovereignty Banner + Copyright */}
        <div className="relative z-10 pt-5 border-t border-white/[0.1] flex flex-wrap items-center justify-between gap-3">
          <SovereigntyMark variant="dark" />
          <p className="text-xs text-white/55 m-0">
            © {new Date().getFullYear()} StyleStore Vietnam
          </p>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center px-4 py-8 sm:px-8 md:px-12 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[456px] mx-auto flex flex-col gap-5"
        >
          {/* Mobile & Tablet Header */}
          <div className="lg:hidden flex items-center justify-between gap-3">
            <AuthBrandLockup variant="light" />
            <Link
              to={ROUTES.HOME}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3.5 py-2 rounded-full bg-white border border-[#0B1324]/[0.1] shadow-[0_1px_2px_rgba(11,19,36,0.04)] transition-colors"
            >
              <ArrowLeft
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>Cửa hàng</span>
            </Link>
          </div>

          {/* Elevated Flagship Auth Card */}
          <div className="bg-white border border-[#0B1324]/[0.08] rounded-2xl shadow-[0_2px_6px_rgba(11,19,36,0.04),0_24px_60px_-20px_rgba(11,19,36,0.14)] overflow-hidden">
            {/* Signature Obsidian-to-Crimson Accent Hairline */}
            <div
              className="h-[3px] w-full bg-gradient-to-r from-[#0B1324] via-[#1B2A4A] to-[#C81E2B]"
              aria-hidden="true"
            />

            <div className="p-6 sm:p-8">
              {isReturningToCheckout && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 px-3.5 py-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-ink-secondary flex items-start gap-2.5 leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#047857] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Đăng nhập hoặc đăng ký để tiếp tục{" "}
                    <strong className="text-ink font-semibold">thanh toán</strong>{" "}
                    — hệ thống sẽ tự động đưa bạn quay lại đơn hàng và điền sẵn thông tin giao hàng mới nhất.
                  </span>
                </motion.div>
              )}

              {/* Spring-Animated Segmented Mode Switcher: Login | Register */}
              {mode !== "forgot" && (
                <div
                  role="tablist"
                  aria-label="Chọn hình thức xác thực"
                  className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F5F9] border border-[#0B1324]/[0.06] mb-6 relative"
                >
                  {[
                    { key: "login", label: "Đăng nhập" },
                    { key: "register", label: "Đăng ký" },
                  ].map((tab) => {
                    const active = mode === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMode(tab.key)}
                        className={`relative z-10 min-h-[42px] rounded-[9px] text-sm font-bold border-0 bg-transparent cursor-pointer transition-colors duration-150 ${
                          active ? "text-[#0B1324]" : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="auth-mode-pill"
                            transition={{ type: "spring", stiffness: 460, damping: 34 }}
                            className="absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_3px_rgba(11,19,36,0.10),0_4px_10px_-4px_rgba(11,19,36,0.12)] -z-10"
                            aria-hidden="true"
                          />
                        )}
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Smooth Crossfading Active Form Body */}
              <AnimatePresence mode="wait" initial={false}>
                {mode === "login" && (
                  <motion.div
                    key="auth-view-login"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={AUTH_PANEL_TRANSITION}
                    className="flex flex-col gap-4"
                  >
                    <div className="mb-0.5">
                      <h2 className="text-xl sm:text-[24px] font-display font-extrabold tracking-[-0.025em] text-ink m-0">
                        Chào mừng trở lại
                      </h2>
                      <p className="text-xs sm:text-[13.5px] text-ink-muted mt-1 leading-relaxed m-0">
                        Đăng nhập bằng mật khẩu hoặc xác thực nhanh qua mã OTP email.
                      </p>
                    </div>

                    {/* Spring-Animated Login Method Switcher: Password vs Email OTP */}
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F5F7FB] border border-[#0B1324]/[0.06]">
                      {[
                        { key: "password", label: "Mật khẩu", Icon: KeyRound },
                        { key: "otp", label: "Mã OTP Email", Icon: Mail },
                      ].map(({ key, label, Icon }) => {
                        const active = loginMethod === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setLoginMethod(key);
                              if (key === "password") setOtpError("");
                              else setErrors({ id: "", password: "" });
                            }}
                            className={`relative z-10 inline-flex items-center justify-center gap-2 min-h-[40px] px-3 rounded-[9px] text-xs font-bold border-0 bg-transparent cursor-pointer transition-colors duration-150 ${
                              active ? "text-white" : "text-ink-secondary hover:text-ink"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="auth-method-pill"
                                transition={{ type: "spring", stiffness: 460, damping: 34 }}
                                className="absolute inset-0 rounded-[9px] bg-[#0B1324] shadow-[0_4px_12px_-4px_rgba(11,19,36,0.45)] -z-10"
                                aria-hidden="true"
                              />
                            )}
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      {loginMethod === "password" ? (
                        <motion.form
                          key="login-method-password"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          onSubmit={handleLoginSubmit}
                          noValidate
                          className="flex flex-col gap-4"
                        >
                          <Input
                            label="Tài khoản / Email / SĐT"
                            name="id"
                            required
                            autoComplete="username"
                            placeholder="Ví dụ: user1@mail.com"
                            value={formData.id}
                            error={errors.id}
                            onChange={(e) => {
                              setFormData((p) => ({ ...p, id: e.target.value }));
                              if (errors.id) setErrors((p) => ({ ...p, id: "" }));
                            }}
                          />

                          <Input
                            label="Mật khẩu"
                            name="password"
                            type="password"
                            required
                            autoComplete="current-password"
                            placeholder="Nhập mật khẩu của bạn"
                            value={formData.password}
                            error={errors.password}
                            onChange={(e) => {
                              setFormData((p) => ({
                                ...p,
                                password: e.target.value,
                              }));
                              if (errors.password)
                                setErrors((p) => ({ ...p, password: "" }));
                            }}
                          />

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <Checkbox
                              checked={formData.remember}
                              onChange={(e) =>
                                setFormData((p) => ({
                                  ...p,
                                  remember: e.target.checked,
                                }))
                              }
                              label="Ghi nhớ đăng nhập"
                            />
                            <button
                              type="button"
                              onClick={() => setMode("forgot")}
                              className="text-xs font-semibold text-[#C81E2B] hover:underline underline-offset-4 bg-transparent border-0 min-h-[34px] px-1 cursor-pointer"
                            >
                              Quên mật khẩu?
                            </button>
                          </div>

                          <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={loading}
                            className="mt-0.5 rounded-[10px] ss-btn-sheen shadow-[0_6px_18px_-6px_rgba(11,19,36,0.45)]"
                          >
                            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                          </Button>
                        </motion.form>
                      ) : !otpSent ? (
                        <motion.form
                          key="login-method-otp-request"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          onSubmit={handleRequestLoginOtp}
                          noValidate
                          className="flex flex-col gap-4"
                        >
                          <Input
                            label="Email đã đăng ký"
                            type="email"
                            required
                            autoFocus
                            autoComplete="email"
                            placeholder="ban@email.com"
                            value={otpEmail}
                            error={otpError}
                            onChange={(e) => {
                              setOtpEmail(e.target.value);
                              if (otpError) setOtpError("");
                            }}
                          />
                          <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={otpLoading}
                            leftIcon={<Mail className="w-4 h-4" />}
                            className="rounded-[10px] ss-btn-sheen shadow-[0_6px_18px_-6px_rgba(11,19,36,0.45)]"
                          >
                            {otpLoading
                              ? "Đang gửi mã OTP..."
                              : "Gửi mã OTP đăng nhập"}
                          </Button>
                        </motion.form>
                      ) : (
                        <motion.form
                          key="login-method-otp-verify"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                          onSubmit={handleVerifyLoginOtp}
                          noValidate
                          className="flex flex-col gap-4"
                        >
                          <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F7FB] border border-[#0B1324]/[0.07] flex items-center justify-between gap-2 text-xs">
                            <span className="text-ink-secondary truncate">
                              Email:{" "}
                              <strong className="text-ink font-semibold">
                                {otpEmail}
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setOtpSent(false);
                                setOtpCode("");
                                setOtpError("");
                              }}
                              className="font-semibold text-[#C81E2B] hover:underline bg-transparent border-0 shrink-0 min-h-[30px] px-1.5 cursor-pointer"
                            >
                              Đổi email
                            </button>
                          </div>

                          <Input
                            label="Mã OTP (6 chữ số)"
                            required
                            autoFocus
                            maxLength={6}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="● ● ● ● ● ●"
                            inputClassName="font-mono tracking-[0.34em] text-center text-lg font-extrabold rounded-xl"
                            value={otpCode}
                            error={otpError}
                            onChange={(e) => {
                              setOtpCode(e.target.value.replace(/\s+/g, ""));
                              if (otpError) setOtpError("");
                            }}
                          />

                          <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={otpLoading}
                            leftIcon={<ShieldCheck className="w-4 h-4" />}
                            className="rounded-[10px] ss-btn-sheen shadow-[0_6px_18px_-6px_rgba(11,19,36,0.45)]"
                          >
                            {otpLoading
                              ? "Đang xác thực..."
                              : "Xác thực & Đăng nhập"}
                          </Button>

                          <div className="flex items-center justify-between text-xs text-ink-muted">
                            <span>Chưa nhận được mã?</span>
                            <button
                              type="button"
                              disabled={otpCountdown > 0 || otpLoading}
                              onClick={handleRequestLoginOtp}
                              className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-[#C81E2B] disabled:opacity-50 bg-transparent border-0 min-h-[34px] cursor-pointer"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  otpLoading ? "animate-spin" : ""
                                }`}
                                aria-hidden="true"
                              />
                              {otpCountdown > 0
                                ? `Gửi lại sau ${otpCountdown}s`
                                : "Gửi lại OTP"}
                            </button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    <div className="relative my-1">
                      <div
                        className="absolute inset-0 flex items-center"
                        aria-hidden="true"
                      >
                        <div className="w-full border-t border-[#0B1324]/[0.08]" />
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                          Hoặc tiếp tục với
                        </span>
                      </div>
                    </div>

                    <GoogleSignInButton
                      mode="login"
                      disabled={loading || otpLoading}
                      onStart={() => {
                        manualRedirectRef.current = true;
                      }}
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                    />
                  </motion.div>
                )}

                {mode === "register" && (
                  <motion.div
                    key="auth-view-register"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={AUTH_PANEL_TRANSITION}
                  >
                    <RegisterForm
                      onLoginClick={() => setMode("login")}
                      redirectTo={savedRedirect}
                      onAuthSuccessStart={() => {
                        manualRedirectRef.current = true;
                      }}
                      onAuthSuccessFail={() => {
                        manualRedirectRef.current = false;
                      }}
                    />
                  </motion.div>
                )}

                {mode === "forgot" && (
                  <motion.div
                    key="auth-view-forgot"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={AUTH_PANEL_TRANSITION}
                  >
                    <ForgotPasswordForm
                      forgotPasswordEmail={forgotEmail}
                      setForgotPasswordEmail={setForgotEmail}
                      onCancel={() => setMode("login")}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Universal Sovereignty Mark & Security Micro-footer */}
          <div className="flex flex-col items-center gap-2.5 text-center pt-1">
            <SovereigntyMark variant="light" />
            <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted m-0">
              <Lock className="w-3 h-3 text-ink-muted shrink-0" aria-hidden="true" />
              <span>Bảo vệ phiên đăng nhập an toàn · StyleStore Vietnam</span>
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default LoginForm;
