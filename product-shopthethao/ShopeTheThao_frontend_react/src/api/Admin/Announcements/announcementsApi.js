import axiosClient from "api/global/axiosClient";

const announcementsApi = {
  getAll: async () => {
    const res = await axiosClient.get("/announcements/get/all");
    return Array.isArray(res.data) ? res.data : [];
  },

  getActive: async () => {
    const res = await axiosClient.get("/announcements/active");
    return res.status === 200 ? res.data : null;
  },

  getActiveTopBars: async (config = {}) => {
    const res = await axiosClient.get("/announcements/top-bar/active", config);
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload) => {
    const res = await axiosClient.post("/announcements", payload);
    return res.data;
  },

  update: async (id, payload) => {
    const res = await axiosClient.put(`/announcements/${id}`, payload);
    return res.data;
  },

  toggleActive: async (id, active) => {
    const res = await axiosClient.patch(`/announcements/${id}/toggle`, null, {
      params: active !== undefined ? { active } : {},
    });
    return res.data;
  },

  delete: async (id) => {
    const res = await axiosClient.delete(`/announcements/${id}`);
    return res.data;
  },
};

export default announcementsApi;
