import AsyncStorage from '@react-native-async-storage/async-storage';

export const PRODUCTION_BACKEND_URL = 'https://pdd-app-testing.onrender.com';
const CUSTOM_URL_KEY = 'cc_mobile_custom_backend_url';

let cachedOrigin = PRODUCTION_BACKEND_URL;

export const loadBackendOrigin = async () => {
  try {
    const saved = (await AsyncStorage.getItem(CUSTOM_URL_KEY)) || '';
    const cleaned = saved.trim().replace(/\/+$/, '');
    if (cleaned && /^https?:\/\/.+/i.test(cleaned)) {
      cachedOrigin = cleaned;
      return cachedOrigin;
    }
  } catch {
    // fallback to production Render URL
  }
  cachedOrigin = PRODUCTION_BACKEND_URL;
  return cachedOrigin;
};

export const setCustomBackendOrigin = async (rawUrl) => {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    await AsyncStorage.removeItem(CUSTOM_URL_KEY);
    cachedOrigin = PRODUCTION_BACKEND_URL;
    return cachedOrigin;
  }
  await AsyncStorage.setItem(CUSTOM_URL_KEY, cleaned);
  cachedOrigin = cleaned;
  return cachedOrigin;
};

export const getBackendOrigin = () => cachedOrigin || PRODUCTION_BACKEND_URL;
export const getApiBaseUrl = () => `${getBackendOrigin()}/api`;
export const getSocketUrl = () => getBackendOrigin();
