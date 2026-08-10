export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://gocac.store/api';

export const getToken = () => localStorage.getItem('token');

export const authHeaders = (extra = {}) => {
  const token = getToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};
