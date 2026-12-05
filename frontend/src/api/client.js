import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const TOKEN_KEY = 'devs_and_bugs_jwt';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// attach saved JWT before every API call
apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrMsg(err, fallback = 'Something went wrong.') {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export const authApi = {
  login: async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data;
  },
  me: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
  updateProfile: async (payload) => {
    const res = await apiClient.put('/auth/me', payload);
    return res.data;
  },
};

export const userApi = {
  list: async () => {
    const res = await apiClient.get('/users');
    return res.data;
  },
  listDirectory: async () => {
    const res = await apiClient.get('/users/directory');
    return res.data;
  },
  create: async (payload) => {
    const res = await apiClient.post('/users', payload);
    return res.data;
  },
  update: async (id, payload) => {
    const res = await apiClient.put(`/users/${id}`, payload);
    return res.data;
  },
  updateStatus: async (id, active) => {
    const res = await apiClient.patch(`/users/${id}/status`, { active });
    return res.data;
  },
};

export const projectApi = {
  list: async () => {
    const res = await apiClient.get('/projects');
    return res.data;
  },
  get: async (id) => {
    const res = await apiClient.get(`/projects/${id}`);
    return res.data;
  },
  create: async (payload) => {
    const res = await apiClient.post('/projects', payload);
    return res.data;
  },
  update: async (id, payload) => {
    const res = await apiClient.put(`/projects/${id}`, payload);
    return res.data;
  },
  addMember: async (projectId, userId) => {
    const res = await apiClient.post(`/projects/${projectId}/members`, { userId });
    return res.data;
  },
  removeMember: async (projectId, userId) => {
    await apiClient.delete(`/projects/${projectId}/members/${userId}`);
  },
};

export const bugApi = {
  list: async (params = {}) => {
    const res = await apiClient.get('/bugs', { params });
    return res.data;
  },
  get: async (id) => {
    const res = await apiClient.get(`/bugs/${id}`);
    return res.data;
  },
  myAssigned: async (status) => {
    const res = await apiClient.get('/bugs/my-assigned', {
      params: status ? { status } : {},
    });
    return res.data;
  },
  create: async (payload) => {
    const res = await apiClient.post('/bugs', payload);
    return res.data;
  },
  update: async (id, payload) => {
    const res = await apiClient.put(`/bugs/${id}`, payload);
    return res.data;
  },
  assign: async (id, assigneeId) => {
    const res = await apiClient.patch(`/bugs/${id}/assign`, { assigneeId });
    return res.data;
  },
  changeStatus: async (id, status) => {
    const res = await apiClient.patch(`/bugs/${id}/status`, { status });
    return res.data;
  },
  recommendPriority: async (payload) => {
    const res = await apiClient.post('/bugs/recommend-priority', payload);
    return res.data;
  },
  listComments: async (bugId) => {
    const res = await apiClient.get(`/bugs/${bugId}/comments`);
    return res.data;
  },
  addComment: async (bugId, content) => {
    const res = await apiClient.post(`/bugs/${bugId}/comments`, { content });
    return res.data;
  },
  deleteComment: async (commentId) => {
    await apiClient.delete(`/comments/${commentId}`);
  },
  listHistory: async (bugId) => {
    const res = await apiClient.get(`/bugs/${bugId}/history`);
    return res.data;
  },
};

export const dashboardApi = {
  summary: async () => {
    const res = await apiClient.get('/dashboard/summary');
    return res.data;
  },
  bugStatus: async () => {
    const res = await apiClient.get('/dashboard/bug-status');
    return res.data;
  },
  projectStats: async () => {
    const res = await apiClient.get('/dashboard/project-stats');
    return res.data;
  },
};
