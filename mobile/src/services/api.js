import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl, loadBackendOrigin } from '../config/env';

export const TOKEN_KEY = 'cc_auth_token';
export const USER_KEY = 'cc_auth_user';

let unauthorizedListeners = new Set();

export const onUnauthorized = (cb) => {
  unauthorizedListeners.add(cb);
  return () => unauthorizedListeners.delete(cb);
};

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 35000, // Generous timeout for Render free-tier cold start wake-up
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  if (!config.baseURL || config.baseURL.includes('undefined')) {
    await loadBackendOrigin();
  }
  config.baseURL = getApiBaseUrl();
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const cfg = err.config || {};
    const status = err.response?.status;

    // Automatic single retry on transient network timeout / Render 502-504 cold start for idempotent GETs
    const isTransient = !err.response || (status >= 502 && status <= 504);
    if (isTransient && cfg.method === 'get' && (cfg._retryCount || 0) < 2) {
      cfg._retryCount = (cfg._retryCount || 0) + 1;
      await new Promise((r) => setTimeout(r, cfg._retryCount * 1200));
      return api(cfg);
    }

    if (status === 401) {
      const url = cfg.url || '';
      const isAuthCheckSkip =
        url.includes('/auth/login') ||
        url.includes('/auth/register') ||
        url.includes('/auth/change-password');
      if (!isAuthCheckSkip) {
        await AsyncStorage.removeItem(TOKEN_KEY);
        unauthorizedListeners.forEach((cb) => cb());
      }
    }
    return Promise.reject(err);
  }
);

export const classifyApiError = (err, fallback = 'Request failed. Please try again.') => {
  if (!err?.response) {
    if (err?.code === 'ECONNABORTED') {
      return {
        isNetworkError: true,
        message: 'Backend is waking up or timed out. Please retry in a few seconds.',
      };
    }
    return {
      isNetworkError: true,
      message: 'Network request failed — server unreachable. Check your internet connection.',
    };
  }
  return {
    isNetworkError: false,
    status: err.response.status,
    message: err.response?.data?.message || fallback,
  };
};

export const checkBackendHealth = async () => {
  await loadBackendOrigin();
  const { data } = await api.get('/health', { timeout: 25000 });
  return data;
};

export default api;
