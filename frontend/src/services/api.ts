/**
 * Client HTTP centralisé (Axios) reliant le Frontend React au Backend FastAPI (:8000/api).
 * Injecte automatiquement le token JWT dans chaque requête et regroupe les appels
 * par domaine métier (authApi, usersApi, groupsApi, proposalsApi, projectsApi, defensesApi, adminApi...).
 */
import axios from 'axios';
import {
  User, AuthResponse, StudentGroup, SubjectProposal, Project,
  Task, Deliverable, CodeVersion, Message, Room, DefenseSession,
  RoomRequest, Attendance, Notification, Alert, AuditLog,
  WeeklyLog, AcademicDossier, LevelRule, OccupiedSlot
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
  forgotPassword: (email: string) => api.post<{ message: string; dev_reset_link?: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, new_password: string) => api.post<{ message: string }>('/auth/reset-password', { token, new_password }),
};

export const profileApi = {
  getProfile: () => api.get<User>('/profile'),
  updateProfile: (data: any) => api.put<User>('/profile', data),
  uploadPhoto: (formData: FormData) => api.post<User>('/profile/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deletePhoto: () => api.delete<User>('/profile/photo'),
  changePassword: (old_password: string, new_password: string) =>
    api.post<{ message: string }>('/profile/change-password', { old_password, new_password }),
  logoutAllSessions: () => api.post<{ message: string }>('/profile/logout-all'),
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
  getMySupervisedGroups: (level?: string) => api.get<StudentGroup[]>('/groups/my-supervised-groups', { params: level ? { level } : {} }),
  getByLevel: (level?: string) => api.get<StudentGroup[]>('/groups/by-level', { params: level ? { level } : {} }),
  getById: (id: number) => api.get<StudentGroup>(`/groups/${id}`),
  getAll: (level?: string) => api.get<StudentGroup[]>('/groups', { params: level ? { level } : {} }),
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
  getCatalog: (level?: string) => api.get<SubjectProposal[]>('/proposals/catalog', { params: level ? { level } : {} }),
  publishCatalog: (data: any) => api.post<SubjectProposal>('/proposals/catalog', data),
  submitSoloProposal: (data: any) => api.post<SubjectProposal>('/proposals/solo', data),
  getMySoloProposals: () => api.get<SubjectProposal[]>('/proposals/solo/mine'),
  expressInterest: (proposalId: number, message?: string) => api.post<any>(`/proposals/${proposalId}/interest`, { message }),
  getMyInterests: () => api.get<any[]>('/proposals/my-interests'),
};

export const projectsApi = {
  getMyProject: () => api.get<Project | null>('/projects/my-project'),
  getById: (id: number) => api.get<Project>(`/projects/${id}`),
  updateQuitus: (id: number, granted: boolean) => api.post<Project>(`/projects/${id}/quitus`, { granted }),
  getSupervisorStudentEvaluations: (level?: string) => api.get<any[]>('/projects/supervisor/student-evaluations', { params: level ? { level } : {} }),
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

  getWeeklyLogs: (id: number) => api.get<WeeklyLog[]>(`/projects/${id}/weekly-logs`),
  upsertWeeklyLog: (id: number, data: { week_number: number; log_date: string; done_content: string; difficulties?: string; next_steps?: string }) =>
    api.post<WeeklyLog>(`/projects/${id}/weekly-logs`, data),
  uploadWeeklyAttachment: (id: number, weekNumber: number, formData: FormData) =>
    api.post<WeeklyLog>(`/projects/${id}/weekly-logs/${weekNumber}/attachment`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  commentWeeklyLog: (id: number, logId: number, supervisor_comment: string) =>
    api.post<WeeklyLog>(`/projects/${id}/weekly-logs/${logId}/comment`, { supervisor_comment }),
  attachWeeklyJustification: (id: number, weekNumber: number, formData: FormData) =>
    api.post<Attendance>(`/projects/${id}/weekly-logs/${weekNumber}/absence-justification`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
};

export const defensesApi = {
  getOccupiedSlots: (roomId: number, date: string) => api.get<OccupiedSlot[]>('/defenses/occupied-slots', { params: { room_id: roomId, date } }),
  requestRoom: (projectId: number, data: any) => api.post<RoomRequest>(`/defenses/room-requests?project_id=${projectId}`, data),
  getRoomRequests: () => api.get<RoomRequest[]>('/defenses/room-requests'),
  decideRoomRequest: (requestId: number, data: any) => api.post<RoomRequest>(`/defenses/room-requests/${requestId}/decision`, data),

  autoSchedule: (data: any) => api.post('/defenses/auto-schedule', data),
  manualSchedule: (data: any) => api.post<DefenseSession>('/defenses/manual-schedule', data),
  getAll: (params?: any) => api.get<DefenseSession[]>('/defenses', { params }),
  getMyDefense: () => api.get<DefenseSession | null>('/defenses/my-defense'),
  getMyJurySessions: (level?: string) => api.get<DefenseSession[]>('/defenses/my-jury-sessions', { params: level ? { level } : {} }),
  submitGrades: (defenseId: number, data: any) => api.post<DefenseSession>(`/defenses/${defenseId}/grade`, data),
  publishGrades: (defenseId: number) => api.post<DefenseSession>(`/defenses/${defenseId}/publish`),
  postpone: (defenseId: number, data: { new_date: string; new_start_time: string; new_end_time: string; reason: string }) =>
    api.post<DefenseSession>(`/defenses/${defenseId}/postpone`, data),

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
  getDossier: (studentId: number) => api.get<AcademicDossier>(`/attendances/dossier/${studentId}`),
  getJustificationUrl: (attId: number) => `http://127.0.0.1:8000/api/attendances/justification-file/${attId}`,
  markAttendance: (data: { student_id: number; course_name?: string; status: 'present' | 'absent' | 'justified' | 'late'; week_number?: number; session_date?: string }) =>
    api.post<Attendance>('/attendances/mark', data),
  reviewJustification: (attId: number, decision: 'approved' | 'rejected') =>
    api.put<Attendance>(`/attendances/${attId}/review-justification`, { decision }),
  uploadJustification: (attId: number, formData: FormData) => api.post<Attendance>(`/attendances/${attId}/justification`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

export const adminApi = {
  getMetrics: (level?: string) => api.get<any>('/admin/metrics', { params: level ? { level } : {} }),
  getAlerts: () => api.get<Alert[]>('/admin/alerts'),
  resolveAlert: (id: number) => api.put(`/admin/alerts/${id}/resolve`),
  getAuditLogs: () => api.get<AuditLog[]>('/admin/audit-logs'),
  getLevelRules: () => api.get<LevelRule[]>('/admin/level-rules'),
  updateLevelRule: (level: string, data: any) => api.put<LevelRule>(`/admin/level-rules/${level}`, data),
  getSoloProposals: (level?: string) => api.get<SubjectProposal[]>('/admin/solo-proposals', { params: level ? { level } : {} }),
  abandonProject: (projectId: number, reason: string) => api.post(`/admin/projects/${projectId}/abandon`, null, { params: { reason } }),
};

export const notifApi = {
  getAll: () => api.get<Notification[]>('/notifications'),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/mark-all-read'),
};

export default api;
