import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  User,
  MapPin,
  Lock,
  Package,
  History,
  Heart,
  LogOut,
  Camera,
  Save,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Phone,
  Star,
  Mail,
  Check,
  ChevronRight,
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import axiosClient from "api/global/axiosClient";
import uploadApi from "api/service/uploadApi";
import locationApi from "api/service/locationApi";
import { useAuth } from "hooks/useAuth";
import { useShop } from "context/ShopContext";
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
  Checkbox,
  LoadingState,
  StorefrontPageSkeleton,
  Avatar,
  ConfirmDialog,
  VietnamAddressPicker,
} from "components/ui";

const EMPTY_ADDRESS_FORM = {
  id: null,
  recipientName: "",
  phone: "",
  provinceCode: "",
  province: "",
  wardCode: "",
  ward: "",
  postalCode: "",
  street: "",
  isDefault: true,
};

const UserProfile = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { wishlistCount = 0 } = useShop();

  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [profile, setProfile] = useState({
    id: "",
    fullname: "",
    email: "",
    phone: "",
    address: "",
    birthday: "",
    gender: "M",
    image: "",
    hasPassword: true,
  });

  // Address book state
  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);
  const [addressErrors, setAddressErrors] = useState({});
  const [savingAddress, setSavingAddress] = useState(false);
  const [deletingAddressId, setDeletingAddressId] = useState(null);
  const [settingDefaultId, setSettingDefaultId] = useState(null);

  const [pwdForm, setPwdForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdErrors, setPwdErrors] = useState({});
  const [changingPwd, setChangingPwd] = useState(false);

  const syncDefaultAddressToStorage = useCallback((addressList) => {
    if (!Array.isArray(addressList)) return;
    const def = addressList.find((a) => a.isDefault) || addressList[0] || null;
    const formatted = def
      ? formatVietnamAddress({
          street: def.street,
          ward: def.ward,
          province: def.province,
        })
      : "";
    setProfile((prev) => ({ ...prev, address: formatted }));
    authApi.updateStoredUser({ address: formatted });
  }, []);

  const loadAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const list = await locationApi.getMyAddresses();
      setAddresses(list);
      syncDefaultAddressToStorage(list);
      return list;
    } catch {
      return [];
    } finally {
      setAddressesLoading(false);
    }
  }, [syncDefaultAddressToStorage]);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const stored = authApi.getUser();
        const [meResult, addrList] = await Promise.all([
          axiosClient
            .get("/accounts/me")
            .then((res) => (res?.data && typeof res.data === "object" ? res.data : null))
            .catch(() => null),
          locationApi.getMyAddresses().catch(() => null),
        ]);

        if (meResult) {
          authApi.updateStoredUser({
            fullname: meResult.fullname,
            email: meResult.email,
            phone: meResult.phone,
            address: meResult.address,
            birthday: meResult.birthday,
            gender: meResult.gender,
            image: meResult.image,
            hasPassword: meResult.hasPassword !== false,
          });
        }

        const source = meResult || stored;
        if (source) {
          setProfile({
            id: source.id || "",
            fullname: source.fullname || "",
            email: source.email || "",
            phone: source.phone || "",
            address: source.address || "",
            birthday: source.birthday ? String(source.birthday).slice(0, 10) : "",
            gender: source.gender || "M",
            image: source.image || "",
            hasPassword: source.hasPassword !== false,
          });
        }

        if (Array.isArray(addrList)) {
          setAddresses(addrList);
          syncDefaultAddressToStorage(addrList);
        }
      } catch {
        message.error("Không thể tải thông tin hồ sơ.");
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, [syncDefaultAddressToStorage]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error("Chỉ hỗ trợ tệp hình ảnh (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      message.error("Ảnh đại diện phải nhỏ hơn 2MB.");
      return;
    }
    setUploadingAvatar(true);
    try {
      const uploadedName = await uploadApi.post(file);
      if (uploadedName) {
        setProfile((p) => ({ ...p, image: uploadedName }));
        message.success("Đã tải ảnh đại diện mới. Nhấn Lưu để cập nhật hồ sơ.");
      }
    } catch {
      message.error("Tải ảnh đại diện thất bại.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.fullname.trim()) {
      message.warning("Vui lòng nhập họ và tên.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        fullname: profile.fullname.trim(),
        phone: profile.phone?.trim() || null,
        birthday: profile.birthday || null,
        gender: profile.gender || "M",
        image: profile.image || null,
      };
      const res = await axiosClient.put("/accounts/me", payload);
      const updatedUser = {
        ...(authApi.getUserData() || {}),
        ...payload,
        ...(res?.data && typeof res.data === "object" ? res.data : {}),
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      window.dispatchEvent(new Event("auth-change"));
      message.success("Cập nhật hồ sơ cá nhân thành công.");
    } catch (err) {
      message.error(
        err?.response?.data?.message ||
          (typeof err?.response?.data === "string" ? err.response.data : null) ||
          "Không thể cập nhật hồ sơ lúc này."
      );
    } finally {
      setSaving(false);
    }
  };

  // Address Book Handlers
  const openAddAddressForm = () => {
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      recipientName: profile.fullname || "",
      phone: profile.phone || "",
      isDefault: addresses.length === 0,
    });
    setAddressErrors({});
    setAddressFormOpen(true);
  };

  const openEditAddressForm = (addr) => {
    const cleanProvince = isPlaceholderAddressPart(addr.province) ? "" : addr.province || "";
    const cleanWard = isPlaceholderAddressPart(addr.ward) ? "" : addr.ward || "";
    setAddressForm({
      id: addr.id,
      recipientName: addr.recipientName || profile.fullname || "",
      phone: addr.phone || profile.phone || "",
      provinceCode: addr.provinceCode || "",
      province: cleanProvince,
      wardCode: addr.wardCode || "",
      ward: cleanWard,
      postalCode: addr.postalCode || "",
      street: cleanAddressStreet(addr.street),
      isDefault: Boolean(addr.isDefault),
    });
    setAddressErrors({});
    setAddressFormOpen(true);
  };

  const validateAddressForm = (form) => {
    const errs = {};
    if (!String(form.recipientName || "").trim()) {
      errs.recipientName = "Vui lòng nhập họ và tên người nhận.";
    }
    const digits = String(form.phone || "").replace(/[\s\-().]/g, "");
    if (!digits) {
      errs.phone = "Vui lòng nhập số điện thoại nhận hàng.";
    } else if (!/^0[0-9]{9,10}$/.test(digits)) {
      errs.phone = "Số điện thoại phải bắt đầu bằng 0 và gồm 10–11 chữ số.";
    }
    if (!form.provinceCode && !String(form.province || "").trim()) {
      errs.province = "Vui lòng chọn Tỉnh / Thành phố.";
    }
    if (!form.wardCode && !String(form.ward || "").trim()) {
      errs.ward = "Vui lòng chọn Phường / Xã / Đặc khu.";
    }
    if (!String(form.street || "").trim()) {
      errs.street = "Vui lòng nhập số nhà, tên đường cụ thể.";
    }
    return errs;
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const errs = validateAddressForm(addressForm);
    setAddressErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingAddress(true);
    try {
      const payload = {
        recipientName: addressForm.recipientName.trim(),
        phone: addressForm.phone.replace(/[\s\-().]/g, ""),
        provinceCode: addressForm.provinceCode || null,
        province: addressForm.province.trim(),
        wardCode: addressForm.wardCode || null,
        ward: addressForm.ward.trim(),
        postalCode: addressForm.postalCode || null,
        street: cleanAddressStreet(addressForm.street),
        isDefault: Boolean(addressForm.isDefault),
      };

      if (addressForm.id) {
        await locationApi.updateMyAddress(addressForm.id, payload);
        message.success("Đã cập nhật địa chỉ giao hàng.");
      } else {
        await locationApi.createMyAddress(payload);
        message.success("Đã thêm địa chỉ giao hàng mới.");
      }

      await loadAddresses();
      setAddressFormOpen(false);
      setAddressForm(EMPTY_ADDRESS_FORM);
      setAddressErrors({});
    } catch (err) {
      message.error(
        err?.response?.data?.message ||
          "Không thể lưu địa chỉ giao hàng. Vui lòng kiểm tra lại."
      );
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (id) => {
    setSettingDefaultId(id);
    try {
      await locationApi.setDefaultAddress(id);
      await loadAddresses();
      message.success("Đã đặt làm địa chỉ giao hàng mặc định.");
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể thay đổi địa chỉ mặc định."
      );
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleConfirmDeleteAddress = async () => {
    if (!deletingAddressId) return;
    try {
      await locationApi.deleteMyAddress(deletingAddressId);
      await loadAddresses();
      if (addressForm.id === deletingAddressId) {
        setAddressFormOpen(false);
        setAddressForm(EMPTY_ADDRESS_FORM);
      }
      message.success("Đã xóa địa chỉ khỏi sổ địa chỉ.");
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Không thể xóa địa chỉ lúc này."
      );
    } finally {
      setDeletingAddressId(null);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (profile.hasPassword && !pwdForm.oldPassword) {
      errs.oldPassword = "Vui lòng nhập mật khẩu hiện tại.";
    }
    if (!pwdForm.newPassword || pwdForm.newPassword.length < 8) {
      errs.newPassword = "Mật khẩu mới phải có ít nhất 8 ký tự.";
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      errs.confirmPassword = "Mật khẩu xác nhận không khớp.";
    }
    setPwdErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setChangingPwd(true);
    try {
      const res = await authApi.changePassword({
        id: profile.id,
        oldPassword: profile.hasPassword ? pwdForm.oldPassword : "",
        newPassword: pwdForm.newPassword,
        confirmNewPassword: pwdForm.confirmPassword,
      });
      message.success(
        res?.message ||
          (profile.hasPassword
            ? "Đổi mật khẩu thành công."
            : "Tạo mật khẩu mới thành công!")
      );
      setProfile((p) => ({ ...p, hasPassword: true }));
      setPwdForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
      setPwdErrors({});
    } catch (err) {
      message.error(
        err?.response?.data?.message ||
          (profile.hasPassword
            ? "Đổi mật khẩu thất bại. Kiểm tra lại mật khẩu hiện tại."
            : "Không thể tạo mật khẩu lúc này.")
      );
    } finally {
      setChangingPwd(false);
    }
  };

  if (loading) return <StorefrontPageSkeleton />;

  const avatarSrc = profile.image ? uploadApi.get(profile.image) : "";
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const pwdValue = pwdForm.newPassword || "";
  const pwdChecks = [
    { label: "Tối thiểu 8 ký tự", ok: pwdValue.length >= 8 },
    { label: "Có chữ cái và chữ số", ok: /[a-zA-Z]/.test(pwdValue) && /\d/.test(pwdValue) },
    { label: "Có chữ in hoa hoặc ký tự đặc biệt", ok: /[A-Z]/.test(pwdValue) || /[^a-zA-Z0-9]/.test(pwdValue) },
    {
      label: "Mật khẩu xác nhận khớp",
      ok: Boolean(pwdValue) && pwdValue === pwdForm.confirmPassword,
    },
  ];
  const pwdStrengthScore = pwdChecks.slice(0, 3).filter((c) => c.ok).length + (pwdValue.length >= 12 ? 1 : 0);
  const pwdStrengthLabel =
    !pwdValue
      ? ""
      : pwdStrengthScore <= 1
      ? "Yếu"
      : pwdStrengthScore === 2
      ? "Trung bình"
      : pwdStrengthScore === 3
      ? "Khá mạnh"
      : "Rất mạnh";
  const pwdStrengthColor =
    pwdStrengthScore <= 1
      ? "bg-[#C8102E]"
      : pwdStrengthScore === 2
      ? "bg-amber-500"
      : pwdStrengthScore === 3
      ? "bg-[#0A0A0A]"
      : "bg-[#15803D]";

  const navTabs = [
    { key: "profile", label: "Thông tin cá nhân", shortLabel: "Hồ sơ", Icon: User },
    {
      key: "address",
      label: "Địa chỉ giao hàng",
      shortLabel: "Địa chỉ",
      Icon: MapPin,
      count: addresses.length,
    },
    {
      key: "security",
      label: profile.hasPassword ? "Bảo mật & Mật khẩu" : "Tạo mật khẩu",
      shortLabel: "Bảo mật",
      Icon: Lock,
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  return (
    <div className="bg-white min-h-[75dvh] pb-16">
      {/* ================================================================
          1. MEMBER IDENTITY HERO STRIP (Crisp Monochrome + Quick Stats)
         ================================================================ */}
      <div className="bg-[#0A0A0A] text-white border-b border-white/10">
        <div className="ss-container pt-4 pb-6 sm:pt-5 sm:pb-8">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Tài khoản của tôi" },
            ]}
            className="pt-0 pb-4 [&_*]:!text-white/65 [&_span:last-child]:!text-white"
          />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Avatar + Name + Always-Visible Mobile Upload Trigger */}
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              <div className="relative w-20 h-20 sm:w-[88px] sm:h-[88px] shrink-0">
                <Avatar
                  src={avatarSrc}
                  name={profile.fullname || profile.id || "U"}
                  pixelSize={88}
                  className="w-full h-full bg-white text-[#0A0A0A] border-2 border-white/25 text-xl font-bold"
                />
                <label
                  htmlFor="profile-avatar-upload"
                  title="Đổi ảnh đại diện"
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-[2px] bg-white text-[#0A0A0A] border border-[#0A0A0A]/20 flex items-center justify-center cursor-pointer hover:bg-[#E5E5E5] transition-colors"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only">Đổi ảnh đại diện</span>
                  <input
                    id="profile-avatar-upload"
                    type="file"
                    accept="image/*"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="min-w-0 flex flex-col gap-1">
                <p className="text-[11.5px] font-mono uppercase tracking-[0.18em] text-white/65 m-0">
                  Thành viên StyleStore
                </p>
                <h1 className="ss-athletic-heading text-[1.85rem] sm:text-[2.4rem] font-extrabold text-white leading-none truncate m-0">
                  {profile.fullname || profile.id || "Tài khoản"}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/75 mt-0.5">
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{profile.email || "—"}</span>
                  </span>
                  {uploadingAvatar && (
                    <span className="text-[12px] font-mono text-white/90">
                      Đang tải ảnh...
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Live Account Quick KPIs */}
            <div className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-2 sm:gap-3 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("address")}
                className="flex flex-col items-start p-2.5 sm:px-4 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-[2px] text-left cursor-pointer transition-colors min-w-0"
              >
                <span className="text-[10.5px] sm:text-[11.5px] font-mono uppercase tracking-[0.05em] text-white/65 truncate w-full">
                  Địa chỉ
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-white tabular-nums mt-0.5">
                  {addresses.length}
                </span>
              </button>

              <Link
                to={ROUTES.USER.WISHLIST}
                className="flex flex-col items-start p-2.5 sm:px-4 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-[2px] text-left no-underline transition-colors min-w-0"
              >
                <span className="text-[10.5px] sm:text-[11.5px] font-mono uppercase tracking-[0.05em] text-white/65 truncate w-full">
                  Yêu thích
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-white tabular-nums mt-0.5">
                  {wishlistCount}
                </span>
              </Link>

              <Link
                to={ROUTES.USER.ORDERS}
                className="col-span-2 min-[380px]:col-span-1 flex flex-row min-[380px]:flex-col items-center min-[380px]:items-start justify-between min-[380px]:justify-start p-2.5 sm:px-4 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-[2px] text-left no-underline transition-colors min-w-0"
              >
                <span className="text-[10.5px] sm:text-[11.5px] font-mono uppercase tracking-[0.05em] text-white/65">
                  Đơn hàng
                </span>
                <span className="inline-flex items-center gap-1 text-[13.5px] font-bold text-white min-[380px]:mt-2">
                  <span>Xem</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================
          2. MOBILE HORIZONTAL TAB BAR (Above the fold on phones!)
         ================================================================ */}
      <div className="lg:hidden sticky top-[calc(var(--ss-header-height,56px)+var(--ss-topbar-height,0px))] z-sticky bg-white border-b border-[#E5E5E5]">
        <div
          role="tablist"
          aria-label="Mục tài khoản"
          className="ss-container flex items-center gap-1 overflow-x-auto ss-no-scrollbar"
        >
          {navTabs.map(({ key, shortLabel, Icon, count }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(key)}
                className={`relative flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 min-h-[48px] text-[13px] font-bold uppercase tracking-[0.04em] whitespace-nowrap bg-transparent border-0 cursor-pointer transition-colors ${
                  active ? "text-[#0A0A0A]" : "text-[#71717A]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{shortLabel}</span>
                {typeof count === "number" && count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-[2px] text-[11px] font-mono font-bold leading-none ${
                      active ? "bg-[#0A0A0A] text-white" : "bg-[#F5F5F5] text-[#525252]"
                    }`}
                  >
                    {count}
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="profile-mobile-tab"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0A0A0A]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================
          3. MAIN WORKSPACE (Desktop Sticky Sidebar + Crisp Content Area)
         ================================================================ */}
      <div className="ss-container pt-6 sm:pt-8 lg:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sidebar Navigation */}
          <aside className="hidden lg:flex lg:col-span-3 sticky top-[88px] flex-col gap-5">
            <nav
              aria-label="Điều hướng tài khoản"
              className="border border-[#E5E5E5] bg-white p-2 flex flex-col gap-1"
            >
              <p className="px-3 pt-2 pb-1 text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#71717A] m-0">
                Thiết lập tài khoản
              </p>
              {navTabs.map(({ key, label, Icon, count }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`flex items-center justify-between gap-2.5 min-h-[44px] px-3 rounded-[2px] text-[14px] font-semibold text-left border-0 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-transparent text-[#525252] hover:bg-[#F5F5F5] hover:text-[#0A0A0A]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </span>
                    {typeof count === "number" && count > 0 && (
                      <span
                        className={`text-[11.5px] font-mono font-bold px-1.5 py-0.5 rounded-[2px] shrink-0 ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#F5F5F5] text-[#0A0A0A]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="my-2 border-t border-[#E5E5E5]" />

              <p className="px-3 pt-1 pb-1 text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#71717A] m-0">
                Hoạt động mua sắm
              </p>
              <Link
                to={ROUTES.USER.ORDERS}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-[2px] text-[14px] font-medium text-[#525252] hover:bg-[#F5F5F5] hover:text-[#0A0A0A] transition-colors no-underline"
              >
                <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Đơn hàng của tôi</span>
              </Link>
              <Link
                to={ROUTES.USER.ORDERHISTORY}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-[2px] text-[14px] font-medium text-[#525252] hover:bg-[#F5F5F5] hover:text-[#0A0A0A] transition-colors no-underline"
              >
                <History className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Lịch sử mua hàng</span>
              </Link>
              <Link
                to={ROUTES.USER.WISHLIST}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-[2px] text-[14px] font-medium text-[#525252] hover:bg-[#F5F5F5] hover:text-[#0A0A0A] transition-colors no-underline"
              >
                <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Danh sách yêu thích</span>
              </Link>

              <div className="my-2 border-t border-[#E5E5E5]" />

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-[2px] text-[14px] font-semibold text-[#C8102E] hover:bg-[#FDF2F4] bg-transparent border-0 text-left cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </nav>

            {/* Default Address Summary Card */}
            {defaultAddress && (
              <div className="bg-[#F5F5F5] border border-[#E5E5E5] p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-mono font-bold uppercase tracking-[0.1em] text-[#525252]">
                    Giao mặc định
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("address")}
                    className="text-[12px] font-bold text-[#0A0A0A] hover:opacity-65 bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Đổi
                  </button>
                </div>
                <p className="text-[13.5px] font-bold text-[#0A0A0A] m-0">
                  {defaultAddress.recipientName}
                </p>
                <p className="text-[12.5px] text-[#525252] leading-snug m-0 line-clamp-2">
                  {formatVietnamAddress({
                    street: defaultAddress.street,
                    ward: defaultAddress.ward,
                    province: defaultAddress.province,
                  }) || defaultAddress.street}
                </p>
              </div>
            )}
          </aside>

          {/* Main Tab Panel */}
          <div className="lg:col-span-9 min-w-0 flex flex-col gap-6">
            {/* TAB 1: THÔNG TIN CÁ NHÂN */}
            {activeTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="border border-[#E5E5E5] bg-white flex flex-col"
              >
                <div className="p-5 sm:p-7 border-b border-[#E5E5E5]">
                  <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.16em] text-[#71717A] m-0">
                    Hồ Sơ Cá Nhân
                  </p>
                  <h2 className="ss-athletic-heading text-2xl sm:text-[1.9rem] font-extrabold text-[#0A0A0A] mt-1 leading-none m-0">
                    Thông Tin Tài Khoản
                  </h2>
                  <p className="text-[13.5px] text-[#525252] mt-1.5 m-0">
                    Quản lý thông tin liên hệ để nhận thông báo đơn hàng và giao hàng nhanh hơn.
                  </p>
                </div>

                <div className="p-5 sm:p-7 flex flex-col gap-6">
                  {!profile.hasPassword && (
                    <div className="p-4 bg-[#FDF2F4] border-l-[3px] border-[#C8102E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span className="text-[13.5px] text-[#0A0A0A] leading-relaxed">
                        Tài khoản đăng ký nhanh qua <strong>Email OTP</strong> chưa có mật khẩu riêng. Hãy tạo mật khẩu để đăng nhập linh hoạt hơn.
                      </span>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => setActiveTab("security")}
                        className="shrink-0 !rounded-[2px] !bg-[#0A0A0A] !text-white whitespace-nowrap"
                      >
                        Tạo mật khẩu ngay
                      </Button>
                    </div>
                  )}

                  {/* Read-only Identity Block */}
                  <div className="bg-[#F5F5F5] border border-[#E5E5E5] p-4 sm:p-5">
                    <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.12em] text-[#525252] mb-3 m-0 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Thông tin định danh (không thể thay đổi)</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[12px] text-[#71717A] mb-1">
                          Tên tài khoản
                        </span>
                        <span className="block text-[14.5px] font-mono font-bold text-[#0A0A0A] break-all">
                          {profile.id || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[12px] text-[#71717A] mb-1">
                          Email xác thực
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#0A0A0A] break-all">
                          <span>{profile.email || "—"}</span>
                          <CheckCircle2
                            className="w-4 h-4 text-[#15803D] shrink-0"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Editable Details */}
                  <div className="flex flex-col gap-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      <Input
                        label="Họ và tên"
                        required
                        value={profile.fullname}
                        onChange={(e) =>
                          setProfile((p) => ({ ...p, fullname: e.target.value }))
                        }
                      />
                      <Input
                        label="Số điện thoại"
                        type="tel"
                        placeholder="0901 234 567"
                        value={profile.phone}
                        onChange={(e) =>
                          setProfile((p) => ({ ...p, phone: e.target.value }))
                        }
                      />
                      <Input
                        label="Ngày sinh"
                        type="date"
                        value={profile.birthday}
                        onChange={(e) =>
                          setProfile((p) => ({ ...p, birthday: e.target.value }))
                        }
                      />

                      <div className="flex flex-col gap-2">
                        <span className="text-[13px] font-semibold text-[#0A0A0A]">
                          Giới tính
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Chọn giới tính"
                          className="grid grid-cols-3 gap-2"
                        >
                          {[
                            { value: "M", label: "Nam" },
                            { value: "F", label: "Nữ" },
                            { value: "O", label: "Khác" },
                          ].map((opt) => {
                            const selected = profile.gender === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() =>
                                  setProfile((p) => ({ ...p, gender: opt.value }))
                                }
                                className={`min-h-[44px] rounded-[2px] border text-[13.5px] font-bold transition-colors cursor-pointer ${
                                  selected
                                    ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                                    : "bg-white border-[#D4D4D4] text-[#0A0A0A] hover:border-[#0A0A0A]"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 sm:px-7 py-4 border-t border-[#E5E5E5] bg-[#FAFAFA] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-[12.5px] text-[#71717A] m-0">
                    Đừng quên nhấn lưu sau khi thay đổi ảnh đại diện hoặc thông tin liên hệ.
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={saving}
                    leftIcon={<Save className="w-4 h-4" />}
                    className="w-full sm:w-auto !min-h-[46px] !px-7 !rounded-[2px] !bg-[#0A0A0A] !text-white hover:!bg-[#262626] uppercase tracking-[0.06em] font-bold whitespace-nowrap"
                  >
                    Lưu thay đổi
                  </Button>
                </div>
              </form>
            )}

            {/* TAB 2: SỔ ĐỊA CHỈ GIAO HÀNG */}
            {activeTab === "address" && (
              <div className="border border-[#E5E5E5] bg-white">
                <div className="p-5 sm:p-7 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.16em] text-[#71717A] m-0">
                      Vietnam 2-Level Address
                    </p>
                    <h2 className="ss-athletic-heading text-2xl sm:text-[1.9rem] font-extrabold text-[#0A0A0A] mt-1 leading-none m-0">
                      Sổ Địa Chỉ Giao Hàng
                    </h2>
                    <p className="text-[13.5px] text-[#525252] mt-1.5 m-0">
                      Địa chỉ mặc định tự động điền khi thanh toán · Chuẩn 34 Tỉnh/Thành & 3.321 Phường/Xã mới.
                    </p>
                  </div>
                  {!addressFormOpen && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={openAddAddressForm}
                      leftIcon={<Plus className="w-4 h-4" />}
                      className="w-full sm:w-auto !min-h-[44px] !px-5 !rounded-[2px] !bg-[#0A0A0A] !text-white uppercase tracking-[0.05em] font-bold whitespace-nowrap shrink-0"
                    >
                      Thêm địa chỉ mới
                    </Button>
                  )}
                </div>

                <div className="p-5 sm:p-7 flex flex-col gap-6">
                  {/* Add / Edit Address Form */}
                  {(addressFormOpen || (addresses.length === 0 && !addressesLoading)) && (
                    <form
                      onSubmit={handleSaveAddress}
                      noValidate
                      className="p-4 sm:p-6 bg-[#F5F5F5] border border-[#0A0A0A] flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4D4D4]">
                        <h3 className="ss-athletic-heading text-xl font-extrabold text-[#0A0A0A] m-0 leading-none">
                          {addressForm.id
                            ? "Cập Nhật Địa Chỉ"
                            : "Thêm Địa Chỉ Mới"}
                        </h3>
                        {addresses.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setAddressFormOpen(false);
                              setAddressForm(EMPTY_ADDRESS_FORM);
                              setAddressErrors({});
                            }}
                            className="text-[12.5px] font-bold uppercase tracking-[0.05em] text-[#525252] hover:text-[#0A0A0A] bg-transparent border-0 cursor-pointer"
                          >
                            Đóng
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          id="profile-addr-recipient"
                          label="Họ và tên người nhận"
                          required
                          placeholder="Nguyễn Văn A"
                          value={addressForm.recipientName}
                          error={addressErrors.recipientName}
                          onChange={(e) => {
                            setAddressForm((f) => ({ ...f, recipientName: e.target.value }));
                            if (addressErrors.recipientName) {
                              setAddressErrors((prev) => ({ ...prev, recipientName: "" }));
                            }
                          }}
                        />
                        <Input
                          id="profile-addr-phone"
                          label="Số điện thoại nhận hàng"
                          type="tel"
                          required
                          placeholder="0901 234 567"
                          value={addressForm.phone}
                          error={addressErrors.phone}
                          onChange={(e) => {
                            setAddressForm((f) => ({ ...f, phone: e.target.value }));
                            if (addressErrors.phone) {
                              setAddressErrors((prev) => ({ ...prev, phone: "" }));
                            }
                          }}
                        />
                      </div>

                      <VietnamAddressPicker
                        idPrefix="profile-addr"
                        value={{
                          provinceCode: addressForm.provinceCode,
                          province: addressForm.province,
                          wardCode: addressForm.wardCode,
                          ward: addressForm.ward,
                          postalCode: addressForm.postalCode,
                          street: addressForm.street,
                        }}
                        errors={{
                          province: addressErrors.province,
                          ward: addressErrors.ward,
                          street: addressErrors.street,
                        }}
                        onChange={(nextLoc) => {
                          setAddressForm((f) => ({ ...f, ...nextLoc }));
                          setAddressErrors((prev) => ({
                            ...prev,
                            province: nextLoc.province ? "" : prev.province,
                            ward: nextLoc.ward ? "" : prev.ward,
                            street: nextLoc.street ? "" : prev.street,
                          }));
                        }}
                      />

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#D4D4D4]">
                        <Checkbox
                          id="profile-addr-default"
                          label="Đặt làm địa chỉ giao hàng mặc định"
                          checked={
                            addresses.length === 0 ? true : Boolean(addressForm.isDefault)
                          }
                          disabled={
                            addresses.length === 0 ||
                            (Boolean(addressForm.id) &&
                              Boolean(
                                addresses.find((a) => a.id === addressForm.id)?.isDefault
                              ))
                          }
                          onChange={(e) =>
                            setAddressForm((f) => ({ ...f, isDefault: e.target.checked }))
                          }
                        />

                        <div className="flex items-center gap-2 sm:ml-auto">
                          {addresses.length > 0 && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setAddressFormOpen(false);
                                setAddressForm(EMPTY_ADDRESS_FORM);
                                setAddressErrors({});
                              }}
                              className="flex-1 sm:flex-none !min-h-[42px] !rounded-[2px]"
                            >
                              Hủy
                            </Button>
                          )}
                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            loading={savingAddress}
                            leftIcon={<Save className="w-4 h-4" />}
                            className="flex-1 sm:flex-none !min-h-[42px] !px-5 !rounded-[2px] !bg-[#0A0A0A] !text-white font-bold whitespace-nowrap"
                          >
                            {addressForm.id ? "Lưu cập nhật" : "Lưu địa chỉ"}
                          </Button>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Saved Address Cards (2-col grid on tablet/desktop!) */}
                  {addressesLoading ? (
                    <LoadingState label="Đang tải sổ địa chỉ..." />
                  ) : addresses.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {addresses.map((addr) => {
                        const displayAddress = formatVietnamAddress({
                          street: addr.street,
                          ward: addr.ward,
                          province: addr.province,
                        });
                        const isIncomplete =
                          addr.needsLocationUpdate ||
                          isPlaceholderAddressPart(addr.province) ||
                          isPlaceholderAddressPart(addr.ward);
                        const isEditingThis = addressFormOpen && addressForm.id === addr.id;

                        return (
                          <article
                            key={addr.id}
                            className={[
                              "flex flex-col justify-between gap-4 p-4 sm:p-5 border transition-colors",
                              addr.isDefault
                                ? "border-[#0A0A0A] bg-[#FAFAFA]"
                                : "border-[#E5E5E5] bg-white hover:border-[#0A0A0A]",
                              isEditingThis ? "ring-1 ring-[#0A0A0A]" : "",
                            ].join(" ")}
                          >
                            <div className="flex flex-col gap-2 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <span className="text-[15px] font-bold text-[#0A0A0A] truncate">
                                    {addr.recipientName}
                                  </span>
                                  {addr.postalCode && (
                                    <span className="text-[11.5px] font-mono px-1.5 py-0.5 rounded-[2px] bg-[#F5F5F5] border border-[#E5E5E5] text-[#525252]">
                                      {addr.postalCode}
                                    </span>
                                  )}
                                </div>
                                {addr.isDefault && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.06em] px-2 py-0.5 rounded-[2px] bg-[#0A0A0A] text-white shrink-0">
                                    <Check className="w-3 h-3" aria-hidden="true" />
                                    Mặc định
                                  </span>
                                )}
                              </div>

                              <span className="inline-flex items-center gap-1.5 text-[13px] font-mono font-semibold text-[#525252]">
                                <Phone className="w-3.5 h-3.5 text-[#71717A]" aria-hidden="true" />
                                {addr.phone}
                              </span>

                              <p className="text-[13.5px] text-[#525252] leading-relaxed m-0 flex items-start gap-1.5">
                                <MapPin
                                  className="w-4 h-4 text-[#0A0A0A] mt-0.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{displayAddress || addr.street}</span>
                              </p>

                              {isIncomplete && (
                                <div className="mt-1 inline-flex items-start gap-2 text-[12.5px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-2 rounded-[2px]">
                                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                                  <span>
                                    Chưa có Tỉnh/Thành & Phường/Xã chuẩn — nhấn Chỉnh sửa để cập nhật.
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="pt-3 border-t border-[#E5E5E5] flex flex-wrap items-center gap-2">
                              {!addr.isDefault && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  loading={settingDefaultId === addr.id}
                                  onClick={() => handleSetDefaultAddress(addr.id)}
                                  leftIcon={<Star className="w-3.5 h-3.5" />}
                                  className="!min-h-[38px] !rounded-[2px] whitespace-nowrap"
                                >
                                  Đặt mặc định
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => openEditAddressForm(addr)}
                                leftIcon={<Pencil className="w-3.5 h-3.5" />}
                                className="!min-h-[38px] !rounded-[2px] whitespace-nowrap"
                              >
                                Sửa
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeletingAddressId(addr.id)}
                                aria-label={`Xóa địa chỉ của ${addr.recipientName}`}
                                title="Xóa địa chỉ"
                                className="ml-auto inline-flex items-center justify-center w-[38px] h-[38px] rounded-[2px] border border-[#D4D4D4] bg-white text-[#71717A] hover:text-[#C8102E] hover:border-[#C8102E] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {/* TAB 3: BẢO MẬT & MẬT KHẨU */}
            {activeTab === "security" && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleChangePassword}
                  className="xl:col-span-7 border border-[#E5E5E5] bg-white flex flex-col"
                >
                  <div className="p-5 sm:p-7 border-b border-[#E5E5E5] flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-[2px] bg-[#0A0A0A] text-white flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="ss-athletic-heading text-2xl font-extrabold text-[#0A0A0A] leading-none m-0">
                        {profile.hasPassword ? "Đổi Mật Khẩu" : "Tạo Mật Khẩu Mới"}
                      </h2>
                      <p className="text-[13.5px] text-[#525252] mt-1.5 m-0">
                        {profile.hasPassword
                          ? "Cập nhật mật khẩu định kỳ để giữ an toàn tối đa cho tài khoản."
                          : "Thiết lập mật khẩu để đăng nhập nhanh bằng cả mật khẩu hoặc Email OTP."}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 sm:p-7 flex flex-col gap-4">
                    {profile.hasPassword && (
                      <Input
                        label="Mật khẩu hiện tại"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={pwdForm.oldPassword}
                        error={pwdErrors.oldPassword}
                        onChange={(e) =>
                          setPwdForm((p) => ({ ...p, oldPassword: e.target.value }))
                        }
                      />
                    )}
                    <Input
                      label="Mật khẩu mới"
                      type="password"
                      required
                      autoComplete="new-password"
                      placeholder="Tối thiểu 8 ký tự"
                      value={pwdForm.newPassword}
                      error={pwdErrors.newPassword}
                      onChange={(e) =>
                        setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                      }
                    />

                    {/* Live Password Strength Meter */}
                    {pwdValue.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#525252]">Độ mạnh mật khẩu</span>
                          <span className="font-bold text-[#0A0A0A]">
                            {pwdStrengthLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={`h-1.5 transition-colors ${
                                step <= pwdStrengthScore
                                  ? pwdStrengthColor
                                  : "bg-[#E5E5E5]"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <Input
                      label="Xác nhận mật khẩu mới"
                      type="password"
                      required
                      autoComplete="new-password"
                      placeholder="Nhập lại mật khẩu mới"
                      value={pwdForm.confirmPassword}
                      error={pwdErrors.confirmPassword}
                      onChange={(e) =>
                        setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))
                      }
                    />
                  </div>

                  <div className="px-5 sm:px-7 py-4 border-t border-[#E5E5E5] bg-[#FAFAFA] flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={changingPwd}
                      className="w-full sm:w-auto !min-h-[46px] !px-7 !rounded-[2px] !bg-[#0A0A0A] !text-white font-bold uppercase tracking-[0.06em]"
                    >
                      {profile.hasPassword ? "Cập nhật mật khẩu" : "Tạo mật khẩu"}
                    </Button>
                  </div>
                </form>

                {/* Security Checklist & Status Panel */}
                <div className="xl:col-span-5 bg-[#F5F5F5] border border-[#E5E5E5] p-5 sm:p-6 flex flex-col gap-5">
                  <div>
                    <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#525252] mb-2 m-0">
                      Trạng thái bảo vệ
                    </p>
                    <div className="flex flex-col gap-2 text-[13.5px]">
                      <div className="flex items-center justify-between py-2 border-b border-[#E5E5E5]">
                        <span className="text-[#525252]">Email xác thực</span>
                        <span className="font-bold text-[#15803D] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Đã xác minh
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-[#E5E5E5]">
                        <span className="text-[#525252]">Mật khẩu</span>
                        <span className="font-bold text-[#0A0A0A]">
                          {profile.hasPassword ? "Đã thiết lập" : "Chưa có (chỉ OTP)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#525252] mb-2.5 m-0">
                      Tiêu chuẩn mật khẩu an toàn
                    </p>
                    <ul className="flex flex-col gap-2 m-0 p-0 list-none">
                      {pwdChecks.map((item) => (
                        <li
                          key={item.label}
                          className={`flex items-center gap-2 text-[13px] ${
                            item.ok ? "text-[#0A0A0A] font-semibold" : "text-[#71717A]"
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-[2px] inline-flex items-center justify-center shrink-0 border ${
                              item.ok
                                ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                                : "bg-white border-[#D4D4D4] text-transparent"
                            }`}
                          >
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Quick Shortcuts & Logout */}
            <div className="lg:hidden grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E5E5]">
              <Link
                to={ROUTES.USER.ORDERHISTORY}
                className="flex items-center justify-center gap-2 min-h-[44px] px-3 border border-[#E5E5E5] bg-white text-[13px] font-semibold text-[#0A0A0A] rounded-[2px] no-underline"
              >
                <History className="w-4 h-4" aria-hidden="true" />
                <span>Lịch sử mua</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 min-h-[44px] px-3 border border-[#FECACA] bg-[#FDF2F4] text-[13px] font-bold text-[#C8102E] rounded-[2px] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingAddressId)}
        onClose={() => setDeletingAddressId(null)}
        onConfirm={handleConfirmDeleteAddress}
        title="Xóa địa chỉ giao hàng?"
        description="Địa chỉ này sẽ bị xóa khỏi sổ địa chỉ của bạn. Các đơn hàng đã đặt trước đó không bị ảnh hưởng."
        confirmText="Xóa địa chỉ"
        cancelText="Hủy"
        tone="danger"
      />
    </div>
  );
};

export default UserProfile;
