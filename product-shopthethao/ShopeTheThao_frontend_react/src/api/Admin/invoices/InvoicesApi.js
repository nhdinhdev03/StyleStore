import BaseApi from "api/global/baseApi";
import axiosClient from "api/global/axiosClient";

class InvoicesApi extends BaseApi {
  constructor() {
    super("invoice");
  }
  async getById(id) {
    return axiosClient.get(`${this.uri}/get/${id}`);
  }

  async getStatusCounts() {
    try {
      const response = await axiosClient.get(`${this.uri}/counts`);
      return response.data || { pending: 0, shipping: 0, delivered: 0, cancelled: 0 };
    } catch (error) {
      console.error("Error fetching invoice counts:", error);
      return null;
    }
  }

  async getByStatusEndpoint(endpoint, page = 1, limit = 10, filters = {}) {
    const params = {
      page,
      limit,
      ...(filters.search ? { search: filters.search } : {}),
      ...(filters.payment && filters.payment !== "ALL" ? { payment: filters.payment } : {}),
      ...(filters.sortBy && filters.sortBy !== "NEWEST" ? { sortBy: filters.sortBy } : {}),
    };
    try {
      const response = await axiosClient.get(`${this.uri}/${endpoint}`, { params });
      return {
        data: response.data?.data || [],
        totalItems: response.data?.totalItems || 0,
        totalPages: response.data?.totalPages || 0,
      };
    } catch (error) {
      console.error(`Error fetching ${endpoint} invoices:`, error);
      return { data: [], totalItems: 0, totalPages: 0 };
    }
  }

  async getPending(page = 1, limit = 5, filters = {}) {
    return this.getByStatusEndpoint("pending", page, limit, filters);
  }

  async getShipping(page = 1, limit = 5, filters = {}) {
    return this.getByStatusEndpoint("shipping", page, limit, filters);
  }

  async getDelivered(page = 1, limit = 5, filters = {}) {
    return this.getByStatusEndpoint("delivered", page, limit, filters);
  }

  async getCancelled(page = 1, limit = 5, filters = {}) {
    return this.getByStatusEndpoint("cancelled", page, limit, filters);
  }

  async updateStatus(id, { status, cancelReasonId, note }) {
    if (!status) {
      throw new Error("Status is required");
    }
    return this.update(`${id}/status`, { status, cancelReasonId, note });
  }
}

const invoicesApi = new InvoicesApi();
export default invoicesApi;

