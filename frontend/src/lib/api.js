import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
});

// Add request interceptor to include token from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth
export const login = (credentials) => api.post('/auth/login', credentials);
export const register = (userData) => api.post('/auth/register', userData);

// Phases
export const getPhases = () => api.get('/phases');
export const createPhase = (data) => api.post('/phases', data);
export const updatePhase = (id, data) => api.put(`/phases/${id}`, data);
export const deletePhase = (id) => api.delete(`/phases/${id}`);

// Substations
export const getSubstations = (params) => api.get('/substations', { params });
export const createSubstation = (data) => api.post('/substations', data);
export const updateSubstation = (id, data) => api.put(`/substations/${id}`, data);
export const deleteSubstation = (id) => api.delete(`/substations/${id}`);
export const getSubstationDetail = (id) => api.get(`/substations/${id}/detail`);
export const downloadAllSubstationFiles = (id) => api.get(`/substations/${id}/download-all`, { responseType: 'blob' });

// Stages
export const getStages = () => api.get('/stages');
export const createStage = (data) => api.post('/stages', data);
export const updateStage = (id, data) => api.put(`/stages/${id}`, data);
export const deleteStage = (id) => api.delete(`/stages/${id}`);

// Activities
export const getActivities = (params) => api.get('/activities', { params });
export const createActivity = (data) => api.post('/activities', data);
export const updateActivity = (id, data) => api.put(`/activities/${id}`, data);
export const deleteActivity = (id) => api.delete(`/activities/${id}`);

// Progress
export const getProgress = (params) => api.get('/progress', { params });
export const updateProgress = (substationId, activityId, data) =>
  api.put(`/progress/${substationId}/${activityId}`, data);

// File Upload
export const uploadProgressFile = (substationId, activityId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post(`/progress/${substationId}/${activityId}/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};
export const deleteProgressFile = (substationId, activityId, fileId) =>
  api.delete(`/progress/${substationId}/${activityId}/files/${fileId}`);
export const getFileUrl = (substationId, filename) => `${API}/files/${substationId}/${filename}`;

// Dashboard
export const getDashboardAnalytics = (phaseId) => api.get('/dashboard/analytics', { params: phaseId ? { phase_id: phaseId } : {} });
export const getWeeklyActivity = (phaseId) => api.get('/dashboard/weekly-activity', { params: phaseId ? { phase_id: phaseId } : {} });

// Excel
export const exportExcel = () => api.get('/excel/export', { responseType: 'blob' });
export const downloadSubstationTemplate = () => api.get('/excel/template/substations', { responseType: 'blob' });
export const importSubstationsExcel = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/excel/import/substations', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

// Locking
export const lockSubstation = (id) => api.post(`/lock/${id}`);
export const unlockSubstation = (id) => api.delete(`/lock/${id}`);

// User Management
export const getUsers = () => api.get('/users');
export const createUser = (data) => api.post('/users', data);
export const updateUser = (id, data) => api.put(`/users/${id}`, data);
export const resetUserPassword = (id, password) => api.put(`/users/${id}/password`, { password });
export const getCurrentUser = () => api.get('/users/me');
export const updateMyTimezone = (timezone) => api.put('/users/me/timezone', { timezone });

// Audit Logs
export const getAuditLogs = (params) => api.get('/audit-logs', { params });
export const getAuditStats = () => api.get('/audit-logs/stats');
