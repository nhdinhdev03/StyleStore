import axiosClient from "api/global/axiosClient";

let provincesCache = null;
let provincesInFlight = null;
const wardsCache = new Map();
const wardsInFlight = new Map();
let metadataCache = null;

const locationApi = {
  async getProvinces() {
    if (Array.isArray(provincesCache) && provincesCache.length > 0) {
      return provincesCache;
    }
    if (provincesInFlight) {
      return provincesInFlight;
    }
    provincesInFlight = axiosClient
      .get("/locations/provinces")
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        if (list.length > 0) {
          provincesCache = list;
        }
        return list;
      })
      .finally(() => {
        provincesInFlight = null;
      });
    return provincesInFlight;
  },

  async getWardsByProvince(provinceCode) {
    const code = String(provinceCode || "").trim();
    if (!code) return [];
    if (wardsCache.has(code)) {
      return wardsCache.get(code);
    }
    if (wardsInFlight.has(code)) {
      return wardsInFlight.get(code);
    }
    const req = axiosClient
      .get(`/locations/provinces/${encodeURIComponent(code)}/wards`)
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        if (list.length > 0) {
          wardsCache.set(code, list);
        }
        return list;
      })
      .finally(() => {
        wardsInFlight.delete(code);
      });
    wardsInFlight.set(code, req);
    return req;
  },

  async getMetadata() {
    if (metadataCache) return metadataCache;
    const res = await axiosClient.get("/locations/metadata");
    if (res?.data && typeof res.data === "object") {
      metadataCache = res.data;
    }
    return metadataCache;
  },

  // Customer Address Book CRUD (/api/account-addresses/me)
  async getMyAddresses() {
    const res = await axiosClient.get("/account-addresses/me");
    return Array.isArray(res?.data) ? res.data : [];
  },

  async createMyAddress(payload) {
    const res = await axiosClient.post("/account-addresses/me", payload);
    return res?.data;
  },

  async updateMyAddress(id, payload) {
    const res = await axiosClient.put(`/account-addresses/me/${id}`, payload);
    return res?.data;
  },

  async setDefaultAddress(id) {
    const res = await axiosClient.put(`/account-addresses/me/${id}/default`);
    return res?.data;
  },

  async deleteMyAddress(id) {
    const res = await axiosClient.delete(`/account-addresses/me/${id}`);
    return res?.data;
  },
};

export default locationApi;
