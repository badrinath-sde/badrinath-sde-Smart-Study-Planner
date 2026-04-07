import axios from 'axios';

const API = axios.create({
  baseURL: '/api'
});

// Add token to requests
API.interceptors.request.use((config) => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});

// Auth
export const registerUser = (data) => API.post('/auth/register', data);
export const loginUser = (data) => API.post('/auth/login', data);
export const getProfile = () => API.get('/auth/me');
export const updateProfile = (data) => API.put('/auth/profile', data);

// Subjects
export const getSubjects = () => API.get('/subjects');
export const addSubject = (data) => API.post('/subjects', data);
export const deleteSubject = (id) => API.delete(`/subjects/${id}`);

// Tasks
export const getTasks = (params) => API.get('/tasks', { params });
export const createTask = (data) => API.post('/tasks', data);
export const updateTask = (id, data) => API.put(`/tasks/${id}`, data);
export const deleteTask = (id) => API.delete(`/tasks/${id}`);

// Schedule
export const getSchedules = () => API.get('/schedule');
export const createSchedule = (data) => API.post('/schedule', data);
export const updateSchedule = (id, data) => API.put(`/schedule/${id}`, data);
export const deleteSchedule = (id) => API.delete(`/schedule/${id}`);

// Tests
export const generateTest = (data) => API.post('/tests/generate', data);
export const evaluateTest = (data) => API.post('/tests/evaluate', data);
export const getTestHistory = () => API.get('/tests/history');

// Stats
export const getStats = () => API.get('/stats');

export default API;
