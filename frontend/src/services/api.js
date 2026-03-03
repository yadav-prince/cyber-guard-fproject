import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// ===== Auth APIs =====
export const registerUser = (data) => API.post('/auth/register', data);
export const loginUser = (data) => API.post('/auth/login', data);
export const getProfile = () => API.get('/auth/profile');
export const updateProfile = (data) => API.put('/auth/profile', data);

// ===== Transaction APIs =====
export const submitTransaction = (data) => API.post('/transaction', data);
export const getTransactions = (userId) => API.get(`/transactions/${userId}`);

// ===== Fraud Detection =====
export const analyzeFraud = (data) => API.post('/fraud/analyze', data);
export const batchAnalyze = (data) => API.post('/fraud/batch', data);
export const getFraudHistory = (page = 1) => API.get(`/fraud/history?page=${page}`);

// ===== Admin APIs =====
export const getAnalytics = () => API.get('/admin/analytics');
export const getRealtimeAnalytics = () => API.get('/admin/analytics/realtime');
export const getFraudTypes = () => API.get('/admin/analytics/fraud-types');
export const getTimeline = () => API.get('/admin/analytics/timeline');
export const blockUser = (id) => API.put(`/admin/block-user/${id}`);
export const unblockUser = (id) => API.put(`/admin/unblock-user/${id}`);
export const suspendUser = (id) => API.put(`/admin/suspend-user/${id}`);
export const changeUserRole = (id, role) => API.put(`/admin/change-role/${id}`, { role });
export const deleteUser = (id) => API.delete(`/admin/delete-user/${id}`);
export const getAlerts = () => API.get('/admin/alerts');
export const getAllUsers = () => API.get('/admin/users');
export const getAdminActions = () => API.get('/admin/actions');

// ===== Threat APIs =====
export const getThreatLogs = () => API.get('/threat/logs');
export const getThreatStats = () => API.get('/threat/stats');
export const submitThreatReport = (data) => API.post('/threat/report', data);

// ===== Notification APIs =====
export const getNotifications = (page = 1) => API.get(`/notifications?page=${page}`);
export const getUnreadCount = () => API.get('/notifications/unread-count');
export const markNotificationRead = (id) => API.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => API.put('/notifications/read-all');

// ===== Report APIs =====
export const generateReport = (data) => API.post('/reports/generate', data);
export const exportTransactionsCSV = () => API.get('/reports/export/transactions', { responseType: 'blob' });
export const exportFraudLogsCSV = () => API.get('/reports/export/fraud-logs', { responseType: 'blob' });
export const exportThreatsCSV = () => API.get('/reports/export/threats', { responseType: 'blob' });

export default API;
