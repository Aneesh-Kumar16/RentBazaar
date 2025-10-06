import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  verifyToken: (token) => api.get('/api/auth/verify', {
    headers: { Authorization: `Bearer ${token}` }
  }),
};

// Admin API
export const adminAPI = {
  // Dashboard stats
  getDashboardStats: () => api.get('/api/admin/dashboard/stats'),
  getRecentActivity: () => api.get('/api/admin/dashboard/activity'),
  
  // Users
  getUsers: (params) => api.get('/api/admin/users', { params }),
  getUserById: (id) => api.get(`/api/admin/users/${id}`),
  updateUserStatus: (id, status) => api.patch(`/api/admin/users/${id}/status`, { status }),
  suspendUser: (id, reason) => api.post(`/api/admin/users/${id}/suspend`, { reason }),
  activateUser: (id) => api.post(`/api/admin/users/${id}/activate`),
  deleteUser: (id) => api.delete(`/api/admin/users/${id}`),
  
  // Products
  getProducts: (params) => api.get('/api/admin/products', { params }),
  getProductById: (id) => api.get(`/api/admin/products/${id}`),
  approveProduct: (id) => api.patch(`/api/admin/products/${id}/approve`),
  rejectProduct: (id, reason) => api.patch(`/api/admin/products/${id}/reject`, { reason }),
  deleteProduct: (id) => api.delete(`/api/admin/products/${id}`),
  
  // Rentals
  getRentals: (params) => api.get('/api/admin/rentals', { params }),
  getRentalById: (id) => api.get(`/api/admin/rentals/${id}`),
  updateRentalStatus: (id, status) => api.patch(`/api/admin/rentals/${id}/status`, { status }),
  interveneRental: (id, action) => api.post(`/api/admin/rentals/${id}/intervene`, { action }),
  
  // Payments
  getPayments: (params) => api.get('/api/admin/payments', { params }),
  getPaymentById: (id) => api.get(`/api/admin/payments/${id}`),
  getPaymentStats: () => api.get('/api/admin/payments/stats'),
  updatePaymentStatus: (id, status, notes) => api.patch(`/api/admin/payments/${id}/status`, { paymentStatus: status, adminNotes: notes }),
  getPaymentReceipt: (id) => api.get(`/api/admin/payments/${id}/receipt`),
  
  // Reports
  getReports: (params) => api.get('/api/admin/reports', { params }),
  getReportById: (id) => api.get(`/api/admin/reports/${id}`),
  updateReportStatus: (id, status, notes) => api.patch(`/api/admin/reports/${id}`, { status, adminNotes: notes }),
  escalateReport: (id, priority) => api.post(`/api/admin/reports/${id}/escalate`, { priority }),
  
  
  // Communications
  getChatMessages: (params) => api.get('/api/admin/communications/chat', { params }),
  sendAnnouncement: (data) => api.post('/api/admin/communications/announcements', data),
  getSupportTickets: (params) => api.get('/api/admin/communications/tickets', { params }),
  updateTicketStatus: (id, status) => api.patch(`/api/admin/communications/tickets/${id}`, { status }),
  
  // Analytics
  getUserAnalytics: (params) => api.get('/api/admin/analytics/users', { params }),
  getProductAnalytics: (params) => api.get('/api/admin/analytics/products', { params }),
  getGeographicAnalytics: (params) => api.get('/api/admin/analytics/geographic', { params }),
  
  // System
  getActivityLogs: (params) => api.get('/api/admin/system/logs', { params }),
  exportData: (type, params) => api.get(`/api/admin/export/${type}`, { params, responseType: 'blob' })
};

export default api;
