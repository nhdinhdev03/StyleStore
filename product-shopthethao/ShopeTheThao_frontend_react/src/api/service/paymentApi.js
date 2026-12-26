import axiosClient from "api/global/axiosClient";

const paymentApi = {
  getConfig: async () => {
    const res = await axiosClient.get("/payments/config");
    return res.data;
  },

  getByInvoice: async (invoiceId) => {
    const res = await axiosClient.get(`/payments/invoice/${invoiceId}`);
    return res.data;
  },

  getInvoiceEvents: async (invoiceId) => {
    const res = await axiosClient.get(`/payments/invoice/${invoiceId}/events`);
    return Array.isArray(res.data) ? res.data : [];
  },

  getByCode: async (paymentCode) => {
    const res = await axiosClient.get(`/payments/${encodeURIComponent(paymentCode)}`);
    return res.data;
  },

  retryPayment: async (invoiceId) => {
    const res = await axiosClient.post(`/payments/invoice/${invoiceId}/retry`);
    return res.data;
  },

  cancelPayment: async (paymentCode) => {
    const res = await axiosClient.post(`/payments/${encodeURIComponent(paymentCode)}/cancel`);
    return res.data;
  },

  getCheckoutForm: async (paymentCode) => {
    const res = await axiosClient.get(`/payments/${encodeURIComponent(paymentCode)}/checkout-form`);
    return res.data;
  },

  simulateSandbox: async (paymentCode, outcome = "PAID") => {
    const res = await axiosClient.post(
      `/payments/${encodeURIComponent(paymentCode)}/sandbox-simulate`,
      { outcome }
    );
    return res.data;
  },

  adminList: async (params = {}) => {
    const res = await axiosClient.get("/payments/admin", { params });
    return res.data;
  },

  adminEvents: async (paymentId) => {
    const res = await axiosClient.get(`/payments/admin/${paymentId}/events`);
    return Array.isArray(res.data) ? res.data : [];
  },

  adminReconcile: async (paymentId) => {
    const res = await axiosClient.post(`/payments/admin/${paymentId}/reconcile`);
    return res.data;
  },

  adminRefund: async (paymentId, note = "") => {
    const res = await axiosClient.post(`/payments/admin/${paymentId}/refund`, { note });
    return res.data;
  },
};

export default paymentApi;
