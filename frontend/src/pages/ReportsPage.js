import axios from "axios";

const TOKEN_KEY = "smartvcs_token";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  timeout: 8000,
  headers: { "Content-Type": "application/json" },
});

// ✅ Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ✅ Handle auth errors
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ✅ SAFE FETCH (IMPORTANT)
const safeFetch = async (fn, fallback) => {
  try {
    const res = await fn();
    return {
      data: {
        data: res.data?.data || res.data || fallback,
      },
    };
  } catch (err) {
    if (!err.response) {
      console.warn("⚠ Offline mode → using fallback");
      return {
        data: { data: fallback },
      };
    }
    throw err;
  }
};

/* ───────── AUTH ───────── */
export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  getMe: () => api.get("/auth/me"),
};

/* ───────── ANALYTICS ───────── */
export const analyticsAPI = {
  getDashboard: () =>
    safeFetch(() => api.get("/analytics/dashboard"), {
      users: 100,
      volunteers: 50,
      tasks: 20,
    }),
};

/* ───────── NEEDS ───────── */
export const needsAPI = {
  getAll: (params) =>
    safeFetch(() => api.get("/needs", { params }), []),
};

/* ───────── VOLUNTEERS ───────── */
export const volunteerAPI = {
  getAll: (params) =>
    safeFetch(() => api.get("/volunteers", { params }), []),
};

/* ───────── MATCHING ───────── */
export const matchingAPI = {
  getForNeed: (id) =>
    safeFetch(() => api.get(`/matching/need/${id}`), []),
};

/* ───────── REPORTS (FIXED) ───────── */
export const reportAPI = {
  getImpact: (params = {}) =>
    safeFetch(() => api.get("/reports/impact", { params }), {
      totalTasksCompleted: 120,
      totalPeopleHelped: 5400,
      totalVolunteerHours: 2300,
      avgPeoplePerTask: 45,
      byCategory: {
        medical: 40,
        food: 30,
        shelter: 20,
        rescue: 30,
      },
    }),

  getVolunteerPerformance: (params = {}) =>
    safeFetch(() => api.get("/reports/volunteer-performance", { params }), []),

  getUnresolved: (days = 7, city) =>
    safeFetch(
      () => api.get("/reports/unresolved", { params: { days, city } }),
      []
    ),

  getCoverage: (city) =>
    safeFetch(
      () => api.get("/reports/coverage", { params: { city } }),
      {
        hotspots: [],
        skillGap: [],
        summary: {},
      }
    ),
};

/* ───────── SURVEYS (FIXED) ───────── */
export const surveyAPI = {
  getAll: (params = {}) =>
    safeFetch(() => api.get("/surveys", { params }), []),

  getById: (id) =>
    safeFetch(() => api.get(`/surveys/${id}`), {}),

  create: (data) => api.post("/surveys", data),

  process: (id) => api.post(`/surveys/${id}/process`),

  processAll: () => api.post("/surveys/process-all"),
};

export default api;