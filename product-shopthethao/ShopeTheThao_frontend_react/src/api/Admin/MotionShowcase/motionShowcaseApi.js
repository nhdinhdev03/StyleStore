import axiosClient from "api/global/axiosClient";

const motionShowcaseApi = {
  getActive: async (config = {}) => {
    const res = await axiosClient.get("/motion-showcase/active", {
      ...config,
      params: { ...(config.params || {}), _t: Date.now() },
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  getAll: async () => {
    const res = await axiosClient.get("/motion-showcase/get/all", {
      params: { _t: Date.now() },
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  create: async (payload) => {
    const res = await axiosClient.post("/motion-showcase", payload);
    return res.data;
  },

  bulkAdd: async ({ productIds, tabGroup = "ALL", auraTheme = "AUTO" }) => {
    const res = await axiosClient.post("/motion-showcase/bulk-add", {
      productIds,
      tabGroup,
      auraTheme,
    });
    return res.data;
  },

  update: async (id, payload) => {
    const res = await axiosClient.put(`/motion-showcase/${id}`, payload);
    return res.data;
  },

  toggleActive: async (id, active) => {
    const res = await axiosClient.patch(`/motion-showcase/${id}/toggle`, null, {
      params: active !== undefined ? { active } : {},
    });
    return res.data;
  },

  reorder: async (orderedIds) => {
    const res = await axiosClient.patch("/motion-showcase/reorder", { orderedIds });
    return Array.isArray(res.data) ? res.data : [];
  },

  delete: async (id) => {
    const res = await axiosClient.delete(`/motion-showcase/${id}`);
    return res.data;
  },

  bulkDelete: async ({ ids = null, all = false } = {}) => {
    const res = await axiosClient.post("/motion-showcase/bulk-delete", {
      ids,
      all,
    });
    return res.data;
  },
};

export const notifyMotionShowcaseUpdated = () => {
  try {
    localStorage.setItem("stylestore_motion_showcase_updated", String(Date.now()));
  } catch {
    // Ignore storage quota errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel("stylestore_motion_showcase");
      ch.postMessage({ updatedAt: Date.now() });
      ch.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
};

export default motionShowcaseApi;
