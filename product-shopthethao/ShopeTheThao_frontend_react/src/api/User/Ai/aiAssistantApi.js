import axiosClient from "api/global/axiosClient";

const aiAssistantApi = {
  getStatus: () => axiosClient.get("/ai/status"),
  chat: (payload) => axiosClient.post("/ai/chat", payload),
};

export default aiAssistantApi;
