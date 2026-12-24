import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ShieldCheck,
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
import { ADMIN_PREFIX, ROUTES, sanitizeRedirectPath } from "constants/routeConstants";
import { Input, Checkbox, Button } from "components/ui";
import RegisterForm from "../Register/RegisterForm";
import ForgotPasswordForm from "../ForgotPassword/ForgotPasswordForm";
import GoogleSignInButton from "../Google/GoogleSignInButton";
import {
  AuthBrandLockup,
  SovereigntyMark,
  OtpSpamHint,
  AccountRestrictedAlert,
  ACCOUNT_RESTRICTED_CODE,
  ACCOUNT_RESTRICTED_FALLBACK_MSG,
  isAccountRestrictedError,
} from "../AuthShared";

const MODE_EDITORIAL_COPY = {
  login: {
    eyebrow: "MEMBER ACCESS · ATHLETIC STUDIO",
    title: "Phong độ bắt đầu",
    accent: "từ sự chuẩn bị.",
    description:
      "Theo dõi đơn hàng trực tuyến, lưu sổ địa chỉ 34 Tỉnh/Thành mới và mở khóa đặc quyền thành viên StyleStore.",
  },
  register: {
    eyebrow: "QUICK MEMBERSHIP · 30 SECONDS",
    title: "Gia nhập cộng đồng",
    accent: "thể thao StyleStore.",
    description:
      "Đăng ký tức thì chỉ với Email & mã OTP 6 chữ số — lưu kích cỡ chuẩn và nhận ưu đãi ngay cho đơn đầu tiên.",
  },
  forgot: {
    eyebrow: "ACCOUNT RECOVERY · OTP SECURE",
    title: "Khôi phục quyền",
    accent: "truy cập an toàn.",
    description:
      "Xác thực nhanh bằng mã OTP gửi trực tiếp tới hộp thư của bạn để thiết lập mật khẩu mới trong tích tắc.",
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
  const [restrictedNotice, setRestrictedNotice] = useState(null);

  // Email OTP quick login state
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpCountdown, startOtpCountdown] = useCountdown(0);
  const manualRedirectRef = useRef(false);

  const savedRedirect = sanitizeRedirectPath(
    location.state?.from || sessionStorage.getItem("postLoginRedirect"),
    null
  );
  const isReturningToCheckout = savedRedirect === ROUTES.USER.CHECKOUT;

  const resolvePostAuthTarget = (roles) => {
    const defaultRedirect = getRedirectPath(roles);
    const from = sanitizeRedirectPath(
      location.state?.from || sessionStorage.getItem("postLoginRedirect"),
      null
    );
    sessionStorage.removeItem("postLoginRedirect");
    if (
      from &&
      (from === ROUTES.USER.CHECKOUT ||
        !defaultRedirect.startsWith(`/${ADMIN_PREFIX}`))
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
    const authNotice = location.state?.authNotice;
    if (authNotice?.code === ACCOUNT_RESTRICTED_CODE) {
      setRestrictedNotice(authNotice.message || ACCOUNT_RESTRICTED_FALLBACK_MSG);
      setMode("login");
      const nextState = { ...(location.state || {}) };
      delete nextState.authNotice;
      window.history.replaceState(
        Object.keys(nextState).length ? nextState : null,
        "",
        location.pathname + location.search
      );
    }
  }, [location.state, location.pathname, location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthErr = params.get("error");
    if (!oauthErr) return;
    const errorMap = {
      unverified_email: "Email Google chưa được xác minh.",
      account_restricted: ACCOUNT_RESTRICTED_FALLBACK_MSG,
      account_locked: "Tài khoản của bạn hiện đang bị khóa hoặc đã bị vô hiệu hóa.",
      google_email_conflict: "Email Google này đã được liên kết với một tài khoản khác.",
      invalid_principal: "Thông tin xác thực Google không hợp lệ.",
      google_auth_failed: "Đăng nhập bằng Google thất bại. Vui lòng thử lại.",
      authentication_error: "Xác thực Google không thành công. Vui lòng thử lại.",
    };
    if (oauthErr === "account_restricted") {
      setRestrictedNotice(ACCOUNT_RESTRICTED_FALLBACK_MSG);
      message.error("Tài khoản hiện đang bị hạn chế", ACCOUNT_RESTRICTED_FALLBACK_MSG, 7000);
    } else {
      message.error(
        errorMap[oauthErr] || "Đăng nhập Google thất bại. Vui lòng thử lại."
      );
    }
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

    setRestrictedNotice(null);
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

      if (isAccountRestrictedError(err)) {
        setRestrictedNotice(errorMessage);
        message.error("Tài khoản hiện đang bị hạn chế", errorMessage, 7000);
        return;
      }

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
    setRestrictedNotice(null);
    try {
      await authApi.requestLoginOtp(trimmed);
      setOtpSent(true);
      startOtpCountdown(60);
      message.success("Mã OTP đăng nhập đã được gửi tới email của bạn.");
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || "Không thể gửi mã OTP đăng nhập.";
      if (isAccountRestrictedError(err)) {
        setRestrictedNotice(serverMsg);
        message.error("Tài khoản hiện đang bị hạn chế", serverMsg, 7000);
      } else {
        setOtpError(serverMsg);
        message.error(serverMsg);
      }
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
    setRestrictedNotice(null);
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
      if (isAccountRestrictedError(err)) {
        setRestrictedNotice(serverMsg);
        message.error("Tài khoản hiện đang bị hạn chế", serverMsg, 7000);
      } else {
        setOtpError(serverMsg);
      }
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
      className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-white"
    >
      {/* Left Flagship Full-Bleed Athletic Campaign Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-7 text-ink-inverse flex-col justify-between relative overflow-hidden bg-[#060B15] p-9 xl:p-12">
        {/* Full-Bleed Bespoke Athletic Studio Photography */}
        <motion.img
          src="/images/auth-editorial.jpg"
          alt="StyleStore Athletic Studio Campaign"
          initial={{ scale: 1.05, opacity: 0.9 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform select-none pointer-events-none"
        />

        {/* Architectural Editorial Scrims for Effortless Text Contrast */}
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

        {/* Crisp Left-Edge Crimson Signature Hairline */}
        <div
          className="absolute top-0 left-0 bottom-0 w-[3px] bg-gradient-to-b from-[#E12D39] via-[#E12D39]/60 to-transparent z-10"
          aria-hidden="true"
        />

        {/* Top Bar: Brand Lockup + Return to Store */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <AuthBrandLockup variant="dark" />
          <Link
            to={ROUTES.HOME}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white px-4 py-2 rounded-full bg-[#070D19]/60 hover:bg-[#070D19]/85 border border-white/20 backdrop-blur-md transition-all duration-150"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Về cửa hàng</span>
          </Link>
        </div>

        {/* Lower Editorial Headline + Frosted Proof Strip + Single Unclipped Sovereignty Footer */}
        <div className="relative z-10 flex flex-col gap-6 mt-auto pt-12">
          <div className="max-w-[540px]">
            <div
              key={mode}
              className="ss-page-enter flex flex-col gap-3.5"
            >
                <div className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full bg-[#070D19]/65 border border-white/15 backdrop-blur-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E12D39]" aria-hidden="true" />
                  <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.16em] text-white/90">
                    {editorial.eyebrow}
                  </span>
                </div>

                <h1
                  className="text-4xl xl:text-[50px] font-display font-extrabold text-white leading-[1.06] tracking-[-0.035em] m-0"
                  style={{ textWrap: "balance" }}
                >
                  {editorial.title}
                  <span className="block text-white/85 mt-1">{editorial.accent}</span>
                </h1>

                <p className="text-sm xl:text-[15px] text-white/75 leading-relaxed m-0 max-w-[44ch]">
                  {editorial.description}
                </p>
            </div>
          </div>

          {/* Frosted Glass Performance Metrics Dock */}
          <div className="max-w-[520px] grid grid-cols-3 rounded-2xl bg-[#070D19]/65 backdrop-blur-md border border-white/15 px-5 py-4 divide-x divide-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
            {TRUST_METRICS.map((m, idx) => (
              <div
                key={m.label}
                className={idx === 0 ? "pr-4" : idx === 1 ? "px-4" : "pl-4"}
              >
                <p className="text-xl xl:text-2xl font-display font-extrabold text-white m-0 leading-none tracking-[-0.02em] tabular-nums">
                  {m.value}
                </p>
                <p className="text-[11px] text-white/65 mt-1.5 m-0 truncate">
                  {m.label}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom Sovereignty Banner + Copyright (Generously padded, never clipped) */}
          <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <SovereigntyMark variant="dark" />
            <p className="text-xs text-white/60 m-0 font-mono">
              © {new Date().getFullYear()} StyleStore Vietnam
            </p>
          </div>
        </div>
      </aside>

      {/* Right Pure-White Architectural Studio Form Workspace */}
      <main className="lg:col-span-5 relative flex flex-col justify-between bg-white border-l border-[#0B1324]/[0.06] overflow-x-clip">
        {/* Top Obsidian-to-Crimson Signature Hairline */}
        <div
          className="h-[3px] w-full bg-gradient-to-r from-[#0B1324] via-[#1B2A4A] to-[#C81E2B] shrink-0"
          aria-hidden="true"
        />

        {/* Subtle Studio Top Ambient Glow */}
        <div
          className="pointer-events-none absolute top-0 right-0 w-72 h-72 rounded-full opacity-60"
          style={{
            background:
              "radial-gradient(circle at top right, rgba(200,30,43,0.045), transparent 68%)",
          }}
          aria-hidden="true"
        />

        {/* Mobile & Tablet Top Bar */}
        <div className="lg:hidden relative z-10 px-5 pt-5 flex items-center justify-between gap-3">
          <AuthBrandLockup variant="light" />
          <Link
            to={ROUTES.HOME}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3.5 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] transition-colors"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Cửa hàng</span>
          </Link>
        </div>

        {/* Centered Studio Form Container */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-5 py-8 sm:px-10 xl:px-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[404px] mx-auto"
          >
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
                  — hệ thống sẽ tự động đưa bạn quay lại đơn hàng.
                </span>
              </motion.div>
            )}

            {/* Spring-Animated Segmented Mode Switcher: Login | Register */}
            {mode !== "forgot" && (
              <div
                role="tablist"
                aria-label="Chọn hình thức xác thực"
                className="grid grid-cols-2 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] mb-7 relative"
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
                      onClick={() => {
                        setMode(tab.key);
                        setRestrictedNotice(null);
                      }}
                      className={`relative z-10 min-h-[42px] rounded-[10px] text-sm font-bold border-0 bg-transparent cursor-pointer transition-colors duration-150 ${
                        active ? "text-[#0B1324]" : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{ type: "spring", stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-[10px] bg-white shadow-[0_1px_3px_rgba(11,19,36,0.10),0_4px_12px_-4px_rgba(11,19,36,0.14)] -z-10"
                          aria-hidden="true"
                        />
                      )}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Instant-Mount Animated Active Form Body */}
            <div>
              {mode === "login" && (
                <div
                  key="auth-view-login"
                  className="ss-page-enter flex flex-col gap-4"
                >
                  <div className="mb-1">
                    <h2 className="text-2xl sm:text-[26px] font-display font-extrabold tracking-[-0.03em] text-ink m-0">
                      Chào mừng trở lại
                    </h2>
                    <p className="text-[13.5px] text-ink-muted mt-1.5 leading-relaxed m-0">
                      Đăng nhập bằng mật khẩu hoặc xác thực nhanh qua mã OTP email.
                    </p>
                  </div>

                  {/* Spring-Animated Login Method Switcher: Password vs Email OTP */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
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

                  {restrictedNotice && (
                    <AccountRestrictedAlert
                      message={restrictedNotice}
                      onDismiss={() => setRestrictedNotice(null)}
                    />
                  )}

                  {loginMethod === "password" ? (
                    <form
                      key="login-method-password"
                      onSubmit={handleLoginSubmit}
                      noValidate
                      className="ss-page-enter flex flex-col gap-4"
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
                            if (restrictedNotice) setRestrictedNotice(null);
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
                          className="mt-0.5 rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
                        >
                          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                        </Button>
                    </form>
                    ) : !otpSent ? (
                    <form
                      key="login-method-otp-request"
                      onSubmit={handleRequestLoginOtp}
                      noValidate
                      className="ss-page-enter flex flex-col gap-4"
                    >
                        <Input
                          label="Email đã đăng ký"
                          type="email"
                          required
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
                          className="rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
                        >
                          {otpLoading
                            ? "Đang gửi mã OTP..."
                            : "Gửi mã OTP đăng nhập"}
                        </Button>
                    </form>
                    ) : (
                    <form
                      key="login-method-otp-verify"
                      onSubmit={handleVerifyLoginOtp}
                      noValidate
                      className="ss-page-enter flex flex-col gap-4"
                    >
                        <div className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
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
                          className="rounded-[12px] shadow-[0_8px_22px_-8px_rgba(11,19,36,0.52)]"
                        >
                          {otpLoading
                            ? "Đang xác thực..."
                            : "Xác thực & Đăng nhập"}
                        </Button>

                        <OtpSpamHint delayMs={10000} />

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
                    </form>
                    )}

                  <div className="relative my-1.5">
                    <div
                      className="absolute inset-0 flex items-center"
                      aria-hidden="true"
                    >
                      <div className="w-full border-t border-[#E2E8F0]" />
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
                </div>
              )}

              {mode === "register" && (
                <div
                  key="auth-view-register"
                  className="ss-page-enter"
                >
                  <RegisterForm
                    initialEmail={location.state?.prefillEmail || ""}
                    onLoginClick={() => setMode("login")}
                    redirectTo={savedRedirect}
                    onAuthSuccessStart={() => {
                      manualRedirectRef.current = true;
                    }}
                    onAuthSuccessFail={() => {
                      manualRedirectRef.current = false;
                    }}
                  />
                </div>
              )}

              {mode === "forgot" && (
                <div
                  key="auth-view-forgot"
                  className="ss-page-enter"
                >
                  <ForgotPasswordForm
                    forgotPasswordEmail={forgotEmail}
                    setForgotPasswordEmail={setForgotEmail}
                    onCancel={() => setMode("login")}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Bottom Security Micro-Footer (SovereigntyMark shown ONLY on <lg to avoid desktop duplication) */}
        <div className="relative z-10 px-6 pb-6 pt-2 flex flex-col items-center gap-2.5 text-center">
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

export default LoginForm;
