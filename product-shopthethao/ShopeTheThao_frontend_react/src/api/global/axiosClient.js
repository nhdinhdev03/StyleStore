import axios from "axios";
import { API_BASE_URL } from "config/env";
import { networkStatus } from "utils/networkStatus";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const AUTH_NO_REFRESH_PATHS = [
  "/auth/signin",
  "/auth/refreshtoken",
  "/auth/logout",
  "/auth/google",
  "/auth/oauth2/exchange",
  "/auth/login-otp",
  "/auth/signup",
  "/auth/verify-account",
  "/auth/reset-password",
  "/auth/forgot-password",
  "/auth/regenerate-otp",
];

const NON_REFRESHABLE_ERROR_CODES = new Set([
  "ACCOUNT_RESTRICTED",
  "ACCOUNT_DISABLED",
  "ACCOUNT_LOCKED",
]);

const isAuthNoRefreshUrl = (url = "") => {
  const normalized = String(url || "").toLowerCase();
  return AUTH_NO_REFRESH_PATHS.some((path) => normalized.includes(path));
};

const clearLocalAuthAndNotify = (error, shouldNotifyExpired) => {
  const hadToken = Boolean(localStorage.getItem("token"));
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
  localStorage.removeItem("roles");
  window.dispatchEvent(new Event("ss:auth-cleared"));
  window.dispatchEvent(new Event("auth-change"));
  if (shouldNotifyExpired && hadToken) {
    window.dispatchEvent(
      new CustomEvent("auth-expired", {
        detail: {
          message:
            error?.response?.data?.message ||
            "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
          code: error?.response?.data?.code || null,
        },
      })
    );
  }
};

let refreshPromise = null;

const requestRefreshedAccessToken = () => {
  if (refreshPromise) return refreshPromise;
  const cleanBase = API_BASE_URL.replace(/\/+$/, "");
  refreshPromise = axios
    .post(
      `${cleanBase}/auth/refreshtoken`,
      {},
      {
        withCredentials: true,
        timeout: 10000,
        headers: { "Content-Type": "application/json" },
      }
    )
    .then((res) => {
      const raw = res?.data?.accessToken || res?.data?.token;
      if (!raw || typeof raw !== "string") {
        throw new Error("Invalid refresh response");
      }
      const formatted = raw.startsWith("Bearer ") ? raw : `Bearer ${raw}`;
      localStorage.setItem("token", formatted);
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("roles");
      window.dispatchEvent(
        new CustomEvent("ss:token-refreshed", { detail: { token: formatted } })
      );
      window.dispatchEvent(new Event("auth-change"));
      return formatted;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
};

axiosClient.interceptors.request.use(
  (config) => {
    config._ssStartTime =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const token = localStorage.getItem("token");
      if (token && token !== "undefined" && token !== "null") {
        config.headers.Authorization = token.startsWith("Bearer ")
          ? token
          : `Bearer ${token}`;
      }
    } catch (error) {
      console.error("Không thể thiết lập header xác thực:", error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => {
    const start = response.config?._ssStartTime;
    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    const latency = typeof start === "number" ? now - start : null;
    networkStatus.reportSuccess(latency);
    return response;
  },
  async (error) => {
    if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    const httpStatus = error.response?.status;
    if (httpStatus && httpStatus < 500) {
      const start = error.config?._ssStartTime;
      const now =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      networkStatus.reportSuccess(
        typeof start === "number" ? now - start : null
      );
    } else {
      const classified = networkStatus.reportFailure(error);
      if (classified) {
        error.isNetworkError = classified.isNetworkError;
        error.isTimeout = classified.isTimeout;
        error.userMessage = classified.message;
      }
    }

    if (httpStatus === 401) {
      const originalRequest = error.config || {};
      const errorCode = error.response?.data?.code || null;
      const skipRefresh =
        originalRequest._retry ||
        isAuthNoRefreshUrl(originalRequest.url) ||
        (errorCode && NON_REFRESHABLE_ERROR_CODES.has(errorCode));

      if (!skipRefresh && localStorage.getItem("token")) {
        originalRequest._retry = true;
        try {
          const freshToken = await requestRefreshedAccessToken();
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = freshToken;
          return axiosClient(originalRequest);
        } catch (refreshError) {
          clearLocalAuthAndNotify(error, true);
          return Promise.reject(refreshError);
        }
      }

      if (!isAuthNoRefreshUrl(originalRequest.url)) {
        clearLocalAuthAndNotify(error, true);
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
