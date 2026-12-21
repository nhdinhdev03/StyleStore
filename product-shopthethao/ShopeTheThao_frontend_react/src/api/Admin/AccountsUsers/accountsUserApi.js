import axiosClient from "api/global/axiosClient";
import BaseApi from "api/global/baseApi";

class AccountsUser extends BaseApi {
  constructor() {
    super("accounts");
  }

  async getSummary() {
    const res = await axiosClient.get(`${this.uri}/summary`);
    return res.data;
  }

  async getByPageWithFilters(page = 1, limit = 10, filters = {}) {
    const params = {
      page,
      limit,
      role: filters.role || "USER",
      ...(filters.search ? { search: filters.search } : {}),
      ...(filters.status && filters.status !== "ALL" ? { status: filters.status } : {}),
      ...(filters.verified && filters.verified !== "ALL" ? { verified: filters.verified } : {}),
      ...(filters.sortBy && filters.sortBy !== "DEFAULT" ? { sortBy: filters.sortBy } : {}),
    };
    const res = await axiosClient.get(this.uri, { params });
    return res.data;
  }
}

const accountsUserApi = new AccountsUser();
export default accountsUserApi;
