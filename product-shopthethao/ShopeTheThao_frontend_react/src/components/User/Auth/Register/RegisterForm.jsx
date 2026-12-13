import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import { ROUTES } from "constants/routeConstants";
import { Input, RadioGroup, Button } from "components/ui";

const RegisterForm = ({ onLoginClick }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    id: "",
    fullname: "",
    phone: "",
    gender: "M",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});

  const validateField = (name, value) => {
    const v = String(value || "").trim();
    switch (name) {
      case "id":
        if (!v) return "Vui lòng nhập tên tài khoản.";
        if (v.length < 4) return "Tên tài khoản cần ít nhất 4 ký tự.";
        if (!/^[a-zA-Z0-9_]+$/.test(v))
          return "Chỉ dùng chữ cái không dấu, số và dấu gạch dưới.";
        return "";
      case "fullname":
        if (!v) return "Vui lòng nhập họ và tên.";
        return "";
      case "phone": {
        const digits = v.replace(/[\s\-()]/g, "");
        if (!digits) return "Vui lòng nhập số điện thoại.";
        if (!/^0[0-9]{9,10}$/.test(digits))
          return "Số điện thoại phải gồm 10–11 chữ số, bắt đầu bằng 0.";
        return "";
      }
      case "email":
        if (!v) return "Vui lòng nhập email.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Email không hợp lệ.";
        return "";
      case "password":
        if (!value) return "Vui lòng nhập mật khẩu.";
        if (value.length < 6) return "Mật khẩu phải có ít nhất 6 ký tự.";
        if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value))
          return "Mật khẩu nên chứa cả chữ và số.";
        return "";
      case "confirmPassword":
        if (!value) return "Vui lòng xác nhận mật khẩu.";
        if (value !== formData.password) return "Mật khẩu xác nhận không khớp.";
        return "";
      default:
        return "";
    }
  };

  const handleChange = (name, value) => {
    setFormData((p) => ({ ...p, [name]: value }));
    if (errors[name]) {
      setErrors((p) => ({ ...p, [name]: validateField(name, value) }));
    }
  };

  const validateStep = (targetStep) => {
    const fields =
      targetStep === 1
        ? ["id", "fullname", "phone"]
        : ["email", "password", "confirmPassword"];
    const nextErrors = { ...errors };
    let ok = true;
    fields.forEach((f) => {
      const err = validateField(f, formData[f]);
      nextErrors[f] = err;
      if (err) ok = false;
    });
    setErrors(nextErrors);
    return ok;
  };

  const handleNext = () => {
    if (validateStep(1)) setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(2)) return;

    setLoading(true);
    try {
      await authApi.signup({
        id: formData.id.trim(),
        phone: formData.phone.replace(/[\s\-()]/g, ""),
        fullname: formData.fullname.trim(),
        email: formData.email.trim(),
        password: formData.password,
        gender: formData.gender,
        role: ["USER"],
      });
      message.success(
        "Đăng ký thành công! Vui lòng kiểm tra email để nhập mã OTP xác thực."
      );
      navigate(ROUTES.AUTH.OTP, {
        state: { id: formData.id.trim(), email: formData.email.trim() },
      });
    } catch (err) {
      message.error(
        err.response?.data?.message || "Đăng ký thất bại. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex items-center justify-between mb-1">
        <div>
          <h2 className="text-xl font-display font-bold text-ink">
            Tạo tài khoản mới
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Bước {step} / 2 — {step === 1 ? "Thông tin cá nhân" : "Thông tin đăng nhập"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-1.5 rounded-full bg-brand" />
          <span
            className={`w-6 h-1.5 rounded-full ${
              step === 2 ? "bg-brand" : "bg-line"
            }`}
          />
        </div>
      </div>

      {step === 1 ? (
        <>
          <Input
            label="Tên tài khoản"
            required
            autoComplete="username"
            placeholder="Ví dụ: minhquan99"
            value={formData.id}
            error={errors.id}
            onChange={(e) => handleChange("id", e.target.value)}
          />
          <Input
            label="Họ và tên"
            required
            autoComplete="name"
            placeholder="Nguyễn Minh Quân"
            value={formData.fullname}
            error={errors.fullname}
            onChange={(e) => handleChange("fullname", e.target.value)}
          />
          <Input
            label="Số điện thoại"
            type="tel"
            required
            autoComplete="tel"
            placeholder="0901234567"
            value={formData.phone}
            error={errors.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
          <RadioGroup
            name="registerGender"
            label="Giới tính"
            orientation="horizontal"
            value={formData.gender}
            onChange={(val) => handleChange("gender", val)}
            options={[
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
              { value: "O", label: "Khác" },
            ]}
          />
          <Button type="button" variant="primary" size="lg" fullWidth onClick={handleNext}>
            Tiếp tục
          </Button>
        </>
      ) : (
        <>
          <Input
            label="Địa chỉ Email"
            type="email"
            required
            autoComplete="email"
            placeholder="ban@email.com"
            value={formData.email}
            error={errors.email}
            onChange={(e) => handleChange("email", e.target.value)}
          />
          <Input
            label="Mật khẩu"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Tối thiểu 6 ký tự gồm chữ và số"
            value={formData.password}
            error={errors.password}
            onChange={(e) => handleChange("password", e.target.value)}
          />
          <Input
            label="Xác nhận mật khẩu"
            type="password"
            required
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
            value={formData.confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) => handleChange("confirmPassword", e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={loading}
              onClick={() => setStep(1)}
            >
              Quay lại
            </Button>
            <Button type="submit" variant="accent" fullWidth loading={loading}>
              {loading ? "Đang tạo..." : "Hoàn tất đăng ký"}
            </Button>
          </div>
        </>
      )}

      <p className="text-center text-xs text-ink-secondary pt-2 border-t border-line-subtle">
        Đã có tài khoản?{" "}
        <button
          type="button"
          onClick={onLoginClick}
          className="font-semibold text-ink hover:text-accent underline bg-transparent border-0"
        >
          Đăng nhập ngay
        </button>
      </p>
    </form>
  );
};

export default RegisterForm;
