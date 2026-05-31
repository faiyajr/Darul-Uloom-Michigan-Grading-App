import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  AuthResponse, ClassItem, Student, Assignment, RosterEntry,
  Grade, GradeStatistics, AttendanceRecord, User,
} from '../types';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data),
  register: (data: Record<string, unknown>) =>
    api.post<AuthResponse>('/auth/register', data),
  me: () => api.get<User>('/auth/me'),
};

export const usersAPI = {
  getAll: (role?: string) => api.get<User[]>('/users', { params: role ? { role } : {} }),
  create: (data: Record<string, unknown>) => api.post<User>('/users', data),
  remove: (id: number | string) => api.delete(`/users/${id}`),
};

export const classesAPI = {
  getAll: () => api.get<ClassItem[]>('/classes'),
  getById: (id: number | string) => api.get<ClassItem>(`/classes/${id}`),
  create: (data: Partial<ClassItem>) => api.post<ClassItem>('/classes', data),
  update: (id: number | string, data: Partial<ClassItem>) => api.put<ClassItem>(`/classes/${id}`, data),
  remove: (id: number | string) => api.delete(`/classes/${id}`),
  enroll: (data: { student_id: number; class_id: number }) => api.post('/classes/enroll', data),
  getStudents: (classId: number | string) => api.get<Student[]>(`/classes/${classId}/students`),
};

export const assignmentsAPI = {
  create: (data: Record<string, unknown>) => api.post<Assignment>('/assignments', data),
  getByClass: (classId: number | string) => api.get<Assignment[]>(`/assignments/class/${classId}`),
  getById: (id: number | string) => api.get<Assignment>(`/assignments/${id}`),
  getRoster: (id: number | string) =>
    api.get<{ assignment: Assignment; roster: RosterEntry[] }>(`/assignments/${id}/roster`),
  gradeRoster: (id: number | string, data: { grades: Array<{ student_id: number; score: number | string | null; comments?: string }> }) =>
    api.post<{ saved_count: number; grades: Grade[] }>(`/assignments/${id}/grade`, data),
  update: (id: number | string, data: Record<string, unknown>) => api.put<Assignment>(`/assignments/${id}`, data),
  remove: (id: number | string) => api.delete(`/assignments/${id}`),
};

export const gradesAPI = {
  create: (data: Record<string, unknown>) => api.post<Grade>('/grades', data),
  getByClass: (classId: number | string) => api.get<Grade[]>(`/grades/class/${classId}`),
  getByStudent: (studentId: number | string) => api.get<Grade[]>(`/grades/student/${studentId}`),
  getStatistics: (classId: number | string) =>
    api.get<{ summary: GradeStatistics; byType: unknown[] }>(`/grades/class/${classId}/statistics`),
  update: (id: number | string, data: Record<string, unknown>) => api.put<Grade>(`/grades/${id}`, data),
  remove: (id: number | string) => api.delete(`/grades/${id}`),
};

export const attendanceAPI = {
  mark: (data: unknown) => api.post<AttendanceRecord[]>('/attendance', data),
  getByClassDate: (classId: number | string, date: string) =>
    api.get<AttendanceRecord[]>(`/attendance/class/${classId}/date/${date}`),
  getByStudent: (studentId: number | string) => api.get<AttendanceRecord[]>(`/attendance/student/${studentId}`),
  getStatistics: (classId: number | string) => api.get(`/attendance/class/${classId}/statistics`),
};

export const messagesAPI = {
  send: (data: Record<string, unknown>) => api.post('/messages', data),
  inbox: () => api.get('/messages/inbox'),
  sent: () => api.get('/messages/sent'),
  getById: (id: number | string) => api.get(`/messages/${id}`),
  markRead: (id: number | string) => api.put(`/messages/${id}/read`),
  unreadCount: () => api.get<{ count: number }>('/messages/unread-count'),
};

export default api;
