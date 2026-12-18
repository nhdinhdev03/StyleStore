import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  MapPin,
  Lock,
  Package,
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
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import axiosClient from "api/global/axiosClient";
import uploadApi from "api/service/uploadApi";
import locationApi from "api/service/locationApi";
import { useAuth } from "hooks/useAuth";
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
  RadioGroup,
  LoadingState,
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

  if (loading) return <LoadingState fullPage label="Đang tải hồ sơ cá nhân..." />;

  const avatarSrc = profile.image ? uploadApi.get(profile.image) : "";

  return (
    <div className="bg-canvas min-h-[75dvh] pb-16">
      <div className="bg-surface border-b border-line">
        <div className="ss-container py-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: ROUTES.HOME },
              { label: "Hồ sơ cá nhân" },
            ]}
            className="pt-0 pb-2"
          />
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink">
            Tài khoản của tôi
          </h1>
        </div>
      </div>

      <div className="ss-container pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-surface border border-line rounded-md p-5 flex flex-col gap-5">
            <div className="flex items-center gap-3.5 pb-4 border-b border-line-subtle">
              <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0">
                <Avatar
                  src={avatarSrc}
                  name={profile.fullname || profile.id || "U"}
                  pixelSize={56}
                  className="bg-brand text-ink-inverse border-0"
                />
                <label
                  htmlFor="profile-avatar-upload"
                  className="absolute inset-0 bg-brand/60 text-white opacity-0 hover:opacity-100 focus-within:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
                  title="Đổi ảnh đại diện"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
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
              <div className="min-w-0">
                <p className="text-sm font-display font-bold text-ink truncate">
                  {profile.fullname || profile.id}
                </p>
                <p className="text-xs text-ink-muted truncate">{profile.email}</p>
              </div>
            </div>

            <nav aria-label="Điều hướng tài khoản" className="flex flex-col gap-1">
              {[
                { key: "profile", label: "Thông tin cá nhân", Icon: User },
                {
                  key: "address",
                  label: "Địa chỉ giao hàng",
                  Icon: MapPin,
                  count: addresses.length,
                },
                {
                  key: "security",
                  label: profile.hasPassword ? "Đổi mật khẩu & Bảo mật" : "Tạo mật khẩu & Bảo mật",
                  Icon: Lock,
                },
              ].map(({ key, label, Icon, count }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`flex items-center justify-between gap-2.5 min-h-[42px] px-3 rounded-sm text-sm font-medium text-left border-0 transition-colors ${
                      active
                        ? "bg-brand text-ink-inverse"
                        : "bg-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </span>
                    {typeof count === "number" && count > 0 && (
                      <span
                        className={`text-[11px] font-mono px-1.5 py-0.5 rounded-full shrink-0 ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-canvas text-ink-muted border border-line-subtle"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="my-2 border-t border-line-subtle" />

              <Link
                to={ROUTES.USER.ORDERS}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-sm text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors"
              >
                <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Đơn hàng của tôi</span>
              </Link>
              <Link
                to={ROUTES.USER.WISHLIST}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-sm text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink transition-colors"
              >
                <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Danh sách yêu thích</span>
              </Link>

              <div className="my-2 border-t border-line-subtle" />

              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate(ROUTES.HOME);
                }}
                className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-sm text-sm font-medium text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] bg-transparent border-0 text-left transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </nav>
          </aside>

          {/* Main Tab Panel */}
          <div className="lg:col-span-8 xl:col-span-9">
            {activeTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-surface border border-line rounded-md p-6 sm:p-8 flex flex-col gap-5"
              >
                <div>
                  <h2 className="text-lg font-display font-bold text-ink">
                    Thông tin cá nhân
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Quản lý thông tin định danh và liên hệ của tài khoản StyleStore.
                  </p>
                </div>

                {!profile.hasPassword && (
                  <div className="p-3.5 rounded-sm bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-ink">
                      Tài khoản đăng ký nhanh bằng <strong>Email OTP</strong> chưa có mật khẩu. Bạn có thể tạo mật khẩu để đăng nhập linh hoạt bằng mật khẩu hoặc OTP.
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setActiveTab("security")}
                    >
                      Tạo mật khẩu ngay
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Tên tài khoản"
                    value={profile.id}
                    disabled
                    hint="Mã định danh tài khoản không thể thay đổi."
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={profile.email}
                    disabled
                  />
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
                </div>

                <RadioGroup
                  name="gender"
                  label="Giới tính"
                  orientation="horizontal"
                  value={profile.gender}
                  onChange={(val) => setProfile((p) => ({ ...p, gender: val }))}
                  options={[
                    { value: "M", label: "Nam" },
                    { value: "F", label: "Nữ" },
                    { value: "O", label: "Khác" },
                  ]}
                />

                <div className="pt-2 flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={saving}
                    leftIcon={<Save className="w-4 h-4" />}
                  >
                    Lưu thay đổi
                  </Button>
                </div>
              </form>
            )}

            {activeTab === "address" && (
              <div className="bg-surface border border-line rounded-md p-6 sm:p-8 flex flex-col gap-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-line-subtle">
                  <div>
                    <h2 className="text-lg font-display font-bold text-ink">
                      Sổ địa chỉ giao hàng
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Địa chỉ mặc định sẽ tự động điền khi thanh toán. Dữ liệu chuẩn địa giới hành chính Việt Nam 2 cấp (34 Tỉnh/Thành · 3.321 Phường/Xã).
                    </p>
                  </div>
                  {!addressFormOpen && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={openAddAddressForm}
                      leftIcon={<Plus className="w-4 h-4" />}
                    >
                      Thêm địa chỉ mới
                    </Button>
                  )}
                </div>

                {/* Add / Edit Address Form */}
                {(addressFormOpen || (addresses.length === 0 && !addressesLoading)) && (
                  <form
                    onSubmit={handleSaveAddress}
                    noValidate
                    className="p-5 rounded-md bg-canvas/70 border border-line-strong flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-display font-bold text-ink">
                        {addressForm.id
                          ? "Cập nhật địa chỉ giao hàng"
                          : "Thêm địa chỉ giao hàng mới"}
                      </h3>
                      {addresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddressFormOpen(false);
                            setAddressForm(EMPTY_ADDRESS_FORM);
                            setAddressErrors({});
                          }}
                          className="text-xs font-medium text-ink-muted hover:text-ink bg-transparent border-0 cursor-pointer"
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

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-line-subtle">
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

                      <div className="flex items-center gap-2.5 ml-auto">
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
                        >
                          {addressForm.id ? "Lưu cập nhật" : "Lưu địa chỉ"}
                        </Button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Saved Address List */}
                {addressesLoading ? (
                  <LoadingState label="Đang tải sổ địa chỉ..." />
                ) : addresses.length > 0 ? (
                  <div className="flex flex-col gap-3">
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
                            "p-4 sm:p-5 rounded-md border transition-colors",
                            addr.isDefault
                              ? "border-brand bg-brand-soft/30"
                              : "border-line bg-surface hover:border-line-strong",
                            isEditingThis ? "ring-2 ring-brand/20" : "",
                          ].join(" ")}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-display font-bold text-ink">
                                  {addr.recipientName}
                                </span>
                                <span className="text-line-strong" aria-hidden="true">|</span>
                                <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-secondary">
                                  <Phone className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                                  {addr.phone}
                                </span>
                                {addr.isDefault && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--ss-success-bg)] text-[var(--ss-success)] border border-[var(--ss-success-border)]">
                                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                    Mặc định
                                  </span>
                                )}
                                {addr.postalCode && (
                                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-canvas border border-line-subtle text-ink-muted">
                                    {addr.postalCode}
                                  </span>
                                )}
                              </div>

                              <p className="text-sm text-ink-secondary leading-relaxed m-0 flex items-start gap-1.5">
                                <MapPin
                                  className="w-4 h-4 text-ink-muted mt-0.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{displayAddress || addr.street}</span>
                              </p>

                              {isIncomplete && (
                                <div className="mt-1 inline-flex flex-wrap items-center gap-2 text-xs text-[var(--ss-warning)] bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] px-2.5 py-1.5 rounded-xs w-fit">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>
                                    Địa chỉ chưa có Tỉnh/Thành phố & Phường/Xã chuẩn — nhấn Chỉnh sửa để cập nhật.
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {!addr.isDefault && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  loading={settingDefaultId === addr.id}
                                  onClick={() => handleSetDefaultAddress(addr.id)}
                                  leftIcon={<Star className="w-3.5 h-3.5" />}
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
                              >
                                Chỉnh sửa
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeletingAddressId(addr.id)}
                                aria-label={`Xóa địa chỉ của ${addr.recipientName}`}
                                title="Xóa địa chỉ"
                                className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-line bg-surface text-ink-muted hover:text-[var(--ss-danger)] hover:border-[var(--ss-danger-border)] hover:bg-[var(--ss-danger-bg)] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}

            {activeTab === "security" && (
              <form
                onSubmit={handleChangePassword}
                className="bg-surface border border-line rounded-md p-6 sm:p-8 flex flex-col gap-5 max-w-xl"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-sm bg-brand-soft text-brand flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-bold text-ink">
                      {profile.hasPassword ? "Đổi mật khẩu" : "Tạo mật khẩu mới"}
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {profile.hasPassword
                        ? "Sử dụng mật khẩu tối thiểu 8 ký tự kết hợp chữ và số để bảo vệ tài khoản."
                        : "Bạn đăng ký bằng Email OTP nên chưa có mật khẩu. Hãy thiết lập mật khẩu (tối thiểu 8 ký tự) nếu muốn đăng nhập bằng mật khẩu."}
                    </p>
                  </div>
                </div>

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

                <div className="pt-2 flex justify-end">
                  <Button type="submit" variant="primary" loading={changingPwd}>
                    {profile.hasPassword ? "Cập nhật mật khẩu" : "Tạo mật khẩu"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingAddressId)}
        onClose={() => setDeletingAddressId(null)}
        onConfirm={handleConfirmDeleteAddress}
        title="Xóa địa chỉ giao hàng?"
        description="Địa chỉ này sẽ bị xóa khỏi sổ địa chỉ của bạn. Các đơn hàng đã đặt trước đó không bị ảnh hưởng."
        confirmLabel="Xóa địa chỉ"
        cancelLabel="Hủy"
        danger
      />
    </div>
  );
};

export default UserProfile;
