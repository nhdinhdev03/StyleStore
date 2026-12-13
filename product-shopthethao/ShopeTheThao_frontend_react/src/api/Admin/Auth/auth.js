import axiosClient from "api/global/axiosClient";
import { normalizeRoleName } from "utils/roleManager";

const AUTH_STORAGE_KEYS = ["token", "refreshToken", "user", "roles"];

const clearAuthStorageOnly = () => {
  AUTH_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  window.dispatchEvent(new Event("auth-change"));
};

const safeParseJSON = (raw, fallback) => {
  try {
    if (!raw || raw === "undefined" || raw === "null") return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const endpoints = {
  auth: "auth/signin",
  signup: "auth/signup",
  logout: "auth/logout",
  regenerateOtp: "auth/regenerate-otp",
  verifyAccount: "auth/verify-account",
  changePassword: "auth/change-password",
  forgotPassword: "auth/forgot-password",
  resetPassword: "auth/reset-password",
};

const authApi = {
  login: function (credentials) {
    return this.getLogin(credentials);
  },

  getLogin: async (values) => {
    try {
      const response = await axiosClient.post(endpoints.auth, values);
      const data = response?.data;

      if (!data || !data.token || !data.roles) {
        throw new Error("Định dạng phản hồi đăng nhập không hợp lệ");
      }

      const tokenPrefix = data.type || "Bearer";
      const token = data.token.startsWith("Bearer ")
        ? data.token
        : `${tokenPrefix} ${data.token}`;

      const userData = {
        id: data.id,
        fullname: data.fullname,
        email: data.email,
        phone: data.phone,
        image: data.image,
        gender: data.gender,
        birthday: data.birthday,
        address: data.address,
        roles: data.roles,
      };

      localStorage.setItem("token", token);
      if (data.refreshToken) {
        localStorage.setItem("refreshToken", data.refreshToken);
      }
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("roles", JSON.stringify(data.roles));
      window.dispatchEvent(new Event("auth-change"));

      return {
        success: true,
        token,
        data: userData,
        user: userData,
        roles: data.roles,
      };
    } catch (error) {
      clearAuthStorageOnly();
      throw error;
    }
  },

  processOAuth2Login: function (token, refreshToken, userData) {
    try {
      if (!token || !userData) {
        throw new Error("Dữ liệu đăng nhập OAuth2 không hợp lệ");
      }

      const formattedToken = token.startsWith("Bearer ")
        ? token
        : `Bearer ${token}`;
      localStorage.setItem("token", formattedToken);

      if (refreshToken) {
        localStorage.setItem("refreshToken", refreshToken);
      }

      localStorage.setItem("user", JSON.stringify(userData));

      if (userData.roles) {
        localStorage.setItem("roles", JSON.stringify(userData.roles));
      }

      window.dispatchEvent(new Event("auth-change"));

      return {
        success: true,
        token: formattedToken,
        data: userData,
        roles: userData.roles || [],
      };
    } catch (error) {
      console.error("OAuth2 login processing error:", error);
      clearAuthStorageOnly();
      throw error;
    }
  },

  signup: async (values) => {
    const response = await axiosClient.post(endpoints.signup, values);
    const { data } = response;
    if (data?.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
    }
    if (values?.id || values?.email) {
      localStorage.setItem(
        "pendingVerification",
        JSON.stringify({ id: values.id, email: values.email })
      );
    }
    return data;
  },

  getVerifyAccount: async (values) => {
    const response = await axiosClient.post(endpoints.verifyAccount, values);
    localStorage.removeItem("pendingVerification");
    return response;
  },

  changePassword: async (values) => {
    const response = await axiosClient.put(endpoints.changePassword, {
      id: values.id,
      oldPassword: values.oldPassword,
      newPassword: values.newPassword,
      confirmNewPassword: values.confirmNewPassword || values.newPassword,
    });
    return response.data;
  },

  regenerateOtp: async (email) => {
    const emailValue = typeof email === "object" ? email.email : email;
    const response = await axiosClient.put(endpoints.regenerateOtp, {
      email: emailValue,
    });
    return response.data;
  },

  sendOtpEmail: async (values) => {
    const response = await axiosClient.put(endpoints.forgotPassword, values);
    return response.data;
  },

  resetPassword: async (values) => {
    const response = await axiosClient.put(endpoints.resetPassword, values);
    return response.data;
  },

  getToken() {
    try {
      const token = localStorage.getItem("token");
      if (!token || token === "undefined" || token === "null") {
        localStorage.removeItem("token");
        return null;
      }
      return token;
    } catch {
      return null;
    }
  },

  getUserData() {
    return {
      token: this.getToken(),
      user: safeParseJSON(localStorage.getItem("user"), null),
      roles: safeParseJSON(localStorage.getItem("roles"), []),
    };
  },

  getUser() {
    return safeParseJSON(localStorage.getItem("user"), null);
  },

  updateStoredUser(partialUser) {
    const current = this.getUser() || {};
    const merged = { ...current, ...partialUser };
    localStorage.setItem("user", JSON.stringify(merged));
    window.dispatchEvent(new Event("auth-change"));
    return merged;
  },

  logout() {
    const token = this.getToken();

    if (!token) {
      clearAuthStorageOnly();
      return Promise.resolve({ message: "Đăng xuất thành công" });
    }

    return axiosClient
      .post(
        endpoints.logout,
        {},
        {
          headers: { Authorization: token },
        }
      )
      .then((response) => {
        clearAuthStorageOnly();
        return response.data;
      })
      .catch(() => {
        clearAuthStorageOnly();
        return { message: "Đăng xuất thành công" };
      });
  },

  isAuthenticated() {
    return Boolean(this.getToken());
  },

  hasRole(role) {
    const target = normalizeRoleName(role);
    const { roles, user } = this.getUserData();
    const combined = Array.isArray(roles) && roles.length > 0 ? roles : user?.roles || [];
    return combined.some((r) => normalizeRoleName(r) === target);
  },
};

export default authApi;
