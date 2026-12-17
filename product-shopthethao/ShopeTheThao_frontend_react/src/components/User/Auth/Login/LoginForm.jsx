import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Truck, Sparkles, KeyRound, Mail, RefreshCw } from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { useAuth } from "hooks/useAuth";
import { getRedirectPath, getLoginMessage } from "utils/roleManager";
import { ROUTES } from "constants/routeConstants";
import { Input, Checkbox, Button } from "components/ui";
import RegisterForm from "../Register/RegisterForm";
import ForgotPasswordForm from "../ForgotPassword/ForgotPasswordForm";
import GoogleSignInButton from "../Google/GoogleSignInButton";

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
    if (from && (from === ROUTES.USER.CHECKOUT || from === "/checkout" || !defaultRedirect.startsWith("/nhdinh"))) {
      return from;
    }
    return defaultRedirect;
  };

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = setInterval(() => setOtpCountdown((c) => Math.max(0, c - 1)), 1000);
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
    message.error(errorMap[oauthErr] || "Đăng nhập Google thất bại. Vui lòng thử lại.");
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
      const displayName = response?.fullname || response?.email || response?.id || "";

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
      const displayName = response?.fullname || response?.email || otpEmail.trim();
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
      response?.user?.fullname || response?.user?.email || response?.user?.id || "";
    const isNew = Boolean(response?.isNewUser);
    message.success(
      isNew ? "Đăng ký bằng Google thành công!" : "Đăng nhập bằng Google thành công!",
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

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-canvas">
      {/* Left Brand Editorial Panel (Obsidian, no purple gradient) */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-surface-dark text-ink-inverse p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10 flex items-center justify-between">
          <Link to={ROUTES.HOME} className="inline-flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xs bg-white text-brand inline-flex items-center justify-center font-display font-extrabold text-sm">
              SS
            </span>
            <span className="font-display font-extrabold text-lg tracking-[-0.03em] text-white">
              STYLE<span className="text-[var(--ss-accent-bright)]">STORE</span>
            </span>
          </Link>
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Về cửa hàng</span>
          </Link>
        </div>

        <div className="relative z-10 flex flex-col gap-6 my-auto py-12">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[var(--ss-accent-bright)]">
            Member Access
          </p>
          <h1 className="text-3xl xl:text-4xl font-display font-extrabold text-white leading-[1.12]">
            Chào mừng trở lại với StyleStore.
          </h1>
          <p className="text-sm text-[var(--ss-text-inverse-muted)] leading-relaxed max-w-sm">
            Quản lý đơn hàng, lưu kích cỡ yêu thích và nhận ưu đãi thành viên dành riêng cho người yêu thể thao.
          </p>

          <ul className="flex flex-col gap-3.5 pt-4 border-t border-white/10 text-sm text-white/85">
            <li className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-[var(--ss-accent-bright)] shrink-0" aria-hidden="true" />
              <span>Xác thực bảo mật JWT & OTP qua email</span>
            </li>
            <li className="flex items-center gap-3">
              <Truck className="w-4 h-4 text-[var(--ss-accent-bright)] shrink-0" aria-hidden="true" />
              <span>Theo dõi hành trình đơn hàng theo thời gian thực</span>
            </li>
            <li className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[var(--ss-accent-bright)] shrink-0" aria-hidden="true" />
              <span>Miễn phí vận chuyển cho đơn từ 500.000₫</span>
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/50">
          © {new Date().getFullYear()} StyleStore Vietnam
        </p>
      </div>

      {/* Right Auth Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-16">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Back + Brand */}
          <div className="lg:hidden flex items-center justify-between mb-8">
            <Link to={ROUTES.HOME} className="inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-xs bg-brand text-ink-inverse inline-flex items-center justify-center font-display font-extrabold text-xs">
                SS
              </span>
              <span className="font-display font-extrabold text-base text-ink">
                STYLE<span className="text-accent">STORE</span>
              </span>
            </Link>
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Cửa hàng
            </Link>
          </div>

          <div className="bg-surface border border-line rounded-lg p-6 sm:p-8 shadow-ss-xs">
            {isReturningToCheckout && (
              <div className="mb-5 px-3.5 py-2.5 rounded-sm bg-canvas border border-line-subtle text-xs text-ink-secondary flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Đăng nhập hoặc đăng ký để tiếp tục <strong>thanh toán</strong> — hệ thống sẽ tự động đưa bạn quay lại đơn hàng và điền sẵn thông tin giao hàng.
                </span>
              </div>
            )}
            {/* Mode Switch Tabs */}
            {mode !== "forgot" && (
              <div
                role="tablist"
                aria-label="Chọn hình thức xác thực"
                className="grid grid-cols-2 p-1 rounded-sm bg-surface-subtle border border-line-subtle mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "login"}
                  onClick={() => setMode("login")}
                  className={`min-h-[40px] rounded-xs text-sm font-semibold border-0 transition-colors ${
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
                  className={`min-h-[40px] rounded-xs text-sm font-semibold border-0 transition-colors ${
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
                <div className="mb-1">
                  <h2 className="text-xl font-display font-bold text-ink">
                    Đăng nhập tài khoản
                  </h2>
                  <p className="text-xs text-ink-muted mt-1">
                    Chọn đăng nhập bằng mật khẩu hoặc xác thực nhanh qua mã OTP email.
                  </p>
                </div>

                {/* Login Method Toggle: Password vs Email OTP */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMethod("password");
                      setOtpError("");
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-sm text-xs font-semibold border transition-colors ${
                      loginMethod === "password"
                        ? "bg-brand text-ink-inverse border-brand"
                        : "bg-canvas text-ink-secondary border-line hover:border-brand hover:text-ink"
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
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-sm text-xs font-semibold border transition-colors ${
                      loginMethod === "otp"
                        ? "bg-brand text-ink-inverse border-brand"
                        : "bg-canvas text-ink-secondary border-line hover:border-brand hover:text-ink"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mã OTP Email</span>
                  </button>
                </div>

                {loginMethod === "password" ? (
                  <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col gap-4">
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
                        setFormData((p) => ({ ...p, password: e.target.value }));
                        if (errors.password) setErrors((p) => ({ ...p, password: "" }));
                      }}
                    />

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Checkbox
                        checked={formData.remember}
                        onChange={(e) =>
                          setFormData((p) => ({ ...p, remember: e.target.checked }))
                        }
                        label="Ghi nhớ đăng nhập"
                      />
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-xs font-semibold text-accent hover:underline bg-transparent border-0"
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
                  <form onSubmit={handleRequestLoginOtp} noValidate className="flex flex-col gap-4">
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
                    >
                      {otpLoading ? "Đang gửi mã OTP..." : "Gửi mã OTP đăng nhập"}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyLoginOtp} noValidate className="flex flex-col gap-4">
                    <div className="px-3.5 py-2.5 rounded-sm bg-canvas border border-line-subtle flex items-center justify-between gap-2 text-xs">
                      <span className="text-ink-secondary truncate">
                        Email: <strong className="text-ink">{otpEmail}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpCode("");
                          setOtpError("");
                        }}
                        className="font-semibold text-accent hover:underline bg-transparent border-0 shrink-0"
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
                      placeholder="Nhập mã OTP từ hộp thư"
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
                    >
                      {otpLoading ? "Đang xác thực..." : "Xác thực & Đăng nhập"}
                    </Button>

                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>Chưa nhận được mã?</span>
                      <button
                        type="button"
                        disabled={otpCountdown > 0 || otpLoading}
                        onClick={handleRequestLoginOtp}
                        className="inline-flex items-center gap-1 font-semibold text-ink hover:text-accent disabled:opacity-50 bg-transparent border-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${otpLoading ? "animate-spin" : ""}`} aria-hidden="true" />
                        {otpCountdown > 0 ? `Gửi lại sau ${otpCountdown}s` : "Gửi lại OTP"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="relative my-2">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-line-subtle" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-surface px-3 text-xs text-ink-muted">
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
      </div>
    </div>
  );
};

export default LoginForm;
