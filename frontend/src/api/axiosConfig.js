import axios from "axios";
import { API_BASE_URL } from "../utils/Appconstants";
import { getToken, clearAuth } from "../utils/tokenHelper";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json", //@requestBody annotation work  -> parse body as JSON
  },
});

//  REQUEST interceptor 
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

//RESPONSE interceptor 
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
  if (!window.location.pathname.includes('/login')) {
    clearAuth();
    window.location.href = "/login";
  }
}
    return Promise.reject(error);
  }
);

export default axiosInstance;