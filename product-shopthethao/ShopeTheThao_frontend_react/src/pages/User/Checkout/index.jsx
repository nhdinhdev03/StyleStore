import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  AlertCircle,
  Banknote,
  CreditCard,
  QrCode,
  ShieldCheck,
  ArrowLeft,
  Tag,
  X,
  Truck,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { useShop, formatVND } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import authApi from "api/Admin/Auth/auth";
import axiosClient from "api/global/axiosClient";
import { toast } from "components/ui/Toast";
import { ROUTES } from "constants/routeConstants";
import { VIETNAM_LOCATIONS } from "constants/vietnamLocations";
import {
  Breadcrumb,
  Button,
  Input,
  Select,
  TextArea,
  RadioGroup,
  ProductImage,
  EmptyState,
  LoadingState,
} from "components/ui";

const PAYMENT_OPTIONS = [
  {
    value: "cod",
    label: "Thanh toán khi nhận hàng (COD)",
    description: "Kiểm tra gói hàng và thanh toán tiền mặt trực tiếp cho đơn vị vận chuyển.",
    icon: <Banknote className="w-4 h-4" />,
  },
  {
    value: "card_sandbox",
    label: "Thẻ tín dụng / Ghi nợ (Sandbox thử nghiệm)",
    description: "Mô phỏng cổng thanh toán Visa / Mastercard / JCB — không trừ tiền thật.",
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    value: "qr_sandbox",
    label: "Ví điện tử & Chuyển khoản QR (Sandbox thử nghiệm)",
    description: "Mô phỏng thanh toán MoMo / VNPay QR — an toàn trong môi trường kiểm thử.",
    icon: <QrCode className="w-4 h-4" />,
  },
];

const generateIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ss-ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const normalizeGeoText = (str) =>
  String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\b(tp\.?|thanh pho|tinh|quan|huyen|phuong|xa)\b/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();

const parseVietnameseAddress = (rawAddress) => {
  const full = String(rawAddress || "").trim();
  if (!full) {
    return { street: "", province: "", district: "", ward: "" };
  }
  const segments = full
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  let matchedProvince = "";
  let matchedDistrict = "";
  let matchedWard = "";
  const usedIndexes = new Set();

  const provinceNames = Object.keys(VIETNAM_LOCATIONS);
  for (let i = segments.length - 1; i >= 0; i--) {
    const segNorm = normalizeGeoText(segments[i]);
    if (!segNorm) continue;
    const found = provinceNames.find((p) => {
      const pNorm = normalizeGeoText(p);
      return segNorm === pNorm || segNorm.includes(pNorm) || pNorm.includes(segNorm);
    });
    if (found) {
      matchedProvince = found;
      usedIndexes.add(i);
      break;
    }
  }

  if (matchedProvince) {
    const districtNames = Object.keys(VIETNAM_LOCATIONS[matchedProvince] || {});
    for (let i = segments.length - 1; i >= 0; i--) {
      if (usedIndexes.has(i)) continue;
      const segNorm = normalizeGeoText(segments[i]);
      if (!segNorm) continue;
      const found = districtNames.find((d) => {
        const dNorm = normalizeGeoText(d);
        return segNorm === dNorm || segNorm.includes(dNorm) || dNorm.includes(segNorm);
      });
      if (found) {
        matchedDistrict = found;
        usedIndexes.add(i);
        break;
      }
    }
  }

  if (matchedProvince && matchedDistrict) {
    const wardNames = VIETNAM_LOCATIONS[matchedProvince]?.[matchedDistrict] || [];
    for (let i = segments.length - 1; i >= 0; i--) {
      if (usedIndexes.has(i)) continue;
      const segNorm = normalizeGeoText(segments[i]);
      if (!segNorm) continue;
      const found = wardNames.find((w) => {
        const wNorm = normalizeGeoText(w);
        return segNorm === wNorm || segNorm.includes(wNorm) || wNorm.includes(segNorm);
      });
      if (found) {
        matchedWard = found;
        usedIndexes.add(i);
        break;
      }
    }
  }

  const remainingStreet = segments
    .filter((_, idx) => !usedIndexes.has(idx))
    .join(", ");

  return {
    street: remainingStreet || full,
    province: matchedProvince,
    district: matchedDistrict,
    ward: matchedWard,
  };
};

const getShippingPrefsKey = (userId) =>
  userId ? `ss_checkout_shipping_${userId}` : null;

const readShippingPrefs = (userId) => {
  const key = getShippingPrefsKey(userId);
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveShippingPrefs = (userId, prefs) => {
  const key = getShippingPrefsKey(userId);
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
};

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const {
    cartItems,
    selectedCartItems,
    appliedCoupon,
    cartTotals,
    applyCoupon,
    removeCoupon,
    submitOrder,
  } = useShop();

  const itemsToOrder =
    selectedCartItems.length > 0 ? selectedCartItems : cartItems;

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    province: "",
    district: "",
    ward: "",
    note: "",
    shippingMethod: "standard",
    paymentMethod: "cod",
  });

  const [errors, setErrors] = useState({});
  const [couponInput, setCouponInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [profileSynced, setProfileSynced] = useState(false);

  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const errorSummaryRef = useRef(null);
  const dirtyFieldsRef = useRef(new Set());
  const redirectedRef = useRef(false);

  // Automatically redirect to Login if user is not authenticated
  useEffect(() => {
    if (!isAuthenticated && !redirectedRef.current) {
      redirectedRef.current = true;
      const returnPath = `${location.pathname}${location.search || ""}` || ROUTES.USER.CHECKOUT;
      sessionStorage.setItem("postLoginRedirect", returnPath);
      toast.info(
        "Vui lòng đăng nhập để thanh toán",
        "Sau khi đăng nhập, hệ thống sẽ tự động quay lại trang thanh toán và điền sẵn thông tin của bạn."
      );
      navigate(ROUTES.AUTH.LOGIN, {
        replace: true,
        state: { from: returnPath },
      });
    }
  }, [isAuthenticated, navigate, location.pathname, location.search]);

  // Apply profile data to form without overwriting fields edited during this session
  const applyProfileToForm = (profileData) => {
    if (!profileData) return;
    const savedPrefs = readShippingPrefs(profileData.id);
    const parsedAddr = parseVietnameseAddress(profileData.address);

    // Prefer parsed address from latest DB profile; fall back to saved checkout geo prefs
    const nextProvince = parsedAddr.province || savedPrefs?.province || "";
    const nextDistrict =
      parsedAddr.district ||
      (nextProvince && nextProvince === savedPrefs?.province ? savedPrefs?.district || "" : "");
    const nextWard =
      parsedAddr.ward ||
      (nextDistrict && nextDistrict === savedPrefs?.district ? savedPrefs?.ward || "" : "");
    const nextStreet = parsedAddr.street || savedPrefs?.address || "";

    setFormData((prev) => {
      const dirty = dirtyFieldsRef.current;
      return {
        ...prev,
        fullName: dirty.has("fullName")
          ? prev.fullName
          : profileData.fullname || prev.fullName || "",
        email: dirty.has("email")
          ? prev.email
          : profileData.email || prev.email || "",
        phone: dirty.has("phone")
          ? prev.phone
          : profileData.phone || prev.phone || "",
        address: dirty.has("address")
          ? prev.address
          : nextStreet || prev.address || "",
        province: dirty.has("province")
          ? prev.province
          : nextProvince || prev.province || "",
        district: dirty.has("district")
          ? prev.district
          : nextDistrict || prev.district || "",
        ward: dirty.has("ward")
          ? prev.ward
          : nextWard || prev.ward || "",
        note: dirty.has("note")
          ? prev.note
          : savedPrefs?.note || prev.note || "",
      };
    });
    setProfileSynced(true);
  };

  // Pre-fill immediately from cached user AND fetch latest profile from Backend (/accounts/me)
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    const cachedUser = user || authApi.getUserData();
    if (cachedUser) {
      applyProfileToForm(cachedUser);
    }

    const fetchLatestProfile = async () => {
      try {
        const res = await axiosClient.get("/accounts/me");
        if (!active || !res?.data || typeof res.data !== "object") return;
        const fresh = res.data;
        authApi.updateStoredUser({
          fullname: fresh.fullname,
          email: fresh.email,
          phone: fresh.phone,
          address: fresh.address,
          birthday: fresh.birthday,
          gender: fresh.gender,
          image: fresh.image,
          hasPassword: fresh.hasPassword !== false,
        });
        applyProfileToForm(fresh);
      } catch {
        // Fallback already applied from cachedUser
      }
    };

    fetchLatestProfile();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);

  const provinces = useMemo(() => Object.keys(VIETNAM_LOCATIONS), []);
  const districts = useMemo(
    () =>
      formData.province && VIETNAM_LOCATIONS[formData.province]
        ? Object.keys(VIETNAM_LOCATIONS[formData.province])
        : [],
    [formData.province]
  );
  const wards = useMemo(
    () =>
      formData.province &&
      formData.district &&
      VIETNAM_LOCATIONS[formData.province]?.[formData.district]
        ? VIETNAM_LOCATIONS[formData.province][formData.district]
        : [],
    [formData.province, formData.district]
  );

  const validateField = (name, value) => {
    const trimmed = String(value || "").trim();
    switch (name) {
      case "fullName":
        if (!trimmed) return "Vui lòng nhập họ và tên người nhận.";
        if (trimmed.length < 2) return "Họ và tên quá ngắn.";
        return "";
      case "email":
        if (!trimmed) return "Vui lòng nhập địa chỉ email.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed))
          return "Địa chỉ email không đúng định dạng.";
        return "";
      case "phone": {
        const digits = trimmed.replace(/[\s\-().]/g, "");
        if (!digits) return "Vui lòng nhập số điện thoại liên hệ.";
        if (!/^0[0-9]{9,10}$/.test(digits))
          return "Số điện thoại phải bắt đầu bằng 0 và gồm 10–11 chữ số.";
        return "";
      }
      case "address":
        if (!trimmed) return "Vui lòng nhập số nhà, tên đường.";
        return "";
      case "province":
        if (!trimmed) return "Vui lòng chọn Tỉnh / Thành phố.";
        return "";
      case "district":
        if (!trimmed) return "Vui lòng chọn Quận / Huyện.";
        return "";
      case "ward":
        if (!trimmed) return "Vui lòng chọn Phường / Xã.";
        return "";
      default:
        return "";
    }
  };

  const handleFieldChange = (name, value) => {
    dirtyFieldsRef.current.add(name);
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "province") {
        dirtyFieldsRef.current.add("district");
        dirtyFieldsRef.current.add("ward");
        next.district = "";
        next.ward = "";
      } else if (name === "district") {
        dirtyFieldsRef.current.add("ward");
        next.ward = "";
      }
      return next;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleFieldBlur = (name) => {
    const msg = validateField(name, formData[name]);
    if (msg) {
      setErrors((prev) => ({ ...prev, [name]: msg }));
    }
  };

  const validateAll = () => {
    const requiredFields = [
      "fullName",
      "email",
      "phone",
      "address",
      "province",
      "district",
      "ward",
    ];
    const nextErrors = {};
    requiredFields.forEach((field) => {
      const err = validateField(field, formData[field]);
      if (err) nextErrors[field] = err;
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!validateAll()) {
      requestAnimationFrame(() => errorSummaryRef.current?.focus());
      return;
    }

    if (!isAuthenticated) {
      navigate(ROUTES.AUTH.LOGIN, { state: { from: ROUTES.USER.CHECKOUT } });
      return;
    }

    setSubmitting(true);
    try {
      const chosenPayment = PAYMENT_OPTIONS.find(
        (p) => p.value === formData.paymentMethod
      );
      const response = await submitOrder(
        {
          ...formData,
          phone: formData.phone.replace(/[\s\-().]/g, ""),
          paymentMethodLabel: chosenPayment?.label || formData.paymentMethod,
        },
        idempotencyKeyRef.current
      );
      if (user?.id) {
        saveShippingPrefs(user.id, {
          province: formData.province,
          district: formData.district,
          ward: formData.ward,
          address: formData.address,
          note: formData.note,
        });
      }
      setCreatedOrder(response);
      // Generate fresh idempotency key for any subsequent order
      idempotencyKeyRef.current = generateIdempotencyKey();
    } catch (err) {
      const serverMsg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        err?.message ||
        "Không thể hoàn tất đặt hàng lúc này. Vui lòng thử lại an toàn.";
      setSubmitError(serverMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // While redirecting unauthenticated user to Login
  if (!isAuthenticated) {
    return <LoadingState fullPage label="Đang chuyển hướng đến trang đăng nhập..." />;
  }

  // Order Confirmation State
  if (createdOrder) {
    const orderCode =
      createdOrder.invoiceId ||
      (createdOrder.id ? `#${createdOrder.id}` : "Đã ghi nhận");
    const serverTotal = createdOrder.totalAmount ?? cartTotals.total;

    return (
      <div className="bg-canvas min-h-[70dvh] py-12 sm:py-16">
        <div className="ss-container-narrow max-w-xl">
          <div className="bg-surface border border-line rounded-lg p-6 sm:p-10 text-center shadow-ss-sm">
            <div className="w-14 h-14 mx-auto rounded-full bg-[var(--ss-success-bg)] text-[var(--ss-success)] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--ss-success)] font-semibold">
              Đặt hàng thành công
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink mt-1.5">
              Cảm ơn bạn đã đặt hàng tại StyleStore
            </h1>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              Đơn hàng của bạn đã được hệ thống ghi nhận và đang chờ xác nhận xuất kho.
              {formData.email && (
                <>
                  {" "}Email xác nhận chi tiết đã được gửi tới{" "}
                  <strong className="text-ink">{formData.email}</strong>.
                </>
              )}
            </p>

            <dl className="mt-6 p-4 rounded-md bg-canvas border border-line-subtle text-sm flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">Mã đơn hàng</dt>
                <dd className="font-mono font-bold text-ink m-0">{orderCode}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">Tổng thanh toán</dt>
                <dd className="font-mono font-bold text-accent m-0 tabular-nums">
                  {formatVND(serverTotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">Dự kiến giao hàng</dt>
                <dd className="font-medium text-ink m-0">2 – 4 ngày làm việc</dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7">
              <Button
                variant="primary"
                fullWidth
                onClick={() => navigate(ROUTES.USER.ORDERS)}
              >
                Theo dõi đơn hàng
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate("/products")}
              >
                Tiếp tục mua sắm
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Empty cart guard
  if (itemsToOrder.length === 0) {
    return (
      <div className="ss-container py-16">
        <EmptyState
          title="Chưa có sản phẩm nào để thanh toán"
          description="Hãy chọn sản phẩm từ giỏ hàng trước khi tiến hành thanh toán."
          action={
            <Button variant="primary" onClick={() => navigate("/products")}>
              Khám phá sản phẩm
            </Button>
          }
        />
      </div>
    );
  }

  const errorEntries = Object.entries(errors).filter(([, msg]) => Boolean(msg));

  return (
    <div className="bg-canvas min-h-[75dvh] pb-16">
      {/* Header & Step Progress */}
      <div className="bg-surface border-b border-line">
        <div className="ss-container py-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Giỏ hàng", to: ROUTES.USER.CART },
              { label: "Thanh toán" },
            ]}
            className="pt-0 pb-2"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink">
              Thanh toán an toàn
            </h1>
            <ol className="flex items-center gap-2 text-xs font-medium">
              <li className="text-ink-muted">1. Giỏ hàng</li>
              <li aria-hidden="true" className="text-line-strong">/</li>
              <li className="font-bold text-ink">2. Giao hàng & Thanh toán</li>
              <li aria-hidden="true" className="text-line-strong">/</li>
              <li className="text-ink-muted">3. Hoàn tất</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="ss-container pt-8">
        {/* Focusable Error Summary (WCAG 2.2 AA) */}
        {errorEntries.length > 0 && (
          <div
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            className="mb-6 p-4 rounded-md bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] outline-none"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--ss-danger)] mb-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Vui lòng kiểm tra lại {errorEntries.length} thông tin bên dưới:</span>
            </div>
            <ul className="list-disc pl-5 text-xs text-ink flex flex-col gap-1">
              {errorEntries.map(([field, msg]) => (
                <li key={field}>
                  <a href={`#checkout-${field}`} className="underline hover:text-[var(--ss-danger)]">
                    {msg}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Server Submission Failure Banner with Safe Retry */}
        {submitError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-md bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-[var(--ss-danger)]">
              <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">Đặt hàng chưa thể hoàn tất</p>
                <p className="text-xs text-ink-secondary mt-0.5">{submitError}</p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePlaceOrder}
              loading={submitting}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Thử lại an toàn
            </Button>
          </div>
        )}

        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left: Shipping & Payment Form */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Shipping Info */}
            <section className="p-5 sm:p-7 rounded-md bg-surface border border-line flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-display font-bold text-ink">
                  1. Thông tin giao hàng
                </h2>
                {profileSynced && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ss-success)] bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] px-2.5 py-1 rounded-full">
                    <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Đã tự động điền từ hồ sơ mới nhất</span>
                  </span>
                )}
              </div>

              <Input
                id="checkout-fullName"
                label="Họ và tên người nhận"
                required
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                value={formData.fullName}
                error={errors.fullName}
                onChange={(e) => handleFieldChange("fullName", e.target.value)}
                onBlur={() => handleFieldBlur("fullName")}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="checkout-email"
                  label="Email nhận xác nhận"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="ban@email.com"
                  value={formData.email}
                  error={errors.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  onBlur={() => handleFieldBlur("email")}
                />
                <Input
                  id="checkout-phone"
                  label="Số điện thoại"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="0901 234 567"
                  value={formData.phone}
                  error={errors.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  onBlur={() => handleFieldBlur("phone")}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  id="checkout-province"
                  label="Tỉnh / Thành phố"
                  required
                  placeholder="Chọn Tỉnh/Thành"
                  options={provinces}
                  value={formData.province}
                  error={errors.province}
                  onChange={(e) => handleFieldChange("province", e.target.value)}
                  onBlur={() => handleFieldBlur("province")}
                />
                <Select
                  id="checkout-district"
                  label="Quận / Huyện"
                  required
                  disabled={!formData.province}
                  placeholder="Chọn Quận/Huyện"
                  options={districts}
                  value={formData.district}
                  error={errors.district}
                  onChange={(e) => handleFieldChange("district", e.target.value)}
                  onBlur={() => handleFieldBlur("district")}
                />
                <Select
                  id="checkout-ward"
                  label="Phường / Xã"
                  required
                  disabled={!formData.district}
                  placeholder="Chọn Phường/Xã"
                  options={wards}
                  value={formData.ward}
                  error={errors.ward}
                  onChange={(e) => handleFieldChange("ward", e.target.value)}
                  onBlur={() => handleFieldBlur("ward")}
                />
              </div>

              <Input
                id="checkout-address"
                label="Địa chỉ cụ thể"
                required
                autoComplete="street-address"
                placeholder="Số nhà, tên đường, tòa nhà..."
                value={formData.address}
                error={errors.address}
                onChange={(e) => handleFieldChange("address", e.target.value)}
                onBlur={() => handleFieldBlur("address")}
              />

              <TextArea
                id="checkout-note"
                label="Ghi chú giao hàng (tùy chọn)"
                rows={2}
                placeholder="Ví dụ: Giao giờ hành chính, gọi trước 15 phút..."
                value={formData.note}
                onChange={(e) => handleFieldChange("note", e.target.value)}
              />
            </section>

            {/* Shipping Method */}
            <section className="p-5 sm:p-7 rounded-md bg-surface border border-line flex flex-col gap-4">
              <h2 className="text-lg font-display font-bold text-ink">
                2. Phương thức vận chuyển
              </h2>
              <RadioGroup
                name="shippingMethod"
                value={formData.shippingMethod}
                onChange={(val) => handleFieldChange("shippingMethod", val)}
                options={[
                  {
                    value: "standard",
                    label: "Giao hàng tiêu chuẩn toàn quốc",
                    description: "Dự kiến nhận hàng trong 2 – 4 ngày làm việc.",
                    icon: <Truck className="w-4 h-4" />,
                    badge:
                      cartTotals.shippingFee === 0
                        ? "Miễn phí"
                        : formatVND(cartTotals.shippingFee),
                  },
                ]}
              />
            </section>

            {/* Payment Method */}
            <section className="p-5 sm:p-7 rounded-md bg-surface border border-line flex flex-col gap-4">
              <h2 className="text-lg font-display font-bold text-ink">
                3. Phương thức thanh toán
              </h2>
              <RadioGroup
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={(val) => handleFieldChange("paymentMethod", val)}
                options={PAYMENT_OPTIONS}
              />
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-[112px] p-5 sm:p-6 rounded-md bg-surface border border-line flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-bold text-ink">
                Đơn hàng ({itemsToOrder.length} sản phẩm)
              </h2>
              <Link
                to={ROUTES.USER.CART}
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink-secondary hover:text-ink"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Sửa giỏ hàng
              </Link>
            </div>

            <ul className="divide-y divide-line-subtle max-h-[300px] overflow-y-auto pr-1">
              {itemsToOrder.map((item) => (
                <li key={item.cartKey} className="py-3 first:pt-0 flex items-center gap-3">
                  <div className="relative w-14 h-16 rounded-xs overflow-hidden bg-surface-subtle border border-line-subtle shrink-0">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-bl-xs bg-brand text-ink-inverse text-[10px] font-mono font-bold inline-flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink line-clamp-1">
                      {item.name}
                    </p>
                    <p className="text-xs text-ink-muted font-mono">
                      Size {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-mono font-bold text-ink tabular-nums shrink-0">
                    {formatVND(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Inline Voucher */}
            <div className="pt-4 border-t border-line-subtle">
              {appliedCoupon ? (
                <div className="flex items-center justify-between px-3 py-2 rounded-xs bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--ss-success)]">
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    {appliedCoupon.code} (-{appliedCoupon.percent}%)
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label="Gỡ mã ưu đãi"
                    className="text-ink-secondary hover:text-ink bg-transparent border-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Mã giảm giá (VD: SPORT10)"
                    aria-label="Mã giảm giá"
                    className="flex-1 min-w-0 min-h-[40px] px-3 text-xs bg-canvas border border-line rounded-sm uppercase font-mono placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-brand focus:bg-surface"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const res = applyCoupon(couponInput);
                      if (res?.ok) setCouponInput("");
                    }}
                  >
                    Áp dụng
                  </Button>
                </div>
              )}
            </div>

            {/* Totals */}
            <dl className="flex flex-col gap-2 text-sm pt-4 border-t border-line-subtle">
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">Tạm tính</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums m-0">
                  {formatVND(cartTotals.subtotal)}
                </dd>
              </div>
              {cartTotals.discountAmount > 0 && (
                <div className="flex items-center justify-between text-[var(--ss-success)]">
                  <dt>Giảm giá ({cartTotals.discountPercent}%)</dt>
                  <dd className="font-mono font-semibold tabular-nums m-0">
                    -{formatVND(cartTotals.discountAmount)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-ink-secondary">Phí vận chuyển</dt>
                <dd className="font-mono font-semibold text-ink tabular-nums m-0">
                  {cartTotals.shippingFee === 0
                    ? "Miễn phí"
                    : formatVND(cartTotals.shippingFee)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between pt-3 mt-1 border-t border-line">
                <dt className="font-display font-bold text-ink">Tổng thanh toán</dt>
                <dd className="text-xl font-mono font-extrabold text-accent tabular-nums m-0">
                  {formatVND(cartTotals.total)}
                </dd>
              </div>
            </dl>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              fullWidth
              loading={submitting}
            >
              {submitting ? "Đang xác nhận đơn hàng..." : "Xác nhận đặt hàng"}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--ss-success)] shrink-0" aria-hidden="true" />
              <span>Chống trùng lặp đơn hàng & xác thực tồn kho thời gian thực</span>
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
