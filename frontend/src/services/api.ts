/**
 * Client HTTP centralisé (Axios) reliant le Frontend React au Backend FastAPI (:8000/api).
 * Injecte automatiquement le token JWT dans chaque requête et regroupe les appels
 * par domaine métier (authApi, usersApi, groupsApi, proposalsApi, projectsApi, defensesApi, adminApi...).
 */
import axios from 'axios';
import {
  User, AuthResponse, StudentGroup, SubjectProposal, Project,
  Task, Deliverable, CodeVersion, Message, Room, DefenseSession,
  RoomRequest, Attendance, Notification, Alert, AuditLog
} from '../types';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto attach Authorization header
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartpfe_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 response by clearing token if expired
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('smartpfe_token');
      localStorage.removeItem('smartpfe_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data: any) => api.post<AuthResponse>('/auth/login', data),
  registerStudent: (data: any) => api.post<User>('/auth/register/student', data),
  registerSupervisor: (data: any) => api.post<User>('/auth/register/supervisor', data),
  getMe: () => api.get<User>('/auth/me'),
};

export const usersApi = {
  getPending: () => api.get<User[]>('/users/pending'),
  updateStatus: (id: number, status: string) => api.put<User>(`/users/${id}/status`, { account_status: status }),
  getSupervisors: () => api.get<User[]>('/users/supervisors'),
  getUnassignedStudents: (filiere?: string) => api.get<User[]>('/users/students/unassigned', { params: { filiere } }),
  getAll: (role?: string) => api.get<User[]>('/users/all', { params: { role } }),
};

export const groupsApi = {
  getMyGroup: () => api.get<StudentGroup | null>('/groups/my-group'),
  getMySupervisedGroups: () => api.get<StudentGroup[]>('/groups/my-supervised-groups'),
  getById: (id: number) => api.get<StudentGroup>(`/groups/${id}`),
  getAll: () => api.get<StudentGroup[]>('/groups'),
  create: (data: any) => api.post<StudentGroup>('/groups', data),
  assignSupervisor: (groupId: number, supervisorId: number) => api.post<StudentGroup>(`/groups/${groupId}/assign-supervisor`, { supervisor_id: supervisorId }),
  reportConflict: (groupId: number, reason: string) => api.post(`/groups/${groupId}/report-conflict`, { conflict_reason: reason }),
};

export const proposalsApi = {
  getByGroup: (groupId: number) => api.get<SubjectProposal[]>(`/groups/${groupId}/proposals`),
  create: (groupId: number, data: any) => api.post<SubjectProposal>(`/groups/${groupId}/proposals`, data),
  updateStatus: (groupId: number, propId: number, status: string) => api.put<SubjectProposal>(`/groups/${groupId}/proposals/${propId}/status`, null, { params: { new_status: status } }),
  decide: (groupId: number, propId: number, data: { status: string; rejection_reason?: string; difference_note?: string }) =>
    api.post<SubjectProposal>(`/groups/${groupId}/proposals/${propId}/decision`, data),
};

export const projectsApi = {
  getMyProject: () => api.get<Project | null>('/projects/my-project'),
  getById: (id: number) => api.get<Project>(`/projects/${id}`),
  updateQuitus: (id: number, granted: boolean) => api.post<Project>(`/projects/${id}/quitus`, { granted }),
  getSupervisorStudentEvaluations: () => api.get<any[]>('/projects/supervisor/student-evaluations'),
  getSupervisorGroupWorkspace: (groupId: number) => api.get<any>(`/projects/supervisor/group-workspace/${groupId}`),
  gradeStudentPfe: (studentId: number, grade: number, feedback?: string) =>
    api.post<any>(`/projects/supervisor/grade-student/${studentId}`, { grade, feedback }),
  
  getTasks: (id: number) => api.get<Task[]>(`/projects/${id}/tasks`),
  createTask: (id: number, data: any) => api.post<Task>(`/projects/${id}/tasks`, data),
  updateTask: (id: number, taskId: number, data: any) => api.put<Task>(`/projects/${id}/tasks/${taskId}`, data),

  getDeliverables: (id: number) => api.get<Deliverable[]>(`/projects/${id}/deliverables`),
  uploadDeliverable: (id: number, formData: FormData) => api.post<Deliverable>(`/projects/${id}/deliverables`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  reviewDeliverable: (id: number, delivId: number, data: any) => api.post<Deliverable>(`/projects/${id}/deliverables/${delivId}/review`, data),

  getCodeVersions: (id: number) => api.get<CodeVersion[]>(`/projects/${id}/code-versions`),
  addCodeVersion: (id: number, data: any) => api.post<CodeVersion>(`/projects/${id}/code-versions`, data),

  getMessages: (id: number) => api.get<Message[]>(`/projects/${id}/messages`),
  postMessage: (id: number, data: any) => api.post<Message>(`/projects/${id}/messages`, data),

  getJournal: (id: number) => api.get<any[]>(`/projects/${id}/journal`),
  addJournalEntry: (id: number, data: any) => api.post<any>(`/projects/${id}/journal`, data),
};

export const defensesApi = {
  requestRoom: (projectId: number, data: any) => api.post<RoomRequest>(`/defenses/room-requests?project_id=${projectId}`, data),
  getRoomRequests: () => api.get<RoomRequest[]>('/defenses/room-requests'),
  decideRoomRequest: (requestId: number, data: any) => api.post<RoomRequest>(`/defenses/room-requests/${requestId}/decision`, data),

  autoSchedule: (data: any) => api.post('/defenses/auto-schedule', data),
  manualSchedule: (data: any) => api.post<DefenseSession>('/defenses/manual-schedule', data),
  getAll: (params?: any) => api.get<DefenseSession[]>('/defenses', { params }),
  getMyDefense: () => api.get<DefenseSession | null>('/defenses/my-defense'),
  getMyJurySessions: () => api.get<DefenseSession[]>('/defenses/my-jury-sessions'),
  submitGrades: (defenseId: number, data: any) => api.post<DefenseSession>(`/defenses/${defenseId}/grade`, data),

  getConvocationUrl: (defenseId: number) => `http://127.0.0.1:8000/api/defenses/${defenseId}/convocation-pdf`,
  getPvUrl: (defenseId: number) => `http://127.0.0.1:8000/api/defenses/${defenseId}/pv-pdf`,
};

export const roomsApi = {
  getAll: () => api.get<Room[]>('/rooms'),
  create: (data: any) => api.post<Room>('/rooms', data),
  getById: (id: number) => api.get<Room>(`/rooms/${id}`),
};

export const attendancesApi = {
  getMyRecords: () => api.get<Attendance[]>('/attendances/my-records'),
  getStudentRecords: (studentId: number) => api.get<Attendance[]>(`/attendances/student/${studentId}`),
  getSupervisorAll: () => api.get<any[]>('/attendances/supervisor/all'),
  markAttendance: (data: { student_id: number; course_name?: string; status: 'present' | 'absent' | 'justified'; session_date?: string }) =>
    api.post<Attendance>('/attendances/mark', data),
  reviewJustification: (attId: number, decision: 'approved' | 'rejected') =>
    api.put<Attendance>(`/attendances/${attId}/review-justification`, { decision }),
  uploadJustification: (attId: number, formData: FormData) => api.post<Attendance>(`/attendances/${attId}/justification`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

export const adminApi = {
  getMetrics: () => api.get<any>('/admin/metrics'),
  getAlerts: () => api.get<Alert[]>('/admin/alerts'),
  resolveAlert: (id: number) => api.put(`/admin/alerts/${id}/resolve`),
  getAuditLogs: () => api.get<AuditLog[]>('/admin/audit-logs'),
};

export const notifApi = {
  getAll: () => api.get<Notification[]>('/notifications'),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/mark-all-read'),
};

export default api;
