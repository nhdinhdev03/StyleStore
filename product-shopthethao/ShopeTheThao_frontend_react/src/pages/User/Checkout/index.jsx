import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  AlertCircle,
  Banknote,
  QrCode,
  ShieldCheck,
  ArrowLeft,
  Tag,
  X,
  Truck,
  RefreshCw,
  UserCheck,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import { useShop, formatVND, formatVoucherShort } from "context/ShopContext";
import { useAuth } from "hooks/useAuth";
import authApi from "api/Admin/Auth/auth";
import axiosClient from "api/global/axiosClient";
import locationApi from "api/service/locationApi";
import paymentApi from "api/service/paymentApi";
import { toast } from "components/ui/Toast";
import { ROUTES } from "constants/routeConstants";
import {
  cleanAddressStreet,
  formatVietnamAddress,
  isPlaceholderAddressPart,
} from "constants/vietnamLocations";
import {
  Breadcrumb,
  Button,
  Input,
  TextArea,
  Checkbox,
  RadioGroup,
  ProductImage,
  EmptyState,
  LoadingState,
  VietnamAddressPicker,
} from "components/ui";

const DEFAULT_PAYMENT_OPTIONS = [
  {
    value: "cod",
    label: "Thanh toán khi nhận hàng (COD)",
    description: "Kiểm tra gói hàng và thanh toán tiền mặt trực tiếp cho đơn vị vận chuyển.",
    icon: <Banknote className="w-4 h-4" />,
    enabled: true,
  },
];

const generateIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ss-ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const getShippingPrefsKey = (userId) =>
  userId ? `ss_checkout_shipping_v2_${userId}` : null;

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
    removeFromCart,
    revalidateAppliedCoupon,
    submitOrder,
  } = useShop();

  const itemsToOrder =
    selectedCartItems.length > 0 ? selectedCartItems : cartItems;

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    provinceCode: "",
    province: "",
    wardCode: "",
    ward: "",
    postalCode: "",
    note: "",
    shippingMethod: "standard",
    paymentMethod: "cod",
  });

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [saveAsDefaultAddress, setSaveAsDefaultAddress] = useState(false);

  const [errors, setErrors] = useState({});
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleApplyVoucher = async (rawCode) => {
    setCouponError("");
    setApplyingCoupon(true);
    try {
      const res = await applyCoupon(rawCode);
      if (res?.ok) {
        setCouponInput("");
      } else if (res?.message) {
        setCouponError(res.message);
      }
    } finally {
      setApplyingCoupon(false);
    }
  };
  const [submitError, setSubmitError] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [profileSynced, setProfileSynced] = useState(false);
  const [paymentOptions, setPaymentOptions] = useState(DEFAULT_PAYMENT_OPTIONS);
  const [paymentConfigMeta, setPaymentConfigMeta] = useState(null);

  useEffect(() => {
    let active = true;
    paymentApi
      .getConfig()
      .then((cfg) => {
        if (!active || !cfg || !Array.isArray(cfg.methods)) return;
        setPaymentConfigMeta(cfg);
        const mapped = cfg.methods.map((m) => {
          const isCod = m.code === "cod";
          const icon = isCod ? (
            <Banknote className="w-4 h-4" />
          ) : (
            <QrCode className="w-4 h-4" />
          );
          const badge = !m.enabled
            ? "Chưa bật"
            : m.sandbox
              ? "Sandbox"
              : !isCod
                ? "Ưu tiên"
                : null;
          return {
            value: m.code,
            label: m.label,
            description: m.enabled ? m.description : (m.unavailableReason || m.description),
            icon,
            badge,
            disabled: !m.enabled,
          };
        });
        setPaymentOptions(mapped);
        setFormData((prev) => {
          if (userPickedPaymentRef.current) {
            const picked = mapped.find((opt) => opt.value === prev.paymentMethod && !opt.disabled);
            if (picked) return prev;
          }
          // Default to the first enabled method (Ngân hàng / VietQR / Thẻ prioritized -> COD)
          const firstEnabled = mapped.find((opt) => !opt.disabled);
          return { ...prev, paymentMethod: firstEnabled?.value || "cod" };
        });
      })
      .catch(() => {
        // Safe fallback: keep COD available even if payment config call fails transiently
        if (active) setPaymentOptions(DEFAULT_PAYMENT_OPTIONS);
      });
    return () => {
      active = false;
    };
  }, []);

  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const errorSummaryRef = useRef(null);
  const dirtyFieldsRef = useRef(new Set());
  const redirectedRef = useRef(false);
  const userPickedPaymentRef = useRef(false);

  // Always jump cleanly to the top when order confirmation screen renders
  useEffect(() => {
    if (!createdOrder) return;
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    const frame = requestAnimationFrame(() => {
      if (window.scrollY > 4) {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
    return () => cancelAnimationFrame(frame);
  }, [createdOrder]);

  // Automatically re-validate applied voucher for the signed-in account (blocks already-used codes)
  useEffect(() => {
    if (!isAuthenticated || !user?.id || !appliedCoupon?.code) return;
    let active = true;
    revalidateAppliedCoupon().then((res) => {
      if (active && res && !res.ok && res.message) {
        setCouponError(res.message);
        toast.error("Không thể sử dụng mã giảm giá", res.message);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id, appliedCoupon?.code]);

  // Automatically redirect to Login if user is not authenticated
  useEffect(() => {
    if (!isAuthenticated && !redirectedRef.current) {
      redirectedRef.current = true;
      const returnPath =
        `${location.pathname}${location.search || ""}` || ROUTES.USER.CHECKOUT;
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

  const applySavedAddressToForm = (addr, profileFallback = null, force = false) => {
    const dirty = dirtyFieldsRef.current;
    const cleanProvince = isPlaceholderAddressPart(addr?.province)
      ? ""
      : addr?.province || "";
    const cleanWard = isPlaceholderAddressPart(addr?.ward)
      ? ""
      : addr?.ward || "";
    const cleanStreet = cleanAddressStreet(addr?.street || "");

    setFormData((prev) => ({
      ...prev,
      fullName:
        !force && dirty.has("fullName")
          ? prev.fullName
          : addr?.recipientName || profileFallback?.fullname || prev.fullName || "",
      email:
        !force && dirty.has("email")
          ? prev.email
          : profileFallback?.email || prev.email || "",
      phone:
        !force && dirty.has("phone")
          ? prev.phone
          : addr?.phone || profileFallback?.phone || prev.phone || "",
      provinceCode:
        !force && dirty.has("province")
          ? prev.provinceCode
          : cleanProvince
            ? addr?.provinceCode || ""
            : "",
      province:
        !force && dirty.has("province")
          ? prev.province
          : cleanProvince,
      wardCode:
        !force && dirty.has("ward")
          ? prev.wardCode
          : cleanWard
            ? addr?.wardCode || ""
            : "",
      ward:
        !force && dirty.has("ward")
          ? prev.ward
          : cleanWard,
      postalCode:
        !force && dirty.has("ward")
          ? prev.postalCode
          : addr?.postalCode || "",
      address:
        !force && dirty.has("address")
          ? prev.address
          : cleanStreet,
    }));
  };

  // Pre-fill immediately from cached user AND fetch latest profile + saved addresses from Backend
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    const cachedUser = user || authApi.getUser();
    if (cachedUser) {
      const savedPrefs = readShippingPrefs(cachedUser.id);
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || cachedUser.fullname || "",
        email: prev.email || cachedUser.email || "",
        phone: prev.phone || cachedUser.phone || "",
        provinceCode: prev.provinceCode || savedPrefs?.provinceCode || "",
        province: prev.province || savedPrefs?.province || "",
        wardCode: prev.wardCode || savedPrefs?.wardCode || "",
        ward: prev.ward || savedPrefs?.ward || "",
        postalCode: prev.postalCode || savedPrefs?.postalCode || "",
        address: prev.address || cleanAddressStreet(savedPrefs?.address || ""),
        note: prev.note || savedPrefs?.note || "",
      }));
    }

    const hydrateCheckout = async () => {
      const [freshProfile, addrList] = await Promise.all([
        axiosClient
          .get("/accounts/me")
          .then((res) => (res?.data && typeof res.data === "object" ? res.data : null))
          .catch(() => null),
        locationApi.getMyAddresses().catch(() => null),
      ]);

      if (!active) return;

      if (freshProfile) {
        authApi.updateStoredUser({
          fullname: freshProfile.fullname,
          email: freshProfile.email,
          phone: freshProfile.phone,
          address: freshProfile.address,
          birthday: freshProfile.birthday,
          gender: freshProfile.gender,
          image: freshProfile.image,
          hasPassword: freshProfile.hasPassword !== false,
        });
      }

      const effectiveProfile = freshProfile || cachedUser;
      const list = Array.isArray(addrList) ? addrList : [];
      setSavedAddresses(list);

      if (list.length > 0) {
        const defaultAddr = list.find((a) => a.isDefault) || list[0];
        setSelectedAddressId(defaultAddr.id);
        applySavedAddressToForm(defaultAddr, effectiveProfile, false);
        const isIncomplete =
          defaultAddr.needsLocationUpdate ||
          isPlaceholderAddressPart(defaultAddr.province) ||
          isPlaceholderAddressPart(defaultAddr.ward);
        setSaveAsDefaultAddress(isIncomplete);
      } else if (effectiveProfile) {
        const savedPrefs = readShippingPrefs(effectiveProfile.id);
        setFormData((prev) => {
          const dirty = dirtyFieldsRef.current;
          return {
            ...prev,
            fullName: dirty.has("fullName")
              ? prev.fullName
              : effectiveProfile.fullname || prev.fullName || "",
            email: dirty.has("email")
              ? prev.email
              : effectiveProfile.email || prev.email || "",
            phone: dirty.has("phone")
              ? prev.phone
              : effectiveProfile.phone || prev.phone || "",
            provinceCode: dirty.has("province")
              ? prev.provinceCode
              : savedPrefs?.provinceCode || prev.provinceCode || "",
            province: dirty.has("province")
              ? prev.province
              : savedPrefs?.province || prev.province || "",
            wardCode: dirty.has("ward")
              ? prev.wardCode
              : savedPrefs?.wardCode || prev.wardCode || "",
            ward: dirty.has("ward")
              ? prev.ward
              : savedPrefs?.ward || prev.ward || "",
            postalCode: dirty.has("ward")
              ? prev.postalCode
              : savedPrefs?.postalCode || prev.postalCode || "",
            address: dirty.has("address")
              ? prev.address
              : cleanAddressStreet(savedPrefs?.address || effectiveProfile.address || prev.address),
          };
        });
        setSaveAsDefaultAddress(true);
      }

      if (effectiveProfile) {
        setProfileSynced(true);
      }
    };

    hydrateCheckout();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr.id);
    dirtyFieldsRef.current.clear();
    applySavedAddressToForm(addr, user || authApi.getUser(), true);
    const isIncomplete =
      addr.needsLocationUpdate ||
      isPlaceholderAddressPart(addr.province) ||
      isPlaceholderAddressPart(addr.ward);
    setSaveAsDefaultAddress(isIncomplete);
    setErrors({});
  };

  const handleUseNewAddress = () => {
    setSelectedAddressId("new");
    dirtyFieldsRef.current.add("province");
    dirtyFieldsRef.current.add("ward");
    dirtyFieldsRef.current.add("address");
    setFormData((prev) => ({
      ...prev,
      provinceCode: "",
      province: "",
      wardCode: "",
      ward: "",
      postalCode: "",
      address: "",
    }));
    setSaveAsDefaultAddress(true);
    setErrors({});
  };

  const validateField = (name, value, currentForm = formData) => {
    const trimmed = String(value ?? "").trim();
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
        if (!currentForm.provinceCode && !trimmed)
          return "Vui lòng chọn Tỉnh / Thành phố.";
        return "";
      case "ward":
        if (!currentForm.wardCode && !trimmed)
          return "Vui lòng chọn Phường / Xã / Đặc khu.";
        return "";
      default:
        return "";
    }
  };

  const handleFieldChange = (name, value) => {
    dirtyFieldsRef.current.add(name);
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (errors[name]) {
        setErrors((prevErr) => ({
          ...prevErr,
          [name]: validateField(name, value, next),
        }));
      }
      return next;
    });
  };

  const handleAddressLocationChange = (nextLoc) => {
    dirtyFieldsRef.current.add("province");
    dirtyFieldsRef.current.add("ward");
    dirtyFieldsRef.current.add("address");
    setFormData((prev) => {
      const next = {
        ...prev,
        provinceCode: nextLoc.provinceCode ?? "",
        province: nextLoc.province ?? "",
        wardCode: nextLoc.wardCode ?? "",
        ward: nextLoc.ward ?? "",
        postalCode: nextLoc.postalCode ?? "",
        address: nextLoc.street ?? prev.address,
      };
      setErrors((prevErr) => ({
        ...prevErr,
        province: next.province ? "" : prevErr.province,
        ward: next.ward ? "" : prevErr.ward,
        address: next.address ? "" : prevErr.address,
      }));
      return next;
    });
  };

  const handleFieldBlur = (name) => {
    const msg = validateField(name, formData[name], formData);
    if (msg) {
      setErrors((prev) => ({ ...prev, [name]: msg }));
    }
  };

  const validateAll = () => {
    const requiredFields = [
      "fullName",
      "email",
      "phone",
      "province",
      "ward",
      "address",
    ];
    const nextErrors = {};
    requiredFields.forEach((field) => {
      const err = validateField(field, formData[field], formData);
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
      requestAnimationFrame(() => {
        errorSummaryRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        errorSummaryRef.current?.focus?.({ preventScroll: true });
      });
      return;
    }

    if (!isAuthenticated) {
      navigate(ROUTES.AUTH.LOGIN, { state: { from: ROUTES.USER.CHECKOUT } });
      return;
    }

    setSubmitting(true);
    try {
      const cleanPhone = formData.phone.replace(/[\s\-().]/g, "");
      const cleanStreet = cleanAddressStreet(formData.address);
      const chosenPayment = paymentOptions.find(
        (p) => p.value === formData.paymentMethod
      );

      // Persist clean address to Account_Addresses if user opted in
      if (saveAsDefaultAddress) {
        const addrPayload = {
          recipientName: formData.fullName.trim(),
          phone: cleanPhone,
          provinceCode: formData.provinceCode || null,
          province: formData.province.trim(),
          wardCode: formData.wardCode || null,
          ward: formData.ward.trim(),
          postalCode: formData.postalCode || null,
          street: cleanStreet,
          isDefault: true,
        };
        try {
          if (selectedAddressId && selectedAddressId !== "new") {
            await locationApi.updateMyAddress(selectedAddressId, addrPayload);
          } else {
            await locationApi.createMyAddress(addrPayload);
          }
          authApi.updateStoredUser({
            address: formatVietnamAddress({
              street: cleanStreet,
              ward: formData.ward,
              province: formData.province,
            }),
          });
        } catch {
          // Non-blocking: never prevent checkout order submission if address-book save fails
        }
      }

      const response = await submitOrder(
        {
          ...formData,
          address: cleanStreet,
          phone: cleanPhone,
          paymentMethodLabel: chosenPayment?.label || formData.paymentMethod,
        },
        idempotencyKeyRef.current
      );

      if (user?.id) {
        saveShippingPrefs(user.id, {
          provinceCode: formData.provinceCode,
          province: formData.province,
          wardCode: formData.wardCode,
          ward: formData.ward,
          postalCode: formData.postalCode,
          address: cleanStreet,
          note: formData.note,
        });
      }
      // Generate fresh idempotency key for any subsequent order
      idempotencyKeyRef.current = generateIdempotencyKey();

      // Redirect online payment orders straight to server-authoritative Payment Page (VietQR / Status)
      const createdPayMethod = String(response?.paymentMethod || "").toUpperCase();
      if (createdPayMethod && createdPayMethod !== "COD" && response?.id) {
        navigate(ROUTES.USER.PAYMENT(response.id), { replace: true });
        return;
      }

      setCreatedOrder(response);
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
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
    return (
      <LoadingState
        fullPage
        label="Đang chuyển hướng đến trang đăng nhập..."
      />
    );
  }

  // Order Confirmation State
  if (createdOrder) {
    const orderCode =
      createdOrder.invoiceId ||
      (createdOrder.id ? `#${createdOrder.id}` : "Đã ghi nhận");
    const serverTotal = createdOrder.totalAmount ?? cartTotals.total;
    const confirmedAddress =
      createdOrder.address ||
      formatVietnamAddress({
        street: formData.address,
        ward: formData.ward,
        province: formData.province,
      });

    return (
      <div className="bg-white min-h-[70dvh] py-8 sm:py-14">
        <div className="ss-container-narrow max-w-xl px-4 sm:px-6">
          <div className="bg-white border border-[#0A0A0A] p-6 sm:p-10 text-center">
            <div className="w-12 h-12 mx-auto rounded-[2px] bg-[#0A0A0A] text-white flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-[12.5px] font-mono uppercase tracking-[0.18em] text-[#15803D] font-bold m-0">
              Đặt hàng thành công
            </p>
            <h1 className="ss-athletic-heading text-2xl sm:text-4xl font-extrabold text-[#0A0A0A] mt-2 leading-none m-0">
              Cảm Ơn Bạn Đã Đặt Hàng
            </h1>
            <p className="text-xs sm:text-sm text-ink-secondary mt-2 leading-relaxed">
              Đơn hàng của bạn đã được hệ thống ghi nhận và đang chờ xác nhận xuất kho.
              {formData.email && (
                <>
                  {" "}
                  Email xác nhận chi tiết đã được gửi tới{" "}
                  <strong className="text-ink">{formData.email}</strong>.
                </>
              )}
            </p>

            <dl className="mt-6 p-4 rounded-md bg-canvas border border-line-subtle text-sm flex flex-col gap-2.5 text-left">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-secondary shrink-0">Mã đơn hàng</dt>
                <dd className="font-mono font-bold text-ink m-0">{orderCode}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-secondary shrink-0">Giao tới</dt>
                <dd className="font-medium text-ink m-0 text-right break-words min-w-0">
                  {confirmedAddress}
                </dd>
              </div>
              {Number(createdOrder.discountAmount || 0) > 0 && (
                <div className="flex items-center justify-between gap-3 text-[var(--ss-success)]">
                  <dt className="shrink-0">
                    Ưu đãi{createdOrder.voucherCode ? ` (${createdOrder.voucherCode})` : ""}
                  </dt>
                  <dd className="font-mono font-bold m-0 tabular-nums">
                    -{formatVND(createdOrder.discountAmount)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-secondary shrink-0">Tổng thanh toán</dt>
                <dd className="font-mono font-bold text-accent m-0 tabular-nums">
                  {formatVND(serverTotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-secondary shrink-0">Dự kiến giao hàng</dt>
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
    <div className="bg-white min-h-[75dvh] pb-28 lg:pb-16">
      {/* Header & Step Progress */}
      <div className="bg-[#0A0A0A] text-white border-b border-white/10">
        <div className="ss-container py-6 sm:py-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Giỏ hàng", to: ROUTES.USER.CART },
              { label: "Thanh toán" },
            ]}
            className="pt-0 pb-3 [&_a]:!text-white/60 [&_a:hover]:!text-white [&_span]:!text-white [&_svg]:!text-white/40"
          />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="ss-athletic-heading text-[2rem] sm:text-[2.75rem] font-extrabold text-white leading-none m-0">
                Thanh Toán An Toàn
              </h1>
              <p className="text-[13px] text-white/70 mt-2 m-0">
                Kiểm tra thông tin giao hàng và hoàn tất đặt hàng nhanh chóng
              </p>
            </div>

            <ol className="grid grid-cols-3 border border-white/15 bg-white/[0.04] divide-x divide-white/10 rounded-[2px] w-full lg:w-auto lg:min-w-[380px]">
              <li className="min-w-0">
                <Link
                  to={ROUTES.USER.CART}
                  className="flex items-center justify-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-1.5 sm:px-3.5 py-2.5 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-semibold text-white/85 hover:bg-white/[0.06] transition-colors whitespace-nowrap truncate no-underline"
                >
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white text-[#0A0A0A] inline-flex items-center justify-center text-[10px] sm:text-[11px] font-extrabold shrink-0">
                    ✓
                  </span>
                  <span className="truncate">Giỏ hàng</span>
                </Link>
              </li>
              <li
                aria-current="step"
                className="min-w-0 flex items-center justify-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-1.5 sm:px-3.5 py-2.5 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-bold text-white bg-white/[0.08] whitespace-nowrap"
              >
                <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#C8102E] text-white inline-flex items-center justify-center text-[10px] sm:text-[11px] font-mono font-bold shrink-0">
                  2
                </span>
                <span className="truncate">Thanh toán</span>
              </li>
              <li className="min-w-0 flex items-center justify-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-1.5 sm:px-3.5 py-2.5 text-[10.5px] min-[380px]:text-[11.5px] sm:text-xs font-medium text-white/55 whitespace-nowrap">
                <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-white/30 text-white/60 inline-flex items-center justify-center text-[10px] sm:text-[11px] font-mono font-bold shrink-0">
                  3
                </span>
                <span className="truncate">Hoàn tất</span>
              </li>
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
                  <a
                    href={`#checkout-${field}`}
                    className="font-medium hover:text-[var(--ss-danger)] no-underline"
                  >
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
          id="checkout-form"
          onSubmit={handlePlaceOrder}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
        >
          {/* Left: Shipping & Payment Form */}
          <div className="lg:col-span-7 flex flex-col gap-5 sm:gap-6">
            {/* Shipping Info */}
            <section className="p-5 sm:p-7 bg-white border border-[#E5E5E5] flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E5E5]">
                <h2 className="ss-athletic-heading text-xl font-extrabold text-[#0A0A0A] m-0 leading-none">
                  1. Thông Tin Giao Hàng
                </h2>
                {profileSynced && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ss-success)] bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] px-2.5 py-1 rounded-full">
                    <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Đã tự động điền từ hồ sơ mới nhất</span>
                  </span>
                )}
              </div>

              {/* Saved Address Book Switcher */}
              {savedAddresses.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                      Chọn nhanh từ sổ địa chỉ
                    </span>
                    <Link
                      to={ROUTES.USER.PROFILE}
                      className="text-xs font-semibold text-[#0A0A0A] hover:text-[#525252] no-underline transition-colors"
                    >
                      Quản lý sổ địa chỉ
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      const formatted = formatVietnamAddress({
                        street: addr.street,
                        ward: addr.ward,
                        province: addr.province,
                      });
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleSelectSavedAddress(addr)}
                          className={[
                            "p-3 rounded-sm border text-left transition-all cursor-pointer flex flex-col gap-1",
                            active
                              ? "border-brand bg-brand-soft/60 ring-1 ring-brand/20"
                              : "border-line bg-canvas/60 hover:border-line-strong hover:bg-surface",
                          ].join(" ")}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-ink truncate">
                              {addr.recipientName}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[11.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--ss-success-bg)] text-[var(--ss-success)] shrink-0">
                                Mặc định
                              </span>
                            )}
                          </div>
                          <span className="text-[12.5px] font-mono text-ink-muted">
                            {addr.phone}
                          </span>
                          <span className="text-xs text-ink-secondary line-clamp-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0 text-ink-muted" aria-hidden="true" />
                            <span className="truncate">{formatted || addr.street}</span>
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleUseNewAddress}
                      className={[
                        "p-3 rounded-sm border border-dashed text-left transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-semibold min-h-[74px]",
                        selectedAddressId === "new"
                          ? "border-brand bg-brand-soft/60 text-brand"
                          : "border-line-control bg-transparent text-ink-secondary hover:border-brand hover:text-ink",
                      ].join(" ")}
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Giao tới địa chỉ mới</span>
                    </button>
                  </div>
                </div>
              )}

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

              {/* Official 2-level Vietnam Address Picker (34 Provinces -> 3,321 Wards) */}
              <VietnamAddressPicker
                idPrefix="checkout"
                value={{
                  provinceCode: formData.provinceCode,
                  province: formData.province,
                  wardCode: formData.wardCode,
                  ward: formData.ward,
                  postalCode: formData.postalCode,
                  street: formData.address,
                }}
                errors={{
                  province: errors.province,
                  ward: errors.ward,
                  address: errors.address,
                }}
                onChange={handleAddressLocationChange}
                onBlurField={handleFieldBlur}
              />

              <Checkbox
                id="checkout-save-default-address"
                label="Lưu địa chỉ này làm địa chỉ giao hàng mặc định trong hồ sơ"
                checked={saveAsDefaultAddress}
                onChange={(e) => setSaveAsDefaultAddress(e.target.checked)}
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
            <section className="p-5 sm:p-7 bg-white border border-[#E5E5E5] flex flex-col gap-4">
              <h2 className="ss-athletic-heading text-xl font-extrabold text-[#0A0A0A] m-0 leading-none">
                2. Phương Thức Vận Chuyển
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
            <section className="p-5 sm:p-7 bg-white border border-[#E5E5E5] flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="ss-athletic-heading text-xl font-extrabold text-[#0A0A0A] m-0 leading-none">
                  3. Phương Thức Thanh Toán
                </h2>
                {paymentConfigMeta?.expiryMinutes > 0 && formData.paymentMethod !== "cod" && (
                  <span className="text-[11px] font-mono font-semibold text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5">
                    Giữ đơn {paymentConfigMeta.expiryMinutes} phút
                  </span>
                )}
              </div>
              <RadioGroup
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={(val) => {
                  const found = paymentOptions.find((o) => o.value === val);
                  if (found?.disabled) return;
                  userPickedPaymentRef.current = true;
                  handleFieldChange("paymentMethod", val);
                }}
                options={paymentOptions}
              />
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-[116px] p-5 sm:p-6 bg-[#F5F5F5] border border-[#E5E5E5] flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#D4D4D4]">
              <h2 className="ss-athletic-heading text-xl font-extrabold text-[#0A0A0A] m-0 leading-none">
                Đơn Hàng ({itemsToOrder.length} SP)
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
                <li
                  key={item.cartKey}
                  className="py-3 first:pt-0 flex items-center gap-3"
                >
                  <div className="relative w-14 aspect-[4/5] rounded-none overflow-hidden bg-[#F4F2EE] shrink-0">
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#0A0A0A] text-white text-[11.5px] font-mono font-bold inline-flex items-center justify-center">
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
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-mono font-bold text-[#0A0A0A] tabular-nums whitespace-nowrap">
                      {formatVND(item.price * item.quantity)}
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => removeFromCart(item.cartKey)}
                      aria-label={`Xóa ${item.name} khỏi đơn hàng`}
                      title="Xóa sản phẩm"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-[2px] border border-[#D4D4D4] bg-white text-[#71717A] hover:text-[#C8102E] hover:border-[#C8102E] hover:bg-[#FDF2F4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Inline Voucher */}
            <div className="pt-4 border-t border-line-subtle">
              {appliedCoupon ? (
                <div className="flex flex-col gap-1.5">
                  <div
                    className={`p-3 rounded-xs border text-xs ${
                      cartTotals.couponEligible
                        ? "bg-[var(--ss-success-bg)] border-[var(--ss-success-border)]"
                        : "bg-amber-50 border-amber-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono font-bold ${
                            cartTotals.couponEligible
                              ? "text-[var(--ss-success)]"
                              : "text-amber-700"
                          }`}
                        >
                          <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {appliedCoupon.code} ({formatVoucherShort(appliedCoupon)})
                        </span>
                        <p className="text-[12.5px] text-ink-secondary truncate m-0 mt-0.5">
                          {appliedCoupon.label}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        aria-label="Gỡ mã ưu đãi"
                        className="w-8 h-8 -mt-1 -mr-1 inline-flex items-center justify-center text-ink-secondary hover:text-ink bg-transparent border-0 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    {cartTotals.couponEligible && cartTotals.discountAmount > 0 && (
                      <div className="mt-2 pt-2 border-t border-[var(--ss-success-border)]/70 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[var(--ss-success)] font-semibold">
                          <span>Giảm trực tiếp</span>
                          <span className="font-mono tabular-nums">
                            -{formatVND(cartTotals.discountAmount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-ink font-bold">
                          <span>Giá sau giảm</span>
                          <span className="font-mono text-accent tabular-nums">
                            {formatVND(cartTotals.afterDiscount)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  {!cartTotals.couponEligible && cartTotals.couponWarning && (
                    <p role="status" className="text-[12.5px] text-amber-700 m-0">
                      {cartTotals.couponWarning}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value);
                        if (couponError) setCouponError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyVoucher(couponInput);
                        }
                      }}
                      placeholder="Nhập mã voucher..."
                      aria-label="Mã giảm giá"
                      className="flex-1 min-w-0 min-h-[44px] px-3 text-base md:text-xs bg-white border border-[#D4D4D4] rounded-[2px] uppercase font-mono placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-[#0A0A0A] transition-colors"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      loading={applyingCoupon}
                      onClick={() => handleApplyVoucher(couponInput)}
                      className="shrink-0 !min-h-[44px]"
                    >
                      Áp dụng
                    </Button>
                  </div>
                  {couponError && (
                    <p role="alert" className="text-[12.5px] text-[var(--ss-danger)] m-0">
                      {couponError}
                    </p>
                  )}
                  <p className="text-[12.5px] text-ink-muted m-0">
                    Mỗi đơn hàng áp dụng 1 mã · Mỗi tài khoản chỉ dùng mỗi mã 1 lần.
                  </p>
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
                  <dt>
                    Giảm giá (
                    {appliedCoupon
                      ? `${appliedCoupon.code} · ${formatVoucherShort(appliedCoupon)}`
                      : `${cartTotals.discountPercent}%`}
                    )
                  </dt>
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
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              className="!rounded-[2px] !h-[52px] !bg-[#0A0A0A] !text-white hover:!bg-[#262626] uppercase tracking-[0.08em] font-bold"
            >
              {submitting ? "Đang xác nhận đơn hàng..." : "Xác nhận đặt hàng"}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-ink-muted">
              <ShieldCheck
                className="w-3.5 h-3.5 text-[var(--ss-success)] shrink-0"
                aria-hidden="true"
              />
              <span>Chống trùng lặp đơn hàng & xác thực tồn kho thời gian thực</span>
            </p>
          </aside>
        </form>
      </div>

      {/* Sticky Mobile Place-Order Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-header bg-white/95 backdrop-blur-lg border-t border-[#0A0A0A]/15 px-3 sm:px-4 pt-2.5 ss-safe-bottom">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] sm:text-[12.5px] text-[#525252] m-0 truncate">
              Tổng thanh toán ({itemsToOrder.length} SP)
            </p>
            <p className="text-[14.5px] sm:text-base font-mono font-extrabold text-[#0A0A0A] ss-price m-0 truncate">
              {formatVND(cartTotals.total)}
            </p>
          </div>
          <Button
            type="submit"
            form="checkout-form"
            variant="primary"
            size="md"
            loading={submitting}
            className="shrink-0 !min-h-[44px] !px-4 !rounded-[2px] !bg-[#0A0A0A] !text-white font-bold uppercase tracking-[0.04em] whitespace-nowrap"
          >
            {submitting ? "Đang xử lý..." : "Đặt hàng ngay"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
