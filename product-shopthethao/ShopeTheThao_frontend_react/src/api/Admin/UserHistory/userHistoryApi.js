import axiosClient from "api/global/axiosClient";
import BaseApi from "api/global/baseApi";

class UserHistoryAPI extends BaseApi {
  constructor() {
    super("userhistory-sse");
  }

  async getAllauthactivities() {
    return axiosClient.get(this.uri + "/auth-activities");
  }

  async getAlladminactivities() {
    return axiosClient.get(this.uri + "/admin-activities");
  }

  async markAsRead(historyId) {
    return axiosClient.post(`${this.uri}/${historyId}/mark-as-read`);
  }

  async markAllAuthAsRead() {
    return axiosClient.post(`${this.uri}/mark-all-auth-as-read`);
  }

  async markAllAdminAsRead() {
    return axiosClient.post(`${this.uri}/mark-all-admin-as-read`);
  }

  async getUnreadCount() {
    return axiosClient.get(`${this.uri}/unread-count`);
  }

  async getRetentionStatus() {
    return axiosClient.get(`${this.uri}/retention`);
  }

  async updateRetentionPolicy(policy) {
    return axiosClient.put(`${this.uri}/retention`, policy);
  }

  async previewRetentionPolicy(policy) {
    return axiosClient.post(`${this.uri}/retention/preview`, policy);
  }

  async runRetentionCleanupNow(policy) {
    return axiosClient.post(`${this.uri}/retention/cleanup-now`, policy || null);
  }
}

const userHistoryApi = new UserHistoryAPI();
export default userHistoryApi;
