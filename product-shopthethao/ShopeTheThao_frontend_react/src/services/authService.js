import authApi from "api/Admin/Auth/auth";

class AuthService {
  static async login(credentials) {
    try {
      return await authApi.getLogin(credentials);
    } catch (error) {
      throw new Error(error.response?.data?.message || "Đăng nhập thất bại");
    }
  }

  static setUserData(data) {
    if (data?.token) localStorage.setItem("token", data.token);
    if (data?.user) localStorage.setItem("user", JSON.stringify(data.user));
    if (data?.roles) localStorage.setItem("roles", JSON.stringify(data.roles));
    window.dispatchEvent(new Event("auth-change"));
  }

  static clearUserData() {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    localStorage.removeItem("roles");
    window.dispatchEvent(new Event("auth-change"));
  }

  static getUserData() {
    return authApi.getUserData();
  }

  static isAuthenticated() {
    return authApi.isAuthenticated();
  }

  static hasRole(role) {
    return authApi.hasRole(role);
  }

  static logout() {
    return authApi.logout();
  }
}

export default AuthService;
