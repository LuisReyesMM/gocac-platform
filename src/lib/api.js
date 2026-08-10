export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://gocac.store/api';

export const authFetch = (url, options = {}) => fetch(url, {
  ...options,
  credentials: 'include',
  headers: {
    ...(options.headers || {})
  }
});
