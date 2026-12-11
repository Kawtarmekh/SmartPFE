export type UserRole = 'student' | 'supervisor' | 'admin';
export type AccountStatus = 'pending' | 'active' | 'disabled';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type AcademicLevel = 'Licence' | 'Master' | 'Doctorat';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  account_status: AccountStatus;
  email_verified: boolean;
  photo?: string | null;
  cne?: string | null;
  filiere?: string | null;
  level?: string | null;
  laboratory?: string | null;
  thesis_director?: string | null;
  department?: string | null;
  grade?: string | null;
  specialties?: string | null;
  supervised_levels?: string | null;
  max_groups?: number;
  max_defenses_per_day?: number;
  can_assign_groups?: boolean;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface GroupMember {
  id: number;
  student_id: number;
  student: User;
  joined_at: string;
  supervisor_grade?: number | null;
  supervisor_feedback?: string | null;
}

export interface GroupAssignment {
  id: number;
  supervisor_id: number;
  supervisor: User;
  assigned_by_id: number;
  status: 'active' | 'reassigned' | 'conflict_reported';
  conflict_reason?: string | null;
  assigned_at: string;
}

export interface StudentGroup {
  id: number;
  name: string;
  filiere: string;
  level?: string;
  solo_derogation?: boolean;
  academic_year: string;
  created_by_id?: number | null;
  created_at: string;
  members: GroupMember[];
  assignments: GroupAssignment[];
  project_id?: number | null;
  project?: Project | null;
}

export interface SubjectProposal {
  id: number;
  group_id?: number | null;
  proposed_by_id: number;
  proposer?: User;
  level?: string;
  is_catalog?: boolean;
  title: string;
  description: string;
  objectives?: string | null;
  technologies?: string | null;
  company_name?: string | null;
  status: 'proposed' | 'in_discussion' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  similarity_flag: boolean;
  similar_to_id?: number | null;
  difference_note?: string | null;
  created_at: string;
}

export interface Project {
  id: number;
  group_id: number;
  level?: string;
  is_abandoned?: boolean;
  title: string;
  description: string;
  objectives?: string | null;
  technologies?: string | null;
  start_date: string;
  status: 'active' | 'completed' | 'archived';
  shared_subject_group?: string | null;
  quitus_granted: boolean;
  quitus_granted_at?: string | null;
  quitus_granted_by_id?: number | null;
  group?: StudentGroup;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description?: string | null;
  due_date?: string | null;
  status: TaskStatus;
  created_by_id: number;
  proposed_by_student: boolean;
  is_approved: boolean;
  created_at: string;
  creator?: User;
}

export interface Deliverable {
  id: number;
  project_id: number;
  milestone: 'cadrage' | 'intermediaire' | 'final';
  version_number: number;
  file_path: string;
  file_name: string;
  file_size: number;
  review_status: 'pending' | 'approved' | 'rejected' | 'revision_needed';
  review_reason?: string | null;
  review_notes?: string | null;
  score?: number | null;
  uploaded_by_id: number;
  reviewed_at?: string | null;
  created_at: string;
  uploader?: User;
}

export interface CodeVersion {
  id: number;
  project_id: number;
  repo_url?: string | null;
  zip_path?: string | null;
  version_number: string;
  description: string;
  uploaded_by_id: number;
  created_at: string;
  uploader?: User;
}

export interface Message {
  id: number;
  project_id?: number | null;
  group_id?: number | null;
  sender_id: number;
  text: string;
  related_task_id?: number | null;
  related_version_id?: number | null;
  is_read: boolean;
  created_at: string;
  sender?: User;
}

export interface Room {
  id: number;
  name: string;
  capacity: number;
  building?: string;
  has_projector: boolean;
  has_videoconf: boolean;
  has_sound_system: boolean;
  is_active: boolean;
}

export interface JuryMember {
  id: number;
  defense_id: number;
  professor_id: number;
  role: 'president' | 'rapporteur' | 'supervisor';
  professor?: User;
}

export interface DefenseSession {
  id: number;
  project_id: number;
  room_id: number;
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes?: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'postponed';
  original_date?: string | null;
  postponement_reason?: string | null;
  notes_presentation?: number | null;
  notes_work?: number | null;
  notes_report?: number | null;
  final_grade?: number | null;
  mention?: string | null;
  supervisor_comments?: string | null;
  jury_comments?: string | null;
  grades_published?: boolean;
  published_at?: string | null;
  pv_number?: string | null;
  pv_generated: boolean;
  pv_path?: string | null;
  created_at: string;
  room?: Room;
  jury_members: JuryMember[];
  project?: Project;
}

export interface OccupiedSlot {
  start_time: string;
  end_time: string;
  source: string;
  label: string;
  status?: string;
}

export interface WeeklyLog {
  id: number;
  project_id: number;
  student_id: number;
  week_number: number;
  log_date: string;
  done_content: string;
  difficulties?: string | null;
  next_steps?: string | null;
  attachment_path?: string | null;
  supervisor_comment?: string | null;
  commented_at?: string | null;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
  student?: User;
}

export interface StudentModuleRecord {
  id: number;
  module_code: string;
  module_name: string;
  semester: string;
  grade: number;
  total_sessions: number;
  present_count: number;
  absent_count: number;
  attendance_rate: number;
}

export interface AcademicDossier {
  student: User;
  filiere?: string | null;
  level?: string | null;
  project_title?: string | null;
  modules: StudentModuleRecord[];
  overall_average?: number | null;
  global_module_attendance_rate: number;
  pfe_sessions: Attendance[];
}

export interface LevelRule {
  id: number;
  level: string;
  min_group_size: number;
  max_group_size: number;
  allow_solo_derogation: boolean;
  deliverables_label: string;
  jury_size: number;
  defense_duration_minutes: number;
  updated_at: string;
}

export interface RoomRequest {
  id: number;
  project_id: number;
  requested_by_id: number;
  preferred_room_id?: number | null;
  date: string;
  start_time: string;
  duration_minutes: number;
  min_capacity: number;
  needs_projector: boolean;
  needs_videoconf: boolean;
  needs_sound: boolean;
  comments?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  created_at: string;
  preferred_room?: Room;
  requester?: User;
}

export interface Attendance {
  id: number;
  student_id: number;
  course_name: string;
  session_date: string;
  week_number?: number | null;
  status: 'absent' | 'justified' | 'present' | 'late';
  justification_file?: string | null;
  justification_reason?: string | null;
  justification_status: string;
  submitted_at?: string | null;
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Alert {
  id: number;
  type: 'same_subject' | 'jury_overload' | 'time_conflict' | 'double_booking';
  project_id?: number | null;
  professor_id?: number | null;
  details: string;
  status: string;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  action: string;
  target_type: string;
  target_id?: number | null;
  details?: string | null;
  timestamp: string;
}
