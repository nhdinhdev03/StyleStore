import axiosClient from "api/global/axiosClient";

const heroSlidesApi = {
  getActive: async (config = {}) => {
    const res = await axiosClient.get("/hero-slides/active", {
      ...config,
      params: { ...(config.params || {}), _t: Date.now() },
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  getAll: async () => {
    const res = await axiosClient.get("/hero-slides/get/all", {
      params: { _t: Date.now() },
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload) => {
    const res = await axiosClient.post("/hero-slides", payload);
    return res.data;
  },

  update: async (id, payload) => {
    const res = await axiosClient.put(`/hero-slides/${id}`, payload);
    return res.data;
  },

  toggleActive: async (id, active) => {
    const res = await axiosClient.patch(`/hero-slides/${id}/toggle`, null, {
      params: active !== undefined ? { active } : {},
    });
    return res.data;
  },

  reorder: async (orderedIds) => {
    const res = await axiosClient.patch("/hero-slides/reorder", { orderedIds });
    return Array.isArray(res.data) ? res.data : [];
  },

  delete: async (id) => {
    const res = await axiosClient.delete(`/hero-slides/${id}`);
    return res.data;
  },
};

export default heroSlidesApi;
