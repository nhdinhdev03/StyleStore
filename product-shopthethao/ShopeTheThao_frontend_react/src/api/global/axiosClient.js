import axios from "axios";
import { API_BASE_URL } from "config/env";
import { networkStatus } from "utils/networkStatus";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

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
  (error) => {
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
      const hadToken = Boolean(localStorage.getItem("token"));
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      localStorage.removeItem("roles");
      window.dispatchEvent(new Event("auth-change"));
      if (hadToken) {
        window.dispatchEvent(
          new CustomEvent("auth-expired", {
            detail: {
              message:
                error.response?.data?.message ||
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
              code: error.response?.data?.code || null,
            },
          })
        );
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
