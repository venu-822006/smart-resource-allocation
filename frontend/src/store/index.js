import { create } from 'zustand';
import { authAPI } from '../services/apiService';
import { connectSocket, disconnectSocket } from '../services/socketService';

// ─── Auth Store ───────────────────────────────────────────────────────────────
export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authAPI.login({ email, password });
      localStorage.setItem('token', data.token);
      connectSocket(data.data.id, data.data.role);
      set({ user: data.data, token: data.token, isAuthenticated: true, loading: false });
      return true;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Login failed', loading: false });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    disconnectSocket();
    set({ user: null, token: null, isAuthenticated: false, error: null });
  },

  fetchMe: async () => {
    try {
      const { data } = await authAPI.getMe();
      set({ user: data.data });
    } catch { get().logout(); }
  },

  updateUser: (updates) => set(s => ({ user: { ...s.user, ...updates } }))
}));

// ─── Needs Store ──────────────────────────────────────────────────────────────
export const useNeedsStore = create((set, get) => ({
  needs: [],
  total: 0,
  loading: false,
  filters: { city: '', category: '', urgency: '', status: 'open', q: '' },
  page: 1,

  setFilters: (filters) => set({ filters: { ...get().filters, ...filters }, page: 1 }),
  setPage: (page) => set({ page }),

  fetchNeeds: async (params = {}) => {
    set({ loading: true });
    try {
      const { needsAPI } = await import('../services/apiService');
      const { data } = await needsAPI.getAll({ ...get().filters, page: get().page, limit: 15, ...params });
      set({ needs: data.data, total: data.total, loading: false });
    } catch { set({ loading: false }); }
  },

  addNeed: (need) => set(s => ({ needs: [need, ...s.needs], total: s.total + 1 })),
  updateNeed: (id, updated) => set(s => ({ needs: s.needs.map(n => n._id === id ? { ...n, ...updated } : n) })),
  removeNeed: (id) => set(s => ({ needs: s.needs.filter(n => n._id !== id), total: s.total - 1 }))
}));

// ─── Analytics Store ──────────────────────────────────────────────────────────
export const useAnalyticsStore = create((set) => ({
  stats: null, byCategory: [], byUrgency: [],
  hotspots: [], skillGap: [], trends: [],
  loading: false, lastFetched: null,

  fetchDashboard: async (city) => {
    set({ loading: true });
    try {
      const { analyticsAPI } = await import('../services/apiService');
      const { data } = await analyticsAPI.getDashboard(city);
      set({ ...data.data, loading: false, lastFetched: new Date() });
    } catch { set({ loading: false }); }
  }
}));

// ─── Notification Store ───────────────────────────────────────────────────────
export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,

  addNotification: (n) => {
    set(s => ({
      notifications: [n, ...s.notifications].slice(0, 50),
      unreadCount: s.unreadCount + 1
    }));
  },

  markAllRead: () => set(s => ({
    notifications: s.notifications.map(n => ({ ...n, read: true })),
    unreadCount: 0
  })),

  markRead: (id) => set(s => ({
    notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n),
    unreadCount: Math.max(0, s.unreadCount - 1)
  })),

  clearAll: () => set({ notifications: [], unreadCount: 0 })
}));

// ─── Settings Store ───────────────────────────────────────────────────────────
export const useSettingsStore = create((set) => ({
  theme: localStorage.getItem('theme') || 'light',
  sidebarOpen: true,
  defaultCity: localStorage.getItem('defaultCity') || '',

  setTheme: (theme) => { localStorage.setItem('theme', theme); set({ theme }); },
  setSidebarOpen: (v) => set({ sidebarOpen: v }),
  setDefaultCity: (city) => { localStorage.setItem('defaultCity', city); set({ defaultCity: city }); }
}));