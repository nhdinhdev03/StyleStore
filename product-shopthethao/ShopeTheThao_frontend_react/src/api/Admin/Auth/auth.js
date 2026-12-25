import axiosClient from "api/global/axiosClient";
import { normalizeRoleName } from "utils/roleManager";

const AUTH_STORAGE_KEYS = ["token", "refreshToken", "user", "roles"];

const clearAuthStorageOnly = () => {
  AUTH_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith("ss_checkout_")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage enumeration issues
  }
  window.dispatchEvent(new Event("auth-change"));
};

export const parseJwtPayload = (rawToken) => {
  if (!rawToken || typeof rawToken !== "string") return null;
  const clean = rawToken.replace(/^Bearer\s+/i, "").trim();
  const parts = clean.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

export const getTokenExpiryMs = (rawToken) => {
  const payload = parseJwtPayload(rawToken);
  if (!payload || typeof payload.exp !== "number") return null;
  return payload.exp * 1000;
};

export const isTokenExpired = (rawToken, bufferMs = 0) => {
  const expMs = getTokenExpiryMs(rawToken);
  if (expMs === null) return true;
  return Date.now() >= expMs - bufferMs;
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
  signupEmail: "auth/signup-email",
  googleLogin: "auth/google",
  googleConfig: "auth/google/config",
  oauth2Exchange: "auth/oauth2/exchange",
  loginOtpRequest: "auth/login-otp/request",
  loginOtpVerify: "auth/login-otp/verify",
  logout: "auth/logout",
  regenerateOtp: "auth/regenerate-otp",
  verifyAccount: "auth/verify-account",
  changePassword: "auth/change-password",
  forgotPassword: "auth/forgot-password",
  resetPassword: "auth/reset-password",
};

const persistAuthSession = (data) => {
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
    hasPassword: data.hasPassword !== false,
    authProvider: data.authProvider || "LOCAL",
  };

  localStorage.setItem("token", token);
  // Refresh token is managed strictly via HttpOnly cookie (ss_refresh_token) on /api/auth
  localStorage.removeItem("refreshToken");
  localStorage.setItem("user", JSON.stringify(userData));
  localStorage.setItem("roles", JSON.stringify(data.roles));
  window.dispatchEvent(new Event("auth-change"));

  return {
    success: true,
    token,
    data: userData,
    user: userData,
    roles: data.roles,
    authProvider: userData.authProvider,
    isNewUser: Boolean(data.isNewUser),
  };
};

const authApi = {
  login: function (credentials) {
    return this.getLogin(credentials);
  },

  getLogin: async (values) => {
    try {
      const response = await axiosClient.post(endpoints.auth, values);
      return persistAuthSession(response?.data);
    } catch (error) {
      clearAuthStorageOnly();
      throw error;
    }
  },

  requestLoginOtp: async (email) => {
    const response = await axiosClient.post(endpoints.loginOtpRequest, {
      email: typeof email === "object" ? email.email : email,
    });
    return response.data;
  },

  verifyLoginOtp: async (values) => {
    try {
      const response = await axiosClient.post(endpoints.loginOtpVerify, values);
      return persistAuthSession(response?.data);
    } catch (error) {
      clearAuthStorageOnly();
      throw error;
    }
  },

  getGoogleConfig: async () => {
    const response = await axiosClient.get(endpoints.googleConfig);
    return response.data;
  },

  googleLogin: async (credential) => {
    try {
      const response = await axiosClient.post(endpoints.googleLogin, {
        credential,
      });
      return persistAuthSession(response?.data);
    } catch (error) {
      clearAuthStorageOnly();
      throw error;
    }
  },

  exchangeOAuth2Code: async (code) => {
    try {
      const response = await axiosClient.post(endpoints.oauth2Exchange, {
        code,
      });
      return persistAuthSession(response?.data);
    } catch (error) {
      clearAuthStorageOnly();
      throw error;
    }
  },

  signupByEmail: async (email) => {
    const emailValue = typeof email === "object" ? email.email : email;
    const response = await axiosClient.post(endpoints.signupEmail, {
      email: emailValue,
    });
    const { data } = response;
    if (data?.id || emailValue) {
      localStorage.setItem(
        "pendingVerification",
        JSON.stringify({ id: data?.id || "", email: data?.email || emailValue })
      );
    }
    return data;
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
    if (response?.data?.token && response?.data?.roles) {
      return persistAuthSession(response.data);
    }
    return response;
  },

  changePassword: async (values) => {
    const response = await axiosClient.put(endpoints.changePassword, {
      id: values.id,
      oldPassword: values.oldPassword || "",
      newPassword: values.newPassword,
      confirmNewPassword: values.confirmNewPassword || values.newPassword,
    });
    if (response?.data?.token) {
      const nextToken = response.data.token.startsWith("Bearer ")
        ? response.data.token
        : `Bearer ${response.data.token}`;
      localStorage.setItem("token", nextToken);
    }
    if (response?.data?.hasPassword) {
      const current = safeParseJSON(localStorage.getItem("user"), null);
      if (current) {
        localStorage.setItem(
          "user",
          JSON.stringify({ ...current, hasPassword: true })
        );
      }
    }
    window.dispatchEvent(new Event("auth-change"));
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
      if (isTokenExpired(token)) {
        clearAuthStorageOnly();
        return null;
      }
      return token;
    } catch {
      return null;
    }
  },

  clearExpiredSession() {
    clearAuthStorageOnly();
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
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // Ignore if GIS is not loaded
    }

    const rawToken = localStorage.getItem("token");
    const headers =
      rawToken && rawToken !== "undefined" && rawToken !== "null"
        ? {
            Authorization: rawToken.startsWith("Bearer ")
              ? rawToken
              : `Bearer ${rawToken}`,
          }
        : {};

    return axiosClient
      .post(endpoints.logout, {}, { headers })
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
