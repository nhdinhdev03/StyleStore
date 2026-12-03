import axiosClient from "api/global/axiosClient";
import BaseApi from "api/global/baseApi";

class Feedback extends BaseApi {
  constructor() {
    super("feedback");
  }

  async create(data) {
    return axiosClient.post(`${this.uri}/submit`, data, {
      timeout: 8000,
    });
  }
}

const feedbackApi = new Feedback();
export default feedbackApi;
