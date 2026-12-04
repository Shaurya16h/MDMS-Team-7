import axios from "axios";

const BASE_URL = "/api";

const API = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use((config) => {
  const token =
    sessionStorage.getItem("mdms.token") || localStorage.getItem("mdms.token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
export default API;
