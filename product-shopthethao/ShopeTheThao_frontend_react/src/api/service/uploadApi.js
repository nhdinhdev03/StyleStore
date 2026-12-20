import axiosClient from "api/global/axiosClient";
import { toast as message } from "components/ui/Toast";
import { getUploadImageUrl } from "config/env";

const url = "upload";
const headers = {
  headers: {
    "Content-Type": "multipart/form-data",
  },
};

const uploadApi = {
  post: async (originFileObj) => {
    const formData = new FormData();
    formData.append("file_to_upload", originFileObj);
    const dataUpload = await axiosClient.post(url, formData, headers);
    if (dataUpload?.data?.error) {
      message.error(dataUpload.data.error);
      return null;
    }
    return dataUpload?.data?.fieldName || null;
  },

  fromUrl: async (imageUrl) => {
    const dataUpload = await axiosClient.post(`${url}/from-url`, {
      url: String(imageUrl || "").trim(),
    });
    if (dataUpload?.data?.error) {
      message.error(dataUpload.data.error);
      return null;
    }
    return dataUpload?.data?.fieldName || null;
  },

  put: async (imgName, originFileObj) => {
    const formData = new FormData();
    formData.append("file_to_upload", originFileObj);
    const dataUpload = await axiosClient.put(
      `${url}/${imgName}`,
      formData,
      headers
    );
    if (dataUpload?.data?.error) {
      message.error(dataUpload.data.error);
      return null;
    }
    return dataUpload?.data?.fieldName || null;
  },

  get: (imageName) => getUploadImageUrl(imageName),

  delete: async (nameImage) => axiosClient.delete(`${url}/${nameImage}`),
};

export default uploadApi;
