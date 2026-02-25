import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kalis_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('kalis_token');
      localStorage.removeItem('kalis_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// Shops
export const shopAPI = {
  getAll: () => api.get('/shops'),
  getById: (id) => api.get(`/shops/${id}`),
  create: (data) => api.post('/shops', data),
  update: (id, data) => api.put(`/shops/${id}`, data),
  delete: (id) => api.delete(`/shops/${id}`),
  getStats: (id) => api.get(`/shops/${id}/stats`),
};

// Products
export const productAPI = {
  getAll: (shopId, params = {}) => api.get('/products', { params: { shop_id: shopId, ...params } }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  getMovements: (id) => api.get(`/products/${id}/movements`),
  getCategories: (shopId) => api.get('/products/categories', { params: { shop_id: shopId } }),
  createCategory: (data) => api.post('/products/categories', data),
  deleteCategory: (id) => api.delete(`/products/categories/${id}`),
  getLowStock: (shopId) => api.get('/products/low-stock', { params: { shop_id: shopId } }),
};

// Clients
export const clientAPI = {
  getAll: (shopId, params = {}) => api.get('/clients', { params: { shop_id: shopId, ...params } }),
  getById: (id) => api.get(`/clients/${id}`),
  create: (data) => api.post('/clients', data),
  update: (id, data) => api.put(`/clients/${id}`, data),
  delete: (id) => api.delete(`/clients/${id}`),
};

// Sales
export const saleAPI = {
  getAll: (shopId, params = {}) => api.get('/sales', { params: { shop_id: shopId, ...params } }),
  getById: (id) => api.get(`/sales/${id}`),
  createCash: (data) => api.post('/sales/cash', data),
  createInstallment: (data) => api.post('/sales/installment', data),
};

// Payments
export const paymentAPI = {
  record: (data) => api.post('/payments', data),
  getBySale: (saleId) => api.get(`/payments/sale/${saleId}`),
  getOverdue: (shopId) => api.get('/payments/overdue', { params: { shop_id: shopId } }),
  getUpcoming: (shopId, days) => api.get('/payments/upcoming', { params: { shop_id: shopId, days } }),
  getRecovery: (shopId) => api.get('/payments/recovery', { params: { shop_id: shopId } }),
};

// Dashboard
export const dashboardAPI = {
  getOverview: (shopId) => api.get('/dashboard', { params: { shop_id: shopId } }),
  getChart: (shopId, period) => api.get('/dashboard/chart', { params: { shop_id: shopId, period } }),
};

// Admin
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  getShops: () => api.get('/admin/shops'),
  toggleUser: (id) => api.put(`/admin/users/${id}/toggle`),
  toggleShop: (id) => api.put(`/admin/shops/${id}/toggle`),
  getStats: () => api.get('/admin/stats'),
};

export default api;
