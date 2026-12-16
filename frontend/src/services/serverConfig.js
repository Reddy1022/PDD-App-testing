const SERVER_URL_KEY = 'cc_server_url';

export const isNativeApp = () => {
  try {
    return Boolean(window.Capacitor?.isNativePlatform?.());
  } catch {
    return false;
  }
};

export const getDefaultMobileServerUrl = () =>
  (import.meta.env.VITE_MOBILE_SERVER_URL || 'http://172.20.10.2:5000').replace(/\/+$/, '');

export const getCustomServerUrl = () => {
  try {
    return (localStorage.getItem(SERVER_URL_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
};

export const setCustomServerUrl = (rawUrl) => {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (cleaned) {
    localStorage.setItem(SERVER_URL_KEY, cleaned);
  } else {
    localStorage.removeItem(SERVER_URL_KEY);
  }
  window.dispatchEvent(new Event('cc:server-url-changed'));
  return cleaned;
};

export const getActiveServerOrigin = () => {
  const custom = getCustomServerUrl();
  if (custom) return custom;
  if (isNativeApp()) return getDefaultMobileServerUrl();
  return '';
};

export const getApiBaseUrl = () => {
  const origin = getActiveServerOrigin();
  if (origin) return `${origin}/api`;
  return import.meta.env.VITE_API_URL || '/api';
};

export const getSocketUrl = () => {
  const origin = getActiveServerOrigin();
  if (origin) return origin;
  return import.meta.env.VITE_SOCKET_URL || undefined;
};
