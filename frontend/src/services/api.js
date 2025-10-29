import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance with optimized settings
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3000/api',
  timeout: 10000, // Reduced timeout for faster failures
  maxRedirects: 3,
  maxContentLength: 50000000, // 50MB limit
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    } else if (error.response?.status >= 500) {
      toast.error('Server error occurred. Please try again.');
    } else if (error.response?.data?.message) {
      toast.error(error.response.data.message);
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
  
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },
  
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  
  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    return response.data;
  },
};

// Audit API
export const auditAPI = {
  // Get audit entries with filtering and pagination
  getEntries: async (params = {}) => {
    const response = await api.get('/audit/entries', { params });
    return response.data;
  },
  
  // Get specific audit entry
  getEntry: async (id) => {
    const response = await api.get(`/audit/entries/${id}`);
    return response.data;
  },
  
  // Log new audit entry
  logEntry: async (auditData) => {
    const response = await api.post('/audit/log', auditData);
    return response.data;
  },
  
  // Mark entry as reviewed
  reviewEntry: async (id, reviewData) => {
    const response = await api.put(`/audit/entries/${id}/review`, reviewData);
    return response.data;
  },
  
  // Get audit statistics
  getStats: async (timeRange = 24) => {
    const response = await api.get('/audit/stats', { params: { timeRange } });
    return response.data;
  },
  
  // Get user access patterns
  getUserPattern: async (userId, days = 30) => {
    const response = await api.get(`/audit/user/${userId}/pattern`, { params: { days } });
    return response.data;
  },
  
  // Get anomaly trends (mock for now)
  getAnomalyTrends: async () => {
    // This would be a real API endpoint
    return Promise.resolve({
      data: [
        { time: '00:00', anomalies: 2, total: 45 },
        { time: '04:00', anomalies: 1, total: 23 },
        { time: '08:00', anomalies: 8, total: 156 },
        { time: '12:00', anomalies: 12, total: 234 },
        { time: '16:00', anomalies: 6, total: 189 },
        { time: '20:00', anomalies: 3, total: 87 },
      ]
    });
  },
};

// AI API
export const aiAPI = {
  // Analyze single audit entry
  analyzeSingle: async (auditData) => {
    const response = await api.post('/ai/analyze', auditData);
    return response.data;
  },
  
  // Batch analyze multiple entries
  batchAnalyze: async (auditEntries) => {
    const response = await api.post('/ai/batch-analyze', { entries: auditEntries });
    return response.data;
  },
  
  // Get AI explanation for specific entry
  getExplanation: async (auditId) => {
    const response = await api.get(`/ai/explain/${auditId}`);
    return response.data;
  },
  
  // Get model metrics
  getModelMetrics: async () => {
    const response = await api.get('/ai/metrics');
    return response.data;
  },
  
  // Retrain model
  retrainModel: async (timeRangeHours = 168) => {
    const response = await api.post('/ai/retrain', { timeRangeHours });
    return response.data;
  },
  
  // Get global explanations
  getGlobalExplanations: async () => {
    const response = await api.get('/ai/global-explanations');
    return response.data;
  },
};

// Blockchain API
export const blockchainAPI = {
  // Get blockchain status
  getStatus: async () => {
    const response = await api.get('/blockchain/status');
    return response.data;
  },
  
  // Get audit entry from blockchain
  getAuditEntry: async (auditId) => {
    const response = await api.get(`/blockchain/audit/${auditId}`);
    return response.data;
  },
  
  // Verify audit integrity
  verifyIntegrity: async (auditId) => {
    const response = await api.post(`/blockchain/verify/${auditId}`);
    return response.data;
  },
  
  // Get blockchain metrics
  getMetrics: async () => {
    const response = await api.get('/blockchain/metrics');
    return response.data;
  },
  
  // Get transaction history
  getTransactionHistory: async (params = {}) => {
    const response = await api.get('/blockchain/transactions', { params });
    return response.data;
  },
};

// Dashboard API
export const dashboardAPI = {
  // Get dashboard overview
  getOverview: async () => {
    const response = await api.get('/dashboard/overview');
    return response.data;
  },
  
  // Get real-time metrics
  getRealTimeMetrics: async () => {
    const response = await api.get('/dashboard/realtime');
    return response.data;
  },
  
  // Get compliance report
  getComplianceReport: async (startDate, endDate) => {
    const response = await api.get('/dashboard/compliance', {
      params: { startDate, endDate }
    });
    return response.data;
  },
  
  // Export audit data
  exportAuditData: async (params = {}) => {
    const response = await api.get('/dashboard/export', {
      params,
      responseType: 'blob'
    });
    return response.data;
  },
};

// Settings API
export const settingsAPI = {
  // Get system settings
  getSettings: async () => {
    const response = await api.get('/settings');
    return response.data;
  },
  
  // Update settings
  updateSettings: async (settings) => {
    const response = await api.put('/settings', settings);
    return response.data;
  },
  
  // Get alert configurations
  getAlertConfig: async () => {
    const response = await api.get('/settings/alerts');
    return response.data;
  },
  
  // Update alert configurations
  updateAlertConfig: async (config) => {
    const response = await api.put('/settings/alerts', config);
    return response.data;
  },
  
  // Test alert system
  testAlert: async (alertType) => {
    const response = await api.post('/settings/test-alert', { alertType });
    return response.data;
  },
};

// Utility functions
export const apiUtils = {
  // Format error message
  formatError: (error) => {
    if (error.response?.data?.message) {
      return error.response.data.message;
    } else if (error.message) {
      return error.message;
    } else {
      return 'An unexpected error occurred';
    }
  },
  
  // Check if user is authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('authToken');
  },
  
  // Get auth token
  getAuthToken: () => {
    return localStorage.getItem('authToken');
  },
  
  // Set auth token
  setAuthToken: (token) => {
    localStorage.setItem('authToken', token);
  },
  
  // Remove auth token
  removeAuthToken: () => {
    localStorage.removeItem('authToken');
  },
  
  // Format date for API
  formatDate: (date) => {
    return date.toISOString();
  },
  
  // Parse API date
  parseDate: (dateString) => {
    return new Date(dateString);
  },
};

export default api;