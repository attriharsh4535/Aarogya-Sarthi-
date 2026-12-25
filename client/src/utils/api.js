import axios from 'axios';

// Single source of truth for the API base URL
export const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Derive the server root (strip /api) for direct file/PDF URLs
export const SERVER_ROOT = API_BASE.replace(/\/api$/, '');

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mediai_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — clear storage and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('mediai_token');
      localStorage.removeItem('mediai_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
