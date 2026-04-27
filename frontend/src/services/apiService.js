import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('userId');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password, confirmPassword) => api.post(`/auth/reset-password/${token}`, { password, confirmPassword }),
  changePassword: (data) => api.patch('/auth/change-password', data),
};

export const volunteerAPI = {
  getAll: (params) => api.get('/volunteers', { params }),
  getById: (id) => api.get(`/volunteers/${id}`),
  update: (id, data) => api.put(`/volunteers/${id}`, data),
  updateAvailability: (id, data) => api.patch(`/volunteers/${id}/availability`, data),
  updateStatus: (id, status) => api.patch(`/volunteers/${id}/status`, { status }),
  getHistory: (id) => api.get(`/volunteers/${id}/history`),
};

export const needsAPI = {
  getAll: (params) => api.get('/needs', { params }),
  getById: (id) => api.get(`/needs/${id}`),
  create: (data) => api.post('/needs', data),
  update: (id, data) => api.put(`/needs/${id}`, data),
  updateStatus: (id, status) => api.patch(`/needs/${id}/status`, { status }),
  delete: (id) => api.delete(`/needs/${id}`),
  addProgress: (id, note) => api.patch(`/needs/${id}/progress`, { note }),
};

export const matchingAPI = {
  getForNeed: (needId, limit) => api.get(`/matching/need/${needId}`, { params: { limit } }),
  getForVolunteer: (volId) => api.get(`/matching/volunteer/${volId}`),
  assign: (data) => api.post('/matching/assign', data),
  runAuto: () => api.post('/matching/auto'),
  updateStatus: (matchId, status, feedback) => api.patch(`/matching/${matchId}/status`, { status, feedback }),
};

export const analyticsAPI = {
  getDashboard: (city) => api.get('/analytics/dashboard', { params: { city } }),
  getHotspots: (city) => api.get('/analytics/hotspots', { params: { city } }),
  getSkillGap: (city) => api.get('/analytics/skill-gap', { params: { city } }),
  getTrends: (months) => api.get('/analytics/trends', { params: { months } }),
};

export const surveyAPI = {
  getAll: (params) => api.get('/surveys', { params }),
  getById: (id) => api.get(`/surveys/${id}`),
  create: (data) => api.post('/surveys', data),
  process: (id) => api.post(`/surveys/${id}/process`),
  processAll: () => api.post('/surveys/process-all'),
};

export const reportAPI = {
  getImpact: (params) => api.get('/reports/impact', { params }),
  getVolunteerPerformance: (params) => api.get('/reports/volunteer-performance', { params }),
  getUnresolved: (days, city) => api.get('/reports/unresolved', { params: { days, city } }),
  getCoverage: (city) => api.get('/reports/coverage', { params: { city } }),
};

export default api;