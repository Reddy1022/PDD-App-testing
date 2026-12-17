const SERVER_URL_KEY = 'cc_server_url';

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

export const getActiveServerOrigin = () => getCustomServerUrl();

export const getApiBaseUrl = () => {
  const origin = getActiveServerOrigin();
  if (origin) return `${origin}/api`;
  const raw = String(import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
  if (!raw || raw === '/api') return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
};

export const getSocketUrl = () => {
  const origin = getActiveServerOrigin();
  if (origin) return origin;
  const explicitSocket = String(import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '');
  if (explicitSocket) return explicitSocket;
  const apiUrl = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(apiUrl)) {
    return apiUrl.replace(/\/api$/i, '');
  }
  return undefined;
};
