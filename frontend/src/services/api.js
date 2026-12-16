import axios from 'axios';
import { getApiBaseUrl } from './serverConfig';

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    'bypass-tunnel-reminder': 'true',
  },
});

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  const token = localStorage.getItem('cc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthCheckSkip =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/change-password');

      if (!isAuthCheckSkip) {
        localStorage.removeItem('cc_token');
        window.dispatchEvent(new Event('cc:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
