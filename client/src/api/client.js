import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "";
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

export const getApiErrorMessage = (error, fallback = "Something went wrong.") => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === "ERR_NETWORK" || !error?.response) {
    return "Cannot reach the InsightBoard backend server. Make sure the server is running on port 5000.";
  }
  return error?.message || fallback;
};

export const checkHealth = async () => {
  const { data } = await api.get("/api/health");
  return data;
};

export const fetchDatasets = async () => {
  const { data } = await api.get("/api/csv");
  return Array.isArray(data) ? data : [];
};

export const uploadDatasetFile = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/api/csv/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const saveJsonDataset = async (name, rows) => {
  const { data } = await api.post("/api/csv/json", { name, data: rows });
  return data;
};

export const deleteDatasetById = async (id) => {
  const { data } = await api.delete(`/api/csv/${id}`);
  return data;
};

export const loginUser = async ({ username, password }) => {
  const { data } = await api.post("/api/auth/login", { username, password });
  return data;
};

export const signupUser = async ({ username, password }) => {
  const { data } = await api.post("/api/auth/signup", { username, password });
  return data;
};

export default api;
