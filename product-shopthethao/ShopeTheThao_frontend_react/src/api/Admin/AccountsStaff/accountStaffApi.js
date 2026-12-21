import BaseApi from "api/global/baseApi";
import axiosClient from "api/global/axiosClient";

class AccountStaffApi extends BaseApi {
  constructor() {
    super("accountStaff");
  }

  async getByPageWithRole(page = 1, limit = 10, role = "ALL", filters = {}) {
    const res = await axiosClient.get(this.uri, {
      params: {
        page,
        limit,
        role,
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.status && filters.status !== "ALL" ? { status: filters.status } : {}),
        ...(filters.sortBy && filters.sortBy !== "DEFAULT" ? { sortBy: filters.sortBy } : {}),
      },
    });
    return res.data;
  }

  async updateRoles(id, payload) {
    return axiosClient.put(`${this.uri}/${encodeURIComponent(id)}/roles`, payload);
  }
}

const accountsstaffApi = new AccountStaffApi();
export default accountsstaffApi;
