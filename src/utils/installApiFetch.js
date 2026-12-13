export const API_BASE_URL = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

let installed = false;

/**
 * Normalize relative `/api/*` requests so they work seamlessly across:
 * 1) Local Vite dev proxy (`/api` -> `localhost:5000`)
 * 2) Vercel `/api` rewrite proxy (`vercel.json` -> Render backend)
 * 3) Direct cross-origin Render API calls when `VITE_API_URL` is configured
 */
export function resolveApiUrl(inputUrl) {
  if (typeof inputUrl !== 'string') return inputUrl;
  if (API_BASE_URL && inputUrl.startsWith('/api')) {
    return `${API_BASE_URL}${inputUrl}`;
  }
  return inputUrl;
}

export function installApiFetch() {
  if (installed || typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return;
  }
  installed = true;

  const baseFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const nextInput = typeof input === 'string' ? resolveApiUrl(input) : input;
    const targetUrl = typeof nextInput === 'string' ? nextInput : (nextInput?.url || '');
    const isApiCall = targetUrl.includes('/api/') || (API_BASE_URL && targetUrl.startsWith(API_BASE_URL));

    if (!isApiCall) {
      return baseFetch(nextInput, init);
    }

    const nextInit = { ...init };
    if (!nextInit.credentials) {
      nextInit.credentials = 'include';
    }
    return baseFetch(nextInput, nextInit);
  };
}
