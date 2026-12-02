const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export function apiFetch(path, options = {}) {
  if (!path.startsWith('/api/')) throw new Error('Ruta de API inválida');
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem('token');
  if (token) headers.set('Authorization', 'Bearer ' + token);
  return fetch(base + path, { ...options, headers });
}
