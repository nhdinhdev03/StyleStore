import axiosClient from "api/global/axiosClient";

const trashApi = {
  async getAll(module = "ALL", search = "") {
    const res = await axiosClient.get("trash", {
      params: { module, search },
    });
    return res.data;
  },

  async restore(module, id) {
    const res = await axiosClient.post(
      `trash/${encodeURIComponent(module)}/${encodeURIComponent(id)}/restore`
    );
    return res.data;
  },

  async permanentDelete(module, id) {
    const res = await axiosClient.delete(
      `trash/${encodeURIComponent(module)}/${encodeURIComponent(id)}/permanent`
    );
    return res.data;
  },
};

export default trashApi;
