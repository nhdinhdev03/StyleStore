import axiosClient from "api/global/axiosClient";

const vouchersApi = {
  getAll: async () => {
    const res = await axiosClient.get("/vouchers/get/all");
    return Array.isArray(res.data) ? res.data : [];
  },

  getActive: async () => {
    const res = await axiosClient.get("/vouchers/active");
    return Array.isArray(res.data) ? res.data : [];
  },

  validate: async (code, subtotal = 0) => {
    const res = await axiosClient.get("/vouchers/validate", {
      params: {
        code: String(code || "").trim().toUpperCase(),
        subtotal: Number(subtotal) || 0,
      },
    });
    return res.data;
  },

  create: async (payload) => {
    const res = await axiosClient.post("/vouchers", payload);
    return res.data;
  },

  update: async (id, payload) => {
    const res = await axiosClient.put(`/vouchers/${id}`, payload);
    return res.data;
  },

  delete: async (id) => {
    const res = await axiosClient.delete(`/vouchers/${id}`);
    return res.data;
  },
};

export default vouchersApi;
