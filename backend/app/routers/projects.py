"""
Module Projets PFE (préfixe /api/projects).
Centralise le suivi collaboratif complet : consultation du projet, octroi/révocation du Quitus (R7),
tableau Kanban des tâches, dépôt et revue des 3 livrables PDF (R6), versions de code GitHub,
messagerie interne, journal de bord hebdomadaire, et espace consolidé + notation continue de l'encadrant.
"""
import os
import shutil
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, UserRole, Project, ProjectStatus, Task, TaskStatus,
    Deliverable, MilestoneType, ReviewStatus, CodeVersion,
    JournalEntry, Message, GroupMember, StudentGroup,
    GroupAssignment, AssignmentStatus, Attendance, AttendanceStatus,
    AuditLog, SubjectProposal
)
from app.schemas import (
    ProjectOut, TaskCreate, TaskUpdate, TaskOut,
    DeliverableReview, DeliverableOut, CodeVersionCreate, CodeVersionOut,
    JournalEntryCreate, JournalEntryOut, MessageCreate, MessageOut, QuitusGrant,
    StudentGroupOut, SubjectProposalOut, AttendanceOut
)
from app.utils.rbac import get_current_user, require_role, verify_project_access
from app.config import settings
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/projects", tags=["Projets PFE"])

@router.get("/my-project", response_model=Optional[ProjectOut])
def get_my_project(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retourne le projet actif associé au groupe de l'étudiant connecté (ou None s'il n'en a pas encore)."""
    if current_user.role == UserRole.STUDENT:
        membership = db.query(GroupMember).filter(GroupMember.student_id == current_user.id).first()
        if not membership:
            return None
        return db.query(Project).filter(Project.group_id == membership.group_id).first()
    return None

@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Récupère les informations détaillées d'un projet après vérification des droits d'accès (isolation RBAC R5)."""
    project = verify_project_access(project_id, current_user, db)
    return project

@router.post("/{project_id}/quitus", response_model=ProjectOut)
def update_quitus(
    project_id: int,
    payload: QuitusGrant,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """Phase 5: L'encadrant accorde le Quitus pour autoriser la soutenance."""
    project = verify_project_access(project_id, current_user, db)
    
    # Check if final deliverable has been validated
    final_approved = db.query(Deliverable).filter(
        Deliverable.project_id == project_id,
        Deliverable.milestone == MilestoneType.FINAL,
        Deliverable.review_status == ReviewStatus.APPROVED
    ).first()

    if payload.granted and not final_approved:
        # Warning but allowed if supervisor decides
        pass

    project.quitus_granted = payload.granted
    project.quitus_granted_at = datetime.utcnow() if payload.granted else None
    project.quitus_granted_by_id = current_user.id if payload.granted else None
    db.commit()
    db.refresh(project)

    # Notify students
    for m in project.group.members:
        if payload.granted:
            create_notification(db, m.student_id, "success", "Quitus Accordé", "Votre encadrant vous a accordé le Quitus. Votre soutenance peut maintenant être planifiée.")
        else:
            create_notification(db, m.student_id, "warning", "Quitus Révoqué", "Le Quitus de votre projet a été révoqué.")

    log_action(db, "GRANT_QUITUS" if payload.granted else "REVOKE_QUITUS", "project", project.id, current_user.id, f"Quitus pour projet {project.title}")
    return project

# --- KANBAN TASKS ---
# Gestion des tâches Kanban (À faire / En cours / Terminé) : les tâches proposées par un étudiant attendent l'approbation de l'encadrant.
@router.get("/{project_id}/tasks", response_model=List[TaskOut])
def get_tasks(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Liste toutes les tâches Kanban associées à un projet donné."""
    verify_project_access(project_id, current_user, db)
    return db.query(Task).filter(Task.project_id == project_id).all()

@router.post("/{project_id}/tasks", response_model=TaskOut)
def create_task(
    project_id: int,
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Crée une nouvelle tâche Kanban (auto-approuvée si créée par l'encadrant, sinon notifiée pour validation)."""
    project = verify_project_access(project_id, current_user, db)
    is_student = (current_user.role == UserRole.STUDENT)

    task = Task(
        project_id=project_id,
        title=payload.title,
        description=payload.description,
        due_date=payload.due_date,
        status=TaskStatus.TODO,
        created_by_id=current_user.id,
        proposed_by_student=is_student,
        is_approved=(not is_student),
        created_at=datetime.utcnow()
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    if is_student:
        # Notify supervisor of proposed task
        active_assign = [a for a in project.group.assignments if a.status.value == "active"]
        if active_assign:
            create_notification(db, active_assign[0].supervisor_id, "info", "Tâche proposée", f"Une nouvelle tâche '{task.title}' a été proposée par l'étudiant.")

    return task

@router.put("/{project_id}/tasks/{task_id}", response_model=TaskOut)
def update_task(
    project_id: int,
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Met à jour le statut Kanban (TODO/IN_PROGRESS/DONE), les détails ou l'approbation d'une tâche existante."""
    verify_project_access(project_id, current_user, db)
    task = db.query(Task).filter(Task.id == task_id, Task.project_id == project_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")

    if payload.status is not None:
        task.status = payload.status
    if payload.title is not None:
        task.title = payload.title
    if payload.description is not None:
        task.description = payload.description
    if payload.due_date is not None:
        task.due_date = payload.due_date
    if payload.is_approved is not None and current_user.role in [UserRole.SUPERVISOR, UserRole.ADMIN]:
        task.is_approved = payload.is_approved

    db.commit()
    db.refresh(task)
    return task

# --- DELIVERABLES ---
# Dépôt des 3 jalons obligatoires (Cadrage, Intermédiaire, Final) en PDF <= 20 Mo et revue motivée (R6) par l'encadrant.
@router.get("/{project_id}/deliverables", response_model=List[DeliverableOut])
def get_deliverables(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Récupère l'historique versionné des livrables déposés pour ce projet."""
    verify_project_access(project_id, current_user, db)
    return db.query(Deliverable).filter(Deliverable.project_id == project_id).order_by(Deliverable.milestone, Deliverable.version_number.desc()).all()

@router.post("/{project_id}/deliverables", response_model=DeliverableOut)
def upload_deliverable(
    project_id: int,
    milestone: MilestoneType = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Enregistre un nouveau livrable PDF (vérifie l'extension .pdf, la limite 20 Mo, incrémente la version et notifie l'encadrant)."""
    project = verify_project_access(project_id, current_user, db)

    # Check file type (PDF required by specification)
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Seuls les fichiers au format PDF sont autorisés.")

    # Calculate version number
    last_version = db.query(Deliverable).filter(
        Deliverable.project_id == project_id,
        Deliverable.milestone == milestone
    ).order_by(Deliverable.version_number.desc()).first()

    next_version = (last_version.version_number + 1) if last_version else 1

    # Save file
    safe_filename = f"proj_{project_id}_{milestone.value}_v{next_version}.pdf"
    save_path = os.path.join(settings.DELIVERABLES_DIR, safe_filename)

    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size = os.path.getsize(save_path)
    if file_size > 20 * 1024 * 1024:  # 20 MB limit
        os.remove(save_path)
        raise HTTPException(status_code=400, detail="La taille du fichier dépasse la limite autorisée (20 Mo).")

    deliverable = Deliverable(
        project_id=project_id,
        milestone=milestone,
        version_number=next_version,
        file_path=save_path,
        file_name=file.filename,
        file_size=file_size,
        review_status=ReviewStatus.PENDING,
        uploaded_by_id=current_user.id,
        created_at=datetime.utcnow()
    )
    db.add(deliverable)
    db.commit()
    db.refresh(deliverable)

    # Notify supervisor
    active_assign = [a for a in project.group.assignments if a.status.value == "active"]
    if active_assign:
        create_notification(db, active_assign[0].supervisor_id, "info", "Nouveau livrable déposé", f"Le livrable {milestone.value} (v{next_version}) a été déposé pour le projet {project.title}.")

    log_action(db, "UPLOAD_DELIVERABLE", "deliverable", deliverable.id, current_user.id, f"Dépôt {milestone.value} v{next_version}")
    return deliverable

@router.post("/{project_id}/deliverables/{deliverable_id}/review", response_model=DeliverableOut)
def review_deliverable(
    project_id: int,
    deliverable_id: int,
    payload: DeliverableReview,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """Évalue un livrable (Validé, À modifier ou Refusé) avec motif obligatoire en cas de refus (règle R6) et notification du groupe."""
    project = verify_project_access(project_id, current_user, db)
    deliverable = db.query(Deliverable).filter(
        Deliverable.id == deliverable_id,
        Deliverable.project_id == project_id
    ).first()
    if not deliverable:
        raise HTTPException(status_code=404, detail="Livrable introuvable.")

    # R6: Refusal requires mandatory reason
    if payload.review_status == ReviewStatus.REJECTED:
        if not payload.review_reason or not payload.review_reason.strip():
            raise HTTPException(status_code=400, detail="R6 : Le rejet d'un livrable exige obligatoirement un motif explicite.")

    deliverable.review_status = payload.review_status
    deliverable.review_reason = payload.review_reason
    deliverable.review_notes = payload.review_notes
    deliverable.reviewed_at = datetime.utcnow()
    db.commit()
    db.refresh(deliverable)

    status_labels = {
        ReviewStatus.APPROVED: "Validé",
        ReviewStatus.REJECTED: "Refusé",
        ReviewStatus.REVISION_NEEDED: "À modifier"
    }
    label = status_labels.get(payload.review_status, payload.review_status.value)
    for m in project.group.members:
        create_notification(db, m.student_id, "info", f"Livrable {label}", f"Votre livrable {deliverable.milestone.value} a été évalué : {label}.")

    log_action(db, "REVIEW_DELIVERABLE", "deliverable", deliverable.id, current_user.id, f"Avis {label} sur {deliverable.milestone.value} v{deliverable.version_number}")
    return deliverable

# --- CODE VERSIONS ---
# Suivi des livraisons techniques (tag de version, URL du dépôt GitHub et description).
@router.get("/{project_id}/code-versions", response_model=List[CodeVersionOut])
def get_code_versions(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retourne les versions de code enregistrées sur le projet par ordre chronologique inverse."""
    verify_project_access(project_id, current_user, db)
    return db.query(CodeVersion).filter(CodeVersion.project_id == project_id).order_by(CodeVersion.created_at.desc()).all()

@router.post("/{project_id}/code-versions", response_model=CodeVersionOut)
def add_code_version(
    project_id: int,
    payload: CodeVersionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Publie une nouvelle version du code source (numéro de version, lien GitHub et notes)."""
    verify_project_access(project_id, current_user, db)
    code_v = CodeVersion(
        project_id=project_id,
        repo_url=payload.repo_url,
        version_number=payload.version_number,
        description=payload.description,
        uploaded_by_id=current_user.id,
        created_at=datetime.utcnow()
    )
    db.add(code_v)
    db.commit()
    db.refresh(code_v)
    return code_v

# --- MESSAGES ---
# Messagerie privée d'encadrement pouvant être liée à une tâche ou à une version de code précise.
@router.get("/{project_id}/messages", response_model=List[MessageOut])
def get_messages(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Récupère l'historique des messages échangés entre le groupe et son encadrant sur ce projet."""
    verify_project_access(project_id, current_user, db)
    return db.query(Message).filter(Message.project_id == project_id).order_by(Message.created_at.asc()).all()

@router.post("/{project_id}/messages", response_model=MessageOut)
def post_message(
    project_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Envoie un nouveau message dans le fil de discussion du projet (optionnellement lié à une version de code ou tâche)."""
    project = verify_project_access(project_id, current_user, db)
    msg = Message(
        project_id=project_id,
        sender_id=current_user.id,
        text=payload.text,
        related_task_id=payload.related_task_id,
        related_version_id=payload.related_version_id,
        created_at=datetime.utcnow()
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg

# --- JOURNAL ENTRIES ---
# Journal de bord hebdomadaire rédigé par les étudiants pour tracer l'avancement semaine par semaine.
@router.get("/{project_id}/journal", response_model=List[JournalEntryOut])
def get_journal(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Liste toutes les entrées du journal hebdomadaire du projet par numéro de semaine."""
    verify_project_access(project_id, current_user, db)
    return db.query(JournalEntry).filter(JournalEntry.project_id == project_id).order_by(JournalEntry.week_number.asc()).all()

@router.post("/{project_id}/journal", response_model=JournalEntryOut)
def add_journal_entry(
    project_id: int,
    payload: JournalEntryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT]))
):
    """Ajoute un nouveau compte-rendu hebdomadaire dans le journal de bord (réservé aux étudiants du groupe)."""
    verify_project_access(project_id, current_user, db)
    entry = JournalEntry(
        project_id=project_id,
        student_id=current_user.id,
        week_number=payload.week_number,
        text=payload.text,
        created_at=datetime.utcnow()
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


# --- EVALUATION ET NOTATION DES ETUDIANTS PAR L'ENCADRANT ---
class StudentGradePayload(BaseModel):
    grade: float
    feedback: Optional[str] = None

@router.get("/supervisor/student-evaluations")
def get_supervisor_student_evaluations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR]))
):
    """
    Permet à l'encadrant de consulter la liste détaillée de tous les étudiants
    de ses groupes encadrés avec leurs présences, leurs livrables et de leur attribuer une note.
    """
    assignments = db.query(GroupAssignment).filter(
        GroupAssignment.supervisor_id == current_user.id,
        GroupAssignment.status == AssignmentStatus.ACTIVE
    ).all()

    results = []
    for a in assignments:
        group = a.group
        if not group:
            continue

        project = db.query(Project).filter(Project.group_id == group.id).first()
        deliverables = []
        if project:
            delivs = db.query(Deliverable).filter(Deliverable.project_id == project.id).all()
            for d in delivs:
                deliverables.append({
                    "id": d.id,
                    "type": str(d.milestone.value if hasattr(d.milestone, 'value') else d.milestone),
                    "version": d.version_number,
                    "status": str(d.review_status.value if hasattr(d.review_status, 'value') else d.review_status),
                    "score": d.score,
                    "feedback": d.review_notes or d.review_reason
                })

        for member in group.members:
            student = member.student
            if not student:
                continue

            # Statistiques d'assiduité de l'étudiant
            attendances = db.query(Attendance).filter(Attendance.student_id == student.id).order_by(Attendance.session_date.desc()).all()
            total_att = len(attendances)
            presents = sum(1 for att in attendances if att.status == AttendanceStatus.PRESENT)
            absents = sum(1 for att in attendances if att.status == AttendanceStatus.ABSENT)
            excused = sum(1 for att in attendances if att.status == AttendanceStatus.JUSTIFIED)

            results.append({
                "student_id": student.id,
                "student_name": student.full_name,
                "student_email": student.email,
                "cne": student.cne or "CNE N/A",
                "filiere": student.filiere or group.filiere or "Génie Informatique",
                "group_id": group.id,
                "group_name": group.name,
                "academic_year": group.academic_year,
                "project_id": project.id if project else None,
                "project_title": project.title if project else "En cours de cadrage",
                "project_code": f"PFE-2026-{group.id:03d}",
                "quitus_granted": project.quitus_granted if project else False,
                "attendances_summary": {
                    "total": total_att,
                    "present": presents,
                    "absent": absents,
                    "excused": excused,
                    "unexcused": absents
                },
                "deliverables": deliverables,
                "supervisor_grade": member.supervisor_grade,
                "supervisor_feedback": member.supervisor_feedback,
                "graded_at": member.graded_at
            })

    return results


@router.get("/supervisor/group-workspace/{group_id}")
def get_supervisor_group_workspace(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """
    Vue consolidée d'un groupe pour l'encadrant :
    - Détails du groupe & membres (notes continues)
    - Propositions de sujet & similarité R10
    - Projet actif & état d'avancement (tâches Kanban, jalons)
    - Dernières versions de code
    - Messagerie d'encadrement avec le groupe
    - Journal de bord hebdomadaire
    - Relevé complet d'assiduité & justificatifs
    """
    group = db.query(StudentGroup).filter(StudentGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Groupe introuvable.")

    if current_user.role == UserRole.SUPERVISOR:
        assign = db.query(GroupAssignment).filter(
            GroupAssignment.group_id == group_id,
            GroupAssignment.supervisor_id == current_user.id,
            GroupAssignment.status == AssignmentStatus.ACTIVE
        ).first()
        if not assign:
            raise HTTPException(status_code=403, detail="Ce groupe n'est pas sous votre encadrement.")

    project = db.query(Project).filter(Project.group_id == group_id).first()
    proposals = db.query(SubjectProposal).filter(SubjectProposal.group_id == group_id).all()

    tasks = []
    deliverables = []
    code_versions = []
    messages = []
    journal_entries = []
    progress_percent = 0

    if project:
        tasks = db.query(Task).filter(Task.project_id == project.id).order_by(Task.created_at.desc()).all()
        deliverables = db.query(Deliverable).filter(Deliverable.project_id == project.id).order_by(Deliverable.milestone, Deliverable.version_number.desc()).all()
        code_versions = db.query(CodeVersion).filter(CodeVersion.project_id == project.id).order_by(CodeVersion.created_at.desc()).all()
        messages = db.query(Message).filter(
            (Message.project_id == project.id) | (Message.group_id == group_id)
        ).order_by(Message.created_at.asc()).all()
        journal_entries = db.query(JournalEntry).filter(JournalEntry.project_id == project.id).order_by(JournalEntry.week_number.desc()).all()

        if tasks:
            done_count = sum(1 for t in tasks if t.status == TaskStatus.DONE)
            progress_percent = round((done_count / len(tasks)) * 100)
    else:
        messages = db.query(Message).filter(Message.group_id == group_id).order_by(Message.created_at.asc()).all()

    # Assiduité détaillée par étudiant du groupe
    student_attendances = []
    for member in group.members:
        st = member.student
        if not st:
            continue
        atts = db.query(Attendance).filter(Attendance.student_id == st.id).order_by(Attendance.session_date.desc()).all()
        unexcused = sum(1 for a in atts if a.status == AttendanceStatus.ABSENT)
        student_attendances.append({
            "student": {
                "id": st.id,
                "full_name": st.full_name,
                "email": st.email,
                "cne": st.cne,
                "filiere": st.filiere,
                "level": st.level
            },
            "supervisor_grade": member.supervisor_grade,
            "supervisor_feedback": member.supervisor_feedback,
            "graded_at": member.graded_at,
            "unexcused_absences": unexcused,
            "present_count": sum(1 for a in atts if a.status == AttendanceStatus.PRESENT),
            "justified_count": sum(1 for a in atts if a.status == AttendanceStatus.JUSTIFIED),
            "records": [AttendanceOut.model_validate(a) for a in atts]
        })

    return {
        "group": StudentGroupOut.model_validate(group),
        "project": ProjectOut.model_validate(project) if project else None,
        "project_code": f"PFE-2026-{group.id:03d}",
        "progress_percent": progress_percent,
        "proposals": [SubjectProposalOut.model_validate(p) for p in proposals],
        "tasks": [TaskOut.model_validate(t) for t in tasks],
        "deliverables": [DeliverableOut.model_validate(d) for d in deliverables],
        "code_versions": [CodeVersionOut.model_validate(cv) for cv in code_versions],
        "messages": [MessageOut.model_validate(m) for m in messages],
        "journal_entries": [JournalEntryOut.model_validate(j) for j in journal_entries],
        "student_attendances": student_attendances
    }


@router.post("/supervisor/grade-student/{student_id}")
def grade_student_pfe(
    student_id: int,
    payload: StudentGradePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR]))
):
    """
    Enregistre la note finale d'encadrement continu PFE (sur 20) attribuée par le professeur.
    """
    if payload.grade < 0 or payload.grade > 20:
        raise HTTPException(status_code=400, detail="La note doit être comprise entre 0 et 20.")

    # Vérifier que l'étudiant est bien encadré par ce professeur
    member = db.query(GroupMember).filter(GroupMember.student_id == student_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Étudiant introuvable dans un groupe actif.")

    assignment = db.query(GroupAssignment).filter(
        GroupAssignment.group_id == member.group_id,
        GroupAssignment.supervisor_id == current_user.id,
        GroupAssignment.status == AssignmentStatus.ACTIVE
    ).first()

    if not assignment and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Vous n'êtes pas l'encadrant officiel de cet étudiant.")

    member.supervisor_grade = payload.grade
    member.supervisor_feedback = payload.feedback
    member.graded_at = datetime.utcnow()

    # Journalisation dans la piste d'audit (R12)
    audit = AuditLog(
        user_id=current_user.id,
        action="SUPERVISOR_GRADED_STUDENT",
        target_type="student",
        target_id=student_id,
        details=f"Note attribuée à l'étudiant #{student_id} : {payload.grade}/20. Feedback: {payload.feedback or 'N/A'}"
    )
    db.add(audit)
    db.commit()

    return {
        "success": True,
        "message": f"Note de {payload.grade}/20 enregistrée avec succès pour l'étudiant.",
        "student_id": student_id,
        "grade": payload.grade,
        "feedback": payload.feedback
    }

