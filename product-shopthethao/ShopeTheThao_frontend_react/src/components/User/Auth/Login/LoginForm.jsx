import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
import { getRedirectPath, getLoginMessage } from "utils/roleManager";
import { ROUTES } from "constants/routeConstants";
import { Input, Checkbox, Button } from "components/ui";
import RegisterForm from "../Register/RegisterForm";
import ForgotPasswordForm from "../ForgotPassword/ForgotPasswordForm";
import GoogleSignInButton from "../Google/GoogleSignInButton";
import { AuthBrandLockup, SovereigntyMark } from "../AuthShared";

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
  const [otpCountdown, setOtpCountdown] = useState(0);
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
    if (otpCountdown <= 0) return;
    const timer = setInterval(
      () => setOtpCountdown((c) => Math.max(0, c - 1)),
      1000
    );
    return () => clearInterval(timer);
  }, [otpCountdown]);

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
      setOtpCountdown(60);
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
      className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg-editorial)]"
    >
      {/* Left Flagship Athletic Editorial Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 bg-brand text-ink-inverse p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        {/* Subtle Architectural Grid & Crimson Accent Aura */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(200, 30, 43, 0.24) 0%, rgba(11, 19, 36, 0) 70%)",
          }}
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-36 -left-24 w-[380px] h-[380px] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(255, 255, 255, 0.08) 0%, rgba(11, 19, 36, 0) 70%)",
          }}
          aria-hidden="true"
        />
        {/* Crisp Left Edge Accent Hairline */}
        <div
          className="absolute top-0 left-0 bottom-0 w-[3px] bg-gradient-to-b from-accent via-accent/60 to-transparent"
          aria-hidden="true"
        />

        {/* Top Bar: Brand Lockup + Return to Store */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <AuthBrandLockup variant="dark" />
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white px-3.5 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Về cửa hàng</span>
          </Link>
        </div>

        {/* Center Editorial Copy & Member Benefits */}
        <div className="relative z-10 flex flex-col gap-6 my-auto py-10 max-w-lg">
          <div className="inline-flex items-center gap-2 w-fit">
            <span className="w-6 h-[2px] bg-[#ff4d5a]" aria-hidden="true" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-[#ff6b75]">
              {editorial.eyebrow}
            </span>
          </div>

          <h1 className="text-3xl xl:text-[42px] font-display font-extrabold text-white leading-[1.12] tracking-[-0.03em]">
            {editorial.title}
          </h1>

          <p className="text-sm xl:text-[15px] text-[var(--ink-inverse-muted)] leading-relaxed">
            {editorial.description}
          </p>

          {/* Elevated Benefit Bento Box */}
          <div className="mt-2 rounded-md bg-white/[0.04] border border-white/10 p-5 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-sm bg-white/10 text-[#ff6b75] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">
                  Xác thực đa lớp chuẩn bảo mật
                </p>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed">
                  Hỗ trợ Mật khẩu, OTP Email tức thì & Google OAuth 2.0 với phiên JWT bảo vệ tự động.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-sm bg-white/10 text-[#ff6b75] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">
                  Sổ địa chỉ 34 Tỉnh/Thành chuẩn mới
                </p>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed">
                  Lưu địa chỉ nhận hàng mặc định, tự động điền thông tin ngay khi tiến hành thanh toán.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-sm bg-white/10 text-[#ff6b75] flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">
                  Freeship từ 500.000₫ & Đổi size 30 ngày
                </p>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed">
                  Theo dõi hành trình giao nhận trực tuyến và hưởng voucher dành riêng cho thành viên.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Sovereignty Banner + Copyright */}
        <div className="relative z-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <SovereigntyMark variant="dark" />
          <p className="text-xs text-white/55">
            © {new Date().getFullYear()} StyleStore Vietnam
          </p>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-center px-4 py-8 sm:px-8 md:px-12 lg:px-14">
        <div className="w-full max-w-[448px] mx-auto flex flex-col gap-5">
          {/* Mobile & Tablet Header */}
          <div className="lg:hidden flex items-center justify-between gap-3">
            <AuthBrandLockup variant="light" />
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3 py-2 rounded-full bg-surface border border-line transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cửa hàng</span>
            </Link>
          </div>

          {/* Elevated Flagship Auth Card */}
          <div className="bg-surface border border-line rounded-lg shadow-ss-md overflow-hidden">
            {/* Signature Brand-to-Crimson Accent Hairline */}
            <div
              className="h-[3px] w-full bg-gradient-to-r from-brand via-brand to-accent"
              aria-hidden="true"
            />

            <div className="p-6 sm:p-8">
              {isReturningToCheckout && (
                <div className="mb-5 px-3.5 py-3 rounded-md bg-emerald-50/70 border border-emerald-200/80 text-xs text-ink-secondary flex items-start gap-2.5 leading-relaxed">
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Đăng nhập hoặc đăng ký để tiếp tục{" "}
                    <strong className="text-ink font-semibold">thanh toán</strong>{" "}
                    — hệ thống sẽ tự động đưa bạn quay lại đơn hàng và điền sẵn thông tin giao hàng mới nhất.
                  </span>
                </div>
              )}

              {/* Segmented Mode Switcher: Login | Register */}
              {mode !== "forgot" && (
                <div
                  role="tablist"
                  aria-label="Chọn hình thức xác thực"
                  className="grid grid-cols-2 p-1 rounded-md bg-surface-subtle border border-line-subtle mb-6"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "login"}
                    onClick={() => setMode("login")}
                    className={`min-h-[42px] rounded-sm text-sm font-semibold border-0 transition-all duration-150 ${
                      mode === "login"
                        ? "bg-surface text-ink shadow-ss-xs"
                        : "bg-transparent text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "register"}
                    onClick={() => setMode("register")}
                    className={`min-h-[42px] rounded-sm text-sm font-semibold border-0 transition-all duration-150 ${
                      mode === "register"
                        ? "bg-surface text-ink shadow-ss-xs"
                        : "bg-transparent text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Đăng ký
                  </button>
                </div>
              )}

              {mode === "login" && (
                <div className="flex flex-col gap-4">
                  <div className="mb-0.5">
                    <h2 className="text-xl sm:text-2xl font-display font-extrabold tracking-[-0.02em] text-ink">
                      Chào mừng trở lại
                    </h2>
                    <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                      Đăng nhập bằng mật khẩu hoặc xác thực nhanh qua mã OTP email.
                    </p>
                  </div>

                  {/* Login Method Switcher: Password vs Email OTP */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod("password");
                        setOtpError("");
                      }}
                      className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-3 rounded-sm text-xs font-semibold border transition-all duration-150 ${
                        loginMethod === "password"
                          ? "bg-brand text-white border-brand shadow-ss-xs"
                          : "bg-[var(--bg-editorial)] text-ink-secondary border-line hover:border-brand hover:text-ink"
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mật khẩu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod("otp");
                        setErrors({ id: "", password: "" });
                      }}
                      className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-3 rounded-sm text-xs font-semibold border transition-all duration-150 ${
                        loginMethod === "otp"
                          ? "bg-brand text-white border-brand shadow-ss-xs"
                          : "bg-[var(--bg-editorial)] text-ink-secondary border-line hover:border-brand hover:text-ink"
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mã OTP Email</span>
                    </button>
                  </div>

                  {loginMethod === "password" ? (
                    <form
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
                          className="text-xs font-semibold text-accent hover:underline underline-offset-4 bg-transparent border-0 min-h-[36px] px-1"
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
                        className="mt-1"
                      >
                        {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                      </Button>
                    </form>
                  ) : !otpSent ? (
                    <form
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
                      >
                        {otpLoading
                          ? "Đang gửi mã OTP..."
                          : "Gửi mã OTP đăng nhập"}
                      </Button>
                    </form>
                  ) : (
                    <form
                      onSubmit={handleVerifyLoginOtp}
                      noValidate
                      className="flex flex-col gap-4"
                    >
                      <div className="px-3.5 py-2.5 rounded-md bg-[var(--bg-editorial)] border border-line-subtle flex items-center justify-between gap-2 text-xs">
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
                          className="font-semibold text-accent hover:underline bg-transparent border-0 shrink-0 min-h-[32px] px-1"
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
                        inputClassName="font-mono tracking-[0.28em] text-center text-base font-bold"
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
                          className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-accent disabled:opacity-50 bg-transparent border-0 min-h-[36px]"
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
                      <div className="w-full border-t border-line-subtle" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-surface px-3 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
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
              )}

              {mode === "forgot" && (
                <ForgotPasswordForm
                  forgotPasswordEmail={forgotEmail}
                  setForgotPasswordEmail={setForgotEmail}
                  onCancel={() => setMode("login")}
                />
              )}
            </div>
          </div>

          {/* Universal Sovereignty Mark & Security Micro-footer (Visible on Mobile, Tablet & Desktop) */}
          <div className="flex flex-col items-center gap-2.5 text-center pt-1">
            <SovereigntyMark variant="light" />
            <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Lock className="w-3 h-3 text-ink-muted shrink-0" aria-hidden="true" />
              <span>Bảo vệ phiên đăng nhập an toàn · StyleStore Vietnam</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginForm;
