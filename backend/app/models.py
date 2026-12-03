import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, ForeignKey, 
    Text, Float, Enum, UniqueConstraint, Index
)
from sqlalchemy.orm import relationship
from app.database import Base

class UserRole(str, enum.Enum):
    STUDENT = "student"
    SUPERVISOR = "supervisor"
    ADMIN = "admin"

class AccountStatus(str, enum.Enum):
    PENDING = "pending"
    ACTIVE = "active"
    DISABLED = "disabled"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    account_status = Column(Enum(AccountStatus), default=AccountStatus.PENDING, nullable=False)
    email_verified = Column(Boolean, default=False)
    photo = Column(String(255), nullable=True)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Student specific fields
    cne = Column(String(50), nullable=True, index=True)
    filiere = Column(String(100), nullable=True)
    level = Column(String(50), nullable=True)  # e.g. M2, 5ème année, Licence

    # Supervisor specific fields
    department = Column(String(100), nullable=True)
    grade = Column(String(100), nullable=True)  # e.g. Professeur, PES, PH, PA
    specialties = Column(String(255), nullable=True)
    max_groups = Column(Integer, default=5)
    max_defenses_per_day = Column(Integer, default=6)
    can_assign_groups = Column(Boolean, default=False)

    # Relationships
    group_memberships = relationship("GroupMember", back_populates="student")
    supervised_assignments = relationship("GroupAssignment", foreign_keys="GroupAssignment.supervisor_id", back_populates="supervisor")
    messages = relationship("Message", back_populates="sender")
    notifications = relationship("Notification", back_populates="user")
    attendances = relationship("Attendance", back_populates="student")


class StudentGroup(Base):
    __tablename__ = "student_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    filiere = Column(String(100), nullable=False)
    academic_year = Column(String(20), default="2025-2026")
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    members = relationship("GroupMember", back_populates="group", cascade="all, delete-orphan")
    assignments = relationship("GroupAssignment", back_populates="group", cascade="all, delete-orphan")
    proposals = relationship("SubjectProposal", back_populates="group", cascade="all, delete-orphan")
    project = relationship("Project", back_populates="group", uselist=False)


class GroupMember(Base):
    __tablename__ = "group_members"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("student_groups.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)  # R1: 1 student in 1 active group
    joined_at = Column(DateTime, default=datetime.utcnow)

    # Note et appréciation d'encadrement continu PFE de l'étudiant
    supervisor_grade = Column(Float, nullable=True)
    supervisor_feedback = Column(Text, nullable=True)
    graded_at = Column(DateTime, nullable=True)

    group = relationship("StudentGroup", back_populates="members")
    student = relationship("User", back_populates="group_memberships")


class AssignmentStatus(str, enum.Enum):
    ACTIVE = "active"
    REASSIGNED = "reassigned"
    CONFLICT_REPORTED = "conflict_reported"

class GroupAssignment(Base):
    __tablename__ = "group_assignments"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("student_groups.id"), nullable=False)
    supervisor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(Enum(AssignmentStatus), default=AssignmentStatus.ACTIVE, nullable=False)
    conflict_reason = Column(Text, nullable=True)
    assigned_at = Column(DateTime, default=datetime.utcnow)

    group = relationship("StudentGroup", back_populates="assignments")
    supervisor = relationship("User", foreign_keys=[supervisor_id], back_populates="supervised_assignments")
    assigner = relationship("User", foreign_keys=[assigned_by_id])


class ProposalStatus(str, enum.Enum):
    PROPOSED = "proposed"
    IN_DISCUSSION = "in_discussion"
    APPROVED = "approved"
    REJECTED = "rejected"

class SubjectProposal(Base):
    __tablename__ = "subject_proposals"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("student_groups.id"), nullable=False)
    proposed_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    objectives = Column(Text, nullable=True)
    technologies = Column(String(255), nullable=True)
    company_name = Column(String(255), nullable=True)
    status = Column(Enum(ProposalStatus), default=ProposalStatus.PROPOSED, nullable=False)
    rejection_reason = Column(Text, nullable=True)

    # Similarity fields
    normalized_title = Column(String(255), nullable=True)
    keywords = Column(String(255), nullable=True)
    similarity_flag = Column(Boolean, default=False)
    similar_to_id = Column(Integer, ForeignKey("subject_proposals.id"), nullable=True)
    difference_note = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    group = relationship("StudentGroup", back_populates="proposals")
    proposer = relationship("User", foreign_keys=[proposed_by_id])


class ProjectStatus(str, enum.Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    ARCHIVED = "archived"

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("student_groups.id"), unique=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    objectives = Column(Text, nullable=True)
    technologies = Column(String(255), nullable=True)
    start_date = Column(DateTime, default=datetime.utcnow)
    status = Column(Enum(ProjectStatus), default=ProjectStatus.ACTIVE, nullable=False)
    shared_subject_group = Column(String(100), nullable=True)

    # Quitus: mandatory gate for scheduling
    quitus_granted = Column(Boolean, default=False)
    quitus_granted_at = Column(DateTime, nullable=True)
    quitus_granted_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    group = relationship("StudentGroup", back_populates="project")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    deliverables = relationship("Deliverable", back_populates="project", cascade="all, delete-orphan")
    code_versions = relationship("CodeVersion", back_populates="project", cascade="all, delete-orphan")
    journal_entries = relationship("JournalEntry", back_populates="project", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="project", cascade="all, delete-orphan")
    defense = relationship("DefenseSession", back_populates="project", uselist=False)
    room_requests = relationship("RoomRequest", back_populates="project", cascade="all, delete-orphan")


class TaskStatus(str, enum.Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    due_date = Column(DateTime, nullable=True)
    status = Column(Enum(TaskStatus), default=TaskStatus.TODO, nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    proposed_by_student = Column(Boolean, default=False)
    is_approved = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="tasks")
    creator = relationship("User", foreign_keys=[created_by_id])


class MilestoneType(str, enum.Enum):
    CADRAGE = "cadrage"
    INTERMEDIAIRE = "intermediaire"
    FINAL = "final"

class ReviewStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    REVISION_NEEDED = "revision_needed"

class Deliverable(Base):
    __tablename__ = "deliverables"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    milestone = Column(Enum(MilestoneType), nullable=False)
    version_number = Column(Integer, default=1, nullable=False)
    file_path = Column(String(500), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_size = Column(Integer, nullable=False)  # in bytes
    review_status = Column(Enum(ReviewStatus), default=ReviewStatus.PENDING, nullable=False)
    review_reason = Column(Text, nullable=True)
    review_notes = Column(Text, nullable=True)
    score = Column(Float, nullable=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="deliverables")
    uploader = relationship("User", foreign_keys=[uploaded_by_id])


class CodeVersion(Base):
    __tablename__ = "code_versions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    repo_url = Column(String(500), nullable=True)
    zip_path = Column(String(500), nullable=True)
    version_number = Column(String(50), nullable=False)  # e.g. v1.0.0
    description = Column(Text, nullable=False)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="code_versions")
    uploader = relationship("User", foreign_keys=[uploaded_by_id])


class JournalEntry(Base):
    __tablename__ = "journal_entries"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    week_number = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="journal_entries")
    student = relationship("User", foreign_keys=[student_id])


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    group_id = Column(Integer, ForeignKey("student_groups.id"), nullable=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    text = Column(Text, nullable=False)
    related_task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    related_version_id = Column(Integer, ForeignKey("code_versions.id"), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="messages")
    sender = relationship("User", back_populates="messages")


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    capacity = Column(Integer, default=30, nullable=False)
    has_projector = Column(Boolean, default=True)
    has_videoconf = Column(Boolean, default=False)
    has_sound_system = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    defenses = relationship("DefenseSession", back_populates="room")


class RequestStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class RoomRequest(Base):
    __tablename__ = "room_requests"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    requested_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    preferred_room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    date = Column(String(20), nullable=False)  # YYYY-MM-DD
    start_time = Column(String(10), nullable=False)  # HH:MM
    duration_minutes = Column(Integer, default=60)
    min_capacity = Column(Integer, default=10)
    needs_projector = Column(Boolean, default=True)
    needs_videoconf = Column(Boolean, default=False)
    needs_sound = Column(Boolean, default=False)
    comments = Column(Text, nullable=True)
    status = Column(Enum(RequestStatus), default=RequestStatus.PENDING, nullable=False)
    rejection_reason = Column(Text, nullable=True)
    decided_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="room_requests")
    requester = relationship("User", foreign_keys=[requested_by_id])
    preferred_room = relationship("Room")


class DefenseStatus(str, enum.Enum):
    SCHEDULED = "scheduled"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    POSTPONED = "postponed"

class DefenseSession(Base):
    __tablename__ = "defense_sessions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), unique=True, nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    date = Column(String(20), nullable=False)  # YYYY-MM-DD
    start_time = Column(String(10), nullable=False)  # HH:MM
    end_time = Column(String(10), nullable=False)  # HH:MM
    status = Column(Enum(DefenseStatus), default=DefenseStatus.SCHEDULED, nullable=False)
    original_date = Column(String(20), nullable=True)
    postponement_reason = Column(Text, nullable=True)

    # Grading fields (out of 20)
    notes_presentation = Column(Float, nullable=True)
    notes_work = Column(Float, nullable=True)
    notes_report = Column(Float, nullable=True)
    final_grade = Column(Float, nullable=True)
    mention = Column(String(50), nullable=True)  # Très Bien, Bien, Assez Bien, Passable, Ajourné
    pv_generated = Column(Boolean, default=False)
    pv_path = Column(String(500), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="defense")
    room = relationship("Room", back_populates="defenses")
    jury_members = relationship("JuryMember", back_populates="defense", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint('room_id', 'date', 'start_time', name='uq_room_date_time'),
    )


class JuryRole(str, enum.Enum):
    PRESIDENT = "president"
    RAPPORTEUR = "rapporteur"
    SUPERVISOR = "supervisor"

class JuryMember(Base):
    __tablename__ = "jury_members"

    id = Column(Integer, primary_key=True, index=True)
    defense_id = Column(Integer, ForeignKey("defense_sessions.id"), nullable=False)
    professor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    role = Column(Enum(JuryRole), nullable=False)

    defense = relationship("DefenseSession", back_populates="jury_members")
    professor = relationship("User")

    __table_args__ = (
        UniqueConstraint('defense_id', 'professor_id', name='uq_defense_professor'),
    )


class AttendanceStatus(str, enum.Enum):
    ABSENT = "absent"
    JUSTIFIED = "justified"
    PRESENT = "present"

class Attendance(Base):
    __tablename__ = "attendances"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_name = Column(String(255), nullable=False)
    session_date = Column(DateTime, nullable=False)
    status = Column(Enum(AttendanceStatus), default=AttendanceStatus.ABSENT, nullable=False)
    justification_file = Column(String(500), nullable=True)
    justification_reason = Column(Text, nullable=True)
    justification_status = Column(String(50), default="none")  # none, pending, approved, rejected
    submitted_at = Column(DateTime, nullable=True)

    student = relationship("User", back_populates="attendances")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String(50), nullable=False)  # info, success, warning, alert
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")


class AlertType(str, enum.Enum):
    SAME_SUBJECT = "same_subject"
    JURY_OVERLOAD = "jury_overload"
    TIME_CONFLICT = "time_conflict"
    DOUBLE_BOOKING = "double_booking"

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    type = Column(Enum(AlertType), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    professor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    details = Column(Text, nullable=False)
    status = Column(String(50), default="pending")  # pending, resolved, dismissed
    decided_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)  # e.g. "VALIDATE_SUBJECT", "GRANT_QUITUS", "ASSIGN_SUPERVISOR"
    target_type = Column(String(50), nullable=False)  # "group", "project", "defense", etc.
    target_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
