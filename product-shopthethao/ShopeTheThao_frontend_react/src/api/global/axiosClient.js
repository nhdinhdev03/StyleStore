import axios from "axios";
import { API_BASE_URL } from "config/env";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use(
  (config) => {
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
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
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
            },
          })
        );
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
