import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import { toast as message } from "components/ui/Toast";
import authApi from "api/Admin/Auth/auth";
import axiosClient from "api/global/axiosClient";
import uploadApi from "api/service/uploadApi";
import { useAuth } from "hooks/useAuth";
import { ROUTES } from "constants/routeConstants";
import {
  Breadcrumb,
  Button,
  Input,
  TextArea,
  RadioGroup,
  LoadingState,
} from "components/ui";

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

  const [pwdForm, setPwdForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdErrors, setPwdErrors] = useState({});
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const stored = authApi.getUser();
        let fresh = null;
        try {
          const res = await axiosClient.get("/accounts/me");
          if (res?.data && typeof res.data === "object") {
            fresh = res.data;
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
          }
        } catch {
          // Fallback to stored user if /accounts/me fails
        }
        const source = fresh || stored;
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
      } catch {
        message.error("Không thể tải thông tin hồ sơ.");
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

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
        address: profile.address?.trim() || null,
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
              <div className="relative w-14 h-14 rounded-full bg-brand text-ink-inverse flex items-center justify-center font-display font-bold text-lg overflow-hidden shrink-0">
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={profile.fullname}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (profile.fullname || profile.id || "U").slice(0, 1).toUpperCase()
                )}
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
                { key: "address", label: "Địa chỉ giao hàng", Icon: MapPin },
                {
                  key: "security",
                  label: profile.hasPassword ? "Đổi mật khẩu & Bảo mật" : "Tạo mật khẩu & Bảo mật",
                  Icon: Lock,
                },
              ].map(({ key, label, Icon }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`flex items-center gap-2.5 min-h-[42px] px-3 rounded-sm text-sm font-medium text-left border-0 transition-colors ${
                      active
                        ? "bg-brand text-ink-inverse"
                        : "bg-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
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
              <form
                onSubmit={handleSaveProfile}
                className="bg-surface border border-line rounded-md p-6 sm:p-8 flex flex-col gap-5"
              >
                <div>
                  <h2 className="text-lg font-display font-bold text-ink">
                    Địa chỉ giao hàng mặc định
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Địa chỉ này sẽ được tự động điền khi bạn thanh toán đơn hàng.
                  </p>
                </div>

                <TextArea
                  label="Địa chỉ chi tiết"
                  rows={4}
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                  value={profile.address}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, address: e.target.value }))
                  }
                />

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={saving}
                    leftIcon={<Save className="w-4 h-4" />}
                  >
                    Lưu địa chỉ
                  </Button>
                </div>
              </form>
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
    </div>
  );
};

export default UserProfile;
