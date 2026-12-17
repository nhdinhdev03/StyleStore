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
}

const accountsUserApi = new AccountsUser();
export default accountsUserApi;
