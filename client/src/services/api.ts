import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Create separate instance for auth endpoints
export const authAPI = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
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

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const token = localStorage.getItem('token');
        if (token) {
          // Try to refresh token
          const response = await authAPI.post('/refresh');
          const newToken = response.data.token;
          
          localStorage.setItem('token', newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API endpoints
export const authEndpoints = {
  login: (credentials: { email: string; password: string }) =>
    authAPI.post('/auth/login', credentials),
  register: (userData: any) => authAPI.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (userData: any) => api.put('/auth/profile', userData),
  changePassword: (passwords: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/change-password', passwords),
  logout: () => api.post('/auth/logout'),
  refreshToken: () => authAPI.post('/auth/refresh'),
};

// User API endpoints
export const userEndpoints = {
  getUsers: (params?: any) => api.get('/users', { params }),
  getUser: (id: number) => api.get(`/users/${id}`),
  updateUser: (id: number, userData: any) => api.put(`/users/${id}`, userData),
  deleteUser: (id: number) => api.delete(`/users/${id}`),
  toggleUserStatus: (id: number) => api.patch(`/users/${id}/toggle-status`),
};

// Student API endpoints
export const studentEndpoints = {
  getDashboard: () => api.get('/students/dashboard'),
  getGrades: (params?: any) => api.get('/students/grades', { params }),
  getSchedule: (params?: any) => api.get('/students/schedule', { params }),
  getEnrollments: (params?: any) => api.get('/students/enrollments', { params }),
};

// Teacher API endpoints
export const teacherEndpoints = {
  getDashboard: () => api.get('/teachers/dashboard'),
  getStudents: (params?: any) => api.get('/teachers/students', { params }),
  getAppointments: (params?: any) => api.get('/teachers/appointments', { params }),
  updateAppointment: (id: number, data: any) => api.put(`/teachers/appointments/${id}`, data),
  getPermits: (params?: any) => api.get('/teachers/permits', { params }),
  updatePermit: (id: number, data: any) => api.put(`/teachers/permits/${id}`, data),
  createAnnouncement: (data: any) => api.post('/teachers/announcements', data),
  getAnnouncements: (params?: any) => api.get('/teachers/announcements', { params }),
};

// Admin API endpoints
export const adminEndpoints = {
  getDashboard: () => api.get('/admin/dashboard'),
  getAnalytics: (params?: any) => api.get('/admin/analytics', { params }),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  createUser: (userData: any) => api.post('/admin/users', userData),
  updateUser: (id: number, userData: any) => api.put(`/admin/users/${id}`, userData),
  deleteUser: (id: number) => api.delete(`/admin/users/${id}`),
  getPermits: (params?: any) => api.get('/admin/permits', { params }),
  updatePermit: (id: number, data: any) => api.put(`/admin/permits/${id}`, data),
  getAppointments: (params?: any) => api.get('/admin/appointments', { params }),
  getAnnouncements: (params?: any) => api.get('/admin/announcements', { params }),
  createAnnouncement: (data: any) => api.post('/admin/announcements', data),
  updateAnnouncement: (id: number, data: any) => api.put(`/admin/announcements/${id}`, data),
  deleteAnnouncement: (id: number) => api.delete(`/admin/announcements/${id}`),
  getChatbotStats: () => api.get('/admin/chatbot/stats'),
  getChatbotResponses: () => api.get('/admin/chatbot/responses'),
  createChatbotResponse: (data: any) => api.post('/admin/chatbot/responses', data),
  updateChatbotResponse: (id: number, data: any) => api.put(`/admin/chatbot/responses/${id}`, data),
  deleteChatbotResponse: (id: number) => api.delete(`/admin/chatbot/responses/${id}`),
};

// Chatbot API endpoints
export const chatbotEndpoints = {
  sendMessage: (data: { message: string; sessionId?: string }) =>
    api.post('/chatbot/chat', data),
  getHistory: (sessionId: string) => api.get(`/chatbot/history/${sessionId}`),
};

// Permits API endpoints
export const permitEndpoints = {
  getPermits: (params?: any) => api.get('/permits', { params }),
  createPermit: (data: any) => api.post('/permits', data),
  updatePermit: (id: number, data: any) => api.put(`/permits/${id}`, data),
  deletePermit: (id: number) => api.delete(`/permits/${id}`),
  uploadFile: (data: FormData) => api.post('/permits/upload', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deleteFile: (fileId: number) => api.delete(`/permits/files/${fileId}`),
  downloadFile: (permitId: number, fileId: number) => 
    api.get(`/permits/${permitId}/files/${fileId}/download`, { responseType: 'blob' }),
};

// Appointments API endpoints
export const appointmentEndpoints = {
  getAppointments: (params?: any) => api.get('/appointments', { params }),
  createAppointment: (data: any) => api.post('/appointments', data),
  updateAppointment: (id: number, data: any) => api.put(`/appointments/${id}`, data),
  deleteAppointment: (id: number) => api.delete(`/appointments/${id}`),
  getAvailableSlots: (teacherId: number, date: string) =>
    api.get(`/appointments/available-slots/${teacherId}?date=${date}`),
};

// Announcements API endpoints
export const announcementEndpoints = {
  getAnnouncements: (params?: any) => api.get('/announcements', { params }),
  getAnnouncement: (id: number) => api.get(`/announcements/${id}`),
  createAnnouncement: (data: any) => api.post('/announcements', data),
  updateAnnouncement: (id: number, data: any) => api.put(`/announcements/${id}`, data),
  deleteAnnouncement: (id: number) => api.delete(`/announcements/${id}`),
};

// File upload utility
export const uploadFile = async (file: File, endpoint: string) => {
  const formData = new FormData();
  formData.append('file', file);
  
  return api.post(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// Error handling utility
export const handleApiError = (error: any) => {
  if (error.response) {
    // Server responded with error status
    return error.response.data.message || 'An error occurred';
  } else if (error.request) {
    // Request was made but no response received
    return 'Network error. Please check your connection.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred';
  }
};

export default api;
