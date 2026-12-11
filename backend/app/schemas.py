from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr, Field
from app.models import (
    UserRole, AccountStatus, AssignmentStatus, ProposalStatus,
    ProjectStatus, TaskStatus, MilestoneType, ReviewStatus,
    RequestStatus, DefenseStatus, JuryRole, AttendanceStatus, AlertType
)

# --- USER SCHEMAS ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole

class StudentRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    cne: str
    filiere: str
    level: str = "Licence"  # Licence, Master, Doctorat
    laboratory: Optional[str] = None
    thesis_director: Optional[str] = None

class SupervisorRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    department: str
    grade: str
    specialties: Optional[str] = None
    supervised_levels: str = "Licence,Master,Doctorat"

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    remember_me: Optional[bool] = False

class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: UserRole
    account_status: AccountStatus
    email_verified: bool
    photo: Optional[str] = None
    cne: Optional[str] = None
    filiere: Optional[str] = None
    level: Optional[str] = None
    laboratory: Optional[str] = None
    thesis_director: Optional[str] = None
    department: Optional[str] = None
    grade: Optional[str] = None
    specialties: Optional[str] = None
    supervised_levels: Optional[str] = "Licence,Master,Doctorat"
    max_groups: Optional[int] = 5
    max_defenses_per_day: Optional[int] = 6
    can_assign_groups: Optional[bool] = False
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class UserStatusUpdate(BaseModel):
    account_status: AccountStatus

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    filiere: Optional[str] = None
    level: Optional[str] = None
    laboratory: Optional[str] = None
    thesis_director: Optional[str] = None
    department: Optional[str] = None
    grade: Optional[str] = None
    specialties: Optional[str] = None
    supervised_levels: Optional[str] = None

class PasswordChangeRequest(BaseModel):
    old_password: str
    new_password: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# --- GROUP SCHEMAS ---
class GroupCreate(BaseModel):
    name: str
    filiere: str
    level: str = "Licence"
    solo_derogation: bool = False
    academic_year: str = "2025-2026"
    student_ids: List[int] = []

class GroupMemberOut(BaseModel):
    id: int
    student_id: int
    student: UserOut
    joined_at: datetime
    supervisor_grade: Optional[float] = None
    supervisor_feedback: Optional[str] = None

    class Config:
        from_attributes = True

class GroupAssignmentOut(BaseModel):
    id: int
    supervisor_id: int
    supervisor: UserOut
    assigned_by_id: int
    status: AssignmentStatus
    conflict_reason: Optional[str] = None
    assigned_at: datetime

    class Config:
        from_attributes = True

class ProjectSummaryOut(BaseModel):
    id: int
    group_id: int
    level: str = "Licence"
    title: str
    description: str
    objectives: Optional[str] = None
    technologies: Optional[str] = None
    start_date: datetime
    status: ProjectStatus
    shared_subject_group: Optional[str] = None
    quitus_granted: bool
    quitus_granted_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class StudentGroupBriefOut(BaseModel):
    id: int
    name: str
    filiere: str
    level: str = "Licence"
    solo_derogation: bool = False
    academic_year: str
    members: List[GroupMemberOut] = []
    assignments: List[GroupAssignmentOut] = []

    class Config:
        from_attributes = True

class DefenseProjectOut(BaseModel):
    id: int
    group_id: int
    level: str = "Licence"
    title: str
    description: str
    status: ProjectStatus
    quitus_granted: bool
    group: Optional[StudentGroupBriefOut] = None

    class Config:
        from_attributes = True

class StudentGroupOut(BaseModel):
    id: int
    name: str
    filiere: str
    level: str = "Licence"
    solo_derogation: bool = False
    academic_year: str
    created_by_id: Optional[int]
    created_at: datetime
    members: List[GroupMemberOut] = []
    assignments: List[GroupAssignmentOut] = []
    project_id: Optional[int] = None
    project: Optional[ProjectSummaryOut] = None

    class Config:
        from_attributes = True

class AssignSupervisorRequest(BaseModel):
    supervisor_id: int

class ReportConflictRequest(BaseModel):
    conflict_reason: str


# --- PROPOSAL SCHEMAS ---
class ProposalCreate(BaseModel):
    title: str
    description: str
    objectives: Optional[str] = None
    technologies: Optional[str] = None
    company_name: Optional[str] = None
    difference_note: Optional[str] = None
    level: Optional[str] = None
    is_catalog: bool = False

class ProposalDecision(BaseModel):
    status: ProposalStatus # approved or rejected
    rejection_reason: Optional[str] = None
    difference_note: Optional[str] = None

class SubjectProposalOut(BaseModel):
    id: int
    group_id: Optional[int] = None
    proposed_by_id: int
    proposer: Optional[UserOut] = None
    level: str = "Licence"
    is_catalog: bool = False
    title: str
    description: str
    objectives: Optional[str] = None
    technologies: Optional[str] = None
    company_name: Optional[str] = None
    status: ProposalStatus
    rejection_reason: Optional[str] = None
    similarity_flag: bool = False
    similar_to_id: Optional[int] = None
    difference_note: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class SubjectInterestCreate(BaseModel):
    message: Optional[str] = None

class SubjectInterestOut(BaseModel):
    id: int
    student_id: int
    proposal_id: int
    message: Optional[str] = None
    status: str
    created_at: datetime
    student: Optional[UserOut] = None

    class Config:
        from_attributes = True


# --- PROJECT SCHEMAS ---
class ProjectOut(BaseModel):
    id: int
    group_id: int
    level: str = "Licence"
    is_abandoned: bool = False
    title: str
    description: str
    objectives: Optional[str] = None
    technologies: Optional[str] = None
    start_date: datetime
    status: ProjectStatus
    shared_subject_group: Optional[str] = None
    quitus_granted: bool
    quitus_granted_at: Optional[datetime] = None
    quitus_granted_by_id: Optional[int] = None
    group: Optional[StudentGroupOut] = None

    class Config:
        from_attributes = True

class QuitusGrant(BaseModel):
    granted: bool = True


# --- TASK SCHEMAS ---
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None

class TaskUpdate(BaseModel):
    status: Optional[TaskStatus] = None
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    is_approved: Optional[bool] = None

class TaskOut(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    status: TaskStatus
    created_by_id: int
    proposed_by_student: bool
    is_approved: bool
    created_at: datetime
    creator: Optional[UserOut] = None

    class Config:
        from_attributes = True


# --- DELIVERABLE SCHEMAS ---
class DeliverableReview(BaseModel):
    review_status: ReviewStatus
    review_reason: Optional[str] = None
    review_notes: Optional[str] = None

class DeliverableOut(BaseModel):
    id: int
    project_id: int
    milestone: MilestoneType
    version_number: int
    file_path: str
    file_name: str
    file_size: int
    review_status: ReviewStatus
    review_reason: Optional[str] = None
    review_notes: Optional[str] = None
    score: Optional[float] = None
    uploaded_by_id: int
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    uploader: Optional[UserOut] = None

    class Config:
        from_attributes = True


# --- CODE VERSION SCHEMAS ---
class CodeVersionCreate(BaseModel):
    repo_url: Optional[str] = None
    version_number: str
    description: str

class CodeVersionOut(BaseModel):
    id: int
    project_id: int
    repo_url: Optional[str] = None
    zip_path: Optional[str] = None
    version_number: str
    description: str
    uploaded_by_id: int
    created_at: datetime
    uploader: Optional[UserOut] = None

    class Config:
        from_attributes = True


# --- JOURNAL ENTRY & WEEKLY LOG SCHEMAS ---
class JournalEntryCreate(BaseModel):
    week_number: int
    text: str

class JournalEntryOut(BaseModel):
    id: int
    project_id: int
    student_id: int
    week_number: int
    text: str
    created_at: datetime
    student: Optional[UserOut] = None

    class Config:
        from_attributes = True

class WeeklyLogCreate(BaseModel):
    week_number: int
    log_date: str
    done_content: str
    difficulties: Optional[str] = None
    next_steps: Optional[str] = None

class WeeklyLogComment(BaseModel):
    supervisor_comment: str

class WeeklyLogOut(BaseModel):
    id: int
    project_id: int
    student_id: int
    week_number: int
    log_date: str
    done_content: str
    difficulties: Optional[str] = None
    next_steps: Optional[str] = None
    attachment_path: Optional[str] = None
    supervisor_comment: Optional[str] = None
    commented_at: Optional[datetime] = None
    is_locked: bool
    created_at: datetime
    updated_at: datetime
    student: Optional[UserOut] = None

    class Config:
        from_attributes = True


# --- MESSAGE SCHEMAS ---
class MessageCreate(BaseModel):
    text: str
    related_task_id: Optional[int] = None
    related_version_id: Optional[int] = None

class MessageOut(BaseModel):
    id: int
    project_id: Optional[int] = None
    group_id: Optional[int] = None
    sender_id: int
    text: str
    related_task_id: Optional[int] = None
    related_version_id: Optional[int] = None
    is_read: bool
    created_at: datetime
    sender: Optional[UserOut] = None

    class Config:
        from_attributes = True


# --- ROOM & DEFENSE SCHEMAS ---
class RoomCreate(BaseModel):
    name: str
    capacity: int = 30
    has_projector: bool = True
    has_videoconf: bool = False
    has_sound_system: bool = False

class RoomOut(BaseModel):
    id: int
    name: str
    capacity: int
    has_projector: bool
    has_videoconf: bool
    has_sound_system: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class RoomRequestCreate(BaseModel):
    preferred_room_id: Optional[int] = None
    date: str  # YYYY-MM-DD
    start_time: str  # HH:MM
    duration_minutes: int = 60
    min_capacity: int = 15
    needs_projector: bool = True
    needs_videoconf: bool = False
    needs_sound: bool = False
    comments: Optional[str] = None

class RoomRequestDecision(BaseModel):
    status: RequestStatus
    rejection_reason: Optional[str] = None
    approved_room_id: Optional[int] = None

class RoomRequestOut(BaseModel):
    id: int
    project_id: int
    requested_by_id: int
    preferred_room_id: Optional[int] = None
    date: str
    start_time: str
    duration_minutes: int
    min_capacity: int
    needs_projector: bool
    needs_videoconf: bool
    needs_sound: bool
    comments: Optional[str] = None
    status: RequestStatus
    rejection_reason: Optional[str] = None
    decided_by_id: Optional[int] = None
    created_at: datetime
    preferred_room: Optional[RoomOut] = None
    requester: Optional[UserOut] = None

    class Config:
        from_attributes = True

class JuryMemberOut(BaseModel):
    id: int
    defense_id: int
    professor_id: int
    role: JuryRole
    professor: Optional[UserOut] = None

    class Config:
        from_attributes = True

class DefenseScheduleCreate(BaseModel):
    project_id: int
    room_id: int
    date: str
    start_time: str
    end_time: str
    president_id: int
    rapporteur_id: int
    supervisor_id: int

class DefenseGrading(BaseModel):
    notes_presentation: float = Field(..., ge=0, le=20)
    notes_work: float = Field(..., ge=0, le=20)
    notes_report: float = Field(..., ge=0, le=20)
    supervisor_comments: Optional[str] = None
    jury_comments: Optional[str] = None
    publish_immediately: bool = False

class DefenseSessionOut(BaseModel):
    id: int
    project_id: int
    room_id: int
    date: str
    start_time: str
    end_time: str
    duration_minutes: int = 60
    status: DefenseStatus
    original_date: Optional[str] = None
    postponement_reason: Optional[str] = None
    notes_presentation: Optional[float] = None
    notes_work: Optional[float] = None
    notes_report: Optional[float] = None
    final_grade: Optional[float] = None
    mention: Optional[str] = None
    supervisor_comments: Optional[str] = None
    jury_comments: Optional[str] = None
    grades_published: bool = False
    published_at: Optional[datetime] = None
    pv_generated: bool
    pv_path: Optional[str] = None
    created_at: datetime
    room: Optional[RoomOut] = None
    jury_members: List[JuryMemberOut] = []
    project: Optional[DefenseProjectOut] = None

    class Config:
        from_attributes = True

class AutoScheduleRequest(BaseModel):
    start_date: str
    end_date: str
    slot_duration_minutes: int = 60
    daily_start_time: str = "08:30"
    daily_end_time: str = "17:30"
    max_defenses_per_day_per_prof: int = 6
    level: Optional[str] = None

class PostponeDefenseRequest(BaseModel):
    new_date: str
    new_start_time: str
    new_end_time: str
    reason: str


# --- ATTENDANCE & ACADEMIC DOSSIER SCHEMAS ---
class AttendanceOut(BaseModel):
    id: int
    student_id: int
    course_name: str
    session_date: datetime
    week_number: Optional[int] = None
    status: AttendanceStatus
    justification_file: Optional[str] = None
    justification_reason: Optional[str] = None
    justification_status: str
    submitted_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class JustificationSubmit(BaseModel):
    reason: str

class AttendanceMarkRequest(BaseModel):
    student_id: int
    course_name: str = "Réunion d'encadrement PFE"
    session_date: Optional[datetime] = None
    week_number: Optional[int] = None
    status: AttendanceStatus

class JustificationReviewRequest(BaseModel):
    decision: str  # kept optional for backward compatibility

class StudentModuleRecordOut(BaseModel):
    id: int
    module_code: str
    module_name: str
    semester: str
    grade: float
    total_sessions: int
    present_count: int
    absent_count: int
    attendance_rate: float = 0.0

    class Config:
        from_attributes = True

class AcademicDossierOut(BaseModel):
    student: UserOut
    filiere: Optional[str] = None
    level: Optional[str] = None
    project_title: Optional[str] = None
    modules: List[StudentModuleRecordOut] = []
    overall_average: Optional[float] = None
    global_module_attendance_rate: float = 100.0
    pfe_sessions: List[AttendanceOut] = []


# --- LEVEL RULE SCHEMAS ---
class LevelRuleOut(BaseModel):
    id: int
    level: str
    min_group_size: int
    max_group_size: int
    allow_solo_derogation: bool
    deliverables_label: str
    jury_size: int
    defense_duration_minutes: int
    updated_at: datetime

    class Config:
        from_attributes = True

class LevelRuleUpdate(BaseModel):
    min_group_size: int = Field(..., ge=1, le=5)
    max_group_size: int = Field(..., ge=1, le=6)
    allow_solo_derogation: bool = True
    deliverables_label: str
    jury_size: int = Field(..., ge=2, le=7)
    defense_duration_minutes: int = Field(..., ge=20, le=180)


# --- NOTIFICATION & ALERT SCHEMAS ---
class NotificationOut(BaseModel):
    id: int
    user_id: int
    type: str
    title: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class AlertOut(BaseModel):
    id: int
    type: AlertType
    project_id: Optional[int] = None
    professor_id: Optional[int] = None
    details: str
    status: str
    decided_by_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True

class AuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    target_type: str
    target_id: Optional[int] = None
    details: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
