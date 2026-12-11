"""
Module Assiduité, Justificatifs & Dossier Académique (préfixe /api/attendances).
Assure la confidentialité stricte des absences et du dossier académique (étudiant, encadrant, jury, admin),
le dépôt direct de justificatifs (PDF, JPG ou PNG <= 5 Mo) sans validation/rejet enseignant ni alertes de seuil,
et l'exposition du dossier académique en lecture seule pour aider à la notation finale.
"""
import os
import shutil
import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    Attendance, AttendanceStatus, User, UserRole,
    GroupMember, GroupAssignment, AssignmentStatus,
    StudentModuleRecord, Project
)
from app.schemas import (
    AttendanceOut, AttendanceMarkRequest, JustificationReviewRequest,
    AcademicDossierOut, StudentModuleRecordOut, UserOut
)
from app.utils.rbac import get_current_user, require_role, verify_dossier_access
from app.config import settings
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/attendances", tags=["Assiduité, Justificatifs & Dossier Académique"])

@router.get("/my-records", response_model=List[AttendanceOut])
def get_my_attendances(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT]))
):
    return db.query(Attendance).filter(Attendance.student_id == current_user.id).order_by(Attendance.session_date.desc()).all()

@router.get("/student/{student_id}", response_model=List[AttendanceOut])
def get_student_attendances(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # R13: only student, supervisor or admin
    if current_user.role == UserRole.STUDENT and current_user.id != student_id:
        raise HTTPException(status_code=403, detail="R13 : Données d'assiduité strictement confidentielles.")
    
    return db.query(Attendance).filter(Attendance.student_id == student_id).order_by(Attendance.session_date.desc()).all()

@router.post("/{attendance_id}/justification", response_model=AttendanceOut)
def upload_justification(
    attendance_id: int,
    reason: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT]))
):
    attendance = db.query(Attendance).filter(
        Attendance.id == attendance_id,
        Attendance.student_id == current_user.id
    ).first()

    if not attendance:
        raise HTTPException(status_code=404, detail="Absence non trouvée.")

    allowed_exts = [".pdf", ".jpg", ".jpeg", ".png"]
    ext = os.path.splitext(file.filename.lower())[1]
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail="Formats autorisés : PDF, JPG, PNG.")

    filename = f"justif_{attendance_id}_{current_user.id}{ext}"
    filepath = os.path.join(settings.JUSTIFICATIONS_DIR, filename)

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    if os.path.getsize(filepath) > 5 * 1024 * 1024:
        os.remove(filepath)
        raise HTTPException(status_code=400, detail="Taille maximale autorisée : 5 Mo.")

    attendance.justification_file = filepath
    attendance.justification_reason = reason
    attendance.justification_status = "attached"
    attendance.status = AttendanceStatus.JUSTIFIED
    attendance.submitted_at = datetime.utcnow()
    db.commit()
    db.refresh(attendance)

    # Notifier simplement l'encadrant qu'un justificatif a été rattaché (aucune étape accept/refus requise)
    gm = db.query(GroupMember).filter(GroupMember.student_id == current_user.id).first()
    if gm:
        assign = db.query(GroupAssignment).filter(
            GroupAssignment.group_id == gm.group_id,
            GroupAssignment.status == AssignmentStatus.ACTIVE,
        ).first()
        if assign:
            create_notification(
                db,
                assign.supervisor_id,
                "info",
                "Justificatif déposé",
                f"{current_user.full_name} a joint un justificatif pour la séance « {attendance.course_name} »."
            )
            db.commit()

    log_action(db, "UPLOAD_JUSTIFICATION", "attendance", attendance.id, current_user.id, f"Justificatif rattaché à l'absence #{attendance.id}")
    return attendance


@router.get("/justification-file/{attendance_id}")
def download_justification_file(
    attendance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    att = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not att or not att.justification_file:
        raise HTTPException(status_code=404, detail="Justificatif introuvable.")
    verify_dossier_access(att.student_id, current_user, db)
    if not os.path.exists(att.justification_file):
        raise HTTPException(status_code=404, detail="Fichier justificatif absent sur le serveur.")
    return FileResponse(att.justification_file, filename=os.path.basename(att.justification_file))


@router.get("/dossier/{student_id}", response_model=AcademicDossierOut)
def get_student_academic_dossier(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Dossier académique complet en lecture seule (accessible à l'étudiant, son encadrant, son jury et l'admin) :
    - Tous les modules avec notes et taux de présence par module
    - Séances d'encadrement PFE (Présent, Absent, En retard) et justificatifs joints
    """
    verify_dossier_access(student_id, current_user, db)

    student = db.query(User).filter(User.id == student_id, User.role == UserRole.STUDENT).first()
    if not student:
        raise HTTPException(status_code=404, detail="Étudiant introuvable.")

    gm = db.query(GroupMember).filter(GroupMember.student_id == student.id).first()
    project_title = None
    if gm:
        proj = db.query(Project).filter(Project.group_id == gm.group_id).first()
        if proj:
            project_title = proj.title

    raw_modules = db.query(StudentModuleRecord).filter(StudentModuleRecord.student_id == student.id).all()
    modules_out = []
    total_sessions_all = 0
    total_present_all = 0
    for m in raw_modules:
        rate = round((m.present_count / m.total_sessions) * 100, 1) if m.total_sessions > 0 else 100.0
        total_sessions_all += m.total_sessions
        total_present_all += m.present_count
        modules_out.append(StudentModuleRecordOut(
            id=m.id,
            module_code=m.module_code,
            module_name=m.module_name,
            semester=m.semester,
            grade=m.grade,
            total_sessions=m.total_sessions,
            present_count=m.present_count,
            absent_count=m.absent_count,
            attendance_rate=rate,
        ))

    overall_avg = round(sum(m.grade for m in raw_modules) / len(raw_modules), 2) if raw_modules else None
    global_rate = round((total_present_all / total_sessions_all) * 100, 1) if total_sessions_all > 0 else 100.0

    pfe_sessions = db.query(Attendance).filter(Attendance.student_id == student.id).order_by(Attendance.session_date.desc()).all()

    return AcademicDossierOut(
        student=UserOut.model_validate(student),
        filiere=student.filiere,
        level=student.level,
        project_title=project_title,
        modules=modules_out,
        overall_average=overall_avg,
        global_module_attendance_rate=global_rate,
        pfe_sessions=[AttendanceOut.model_validate(s) for s in pfe_sessions],
    )


@router.get("/supervisor/all")
def get_supervisor_attendances(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """Retourne tous les enregistrements d'assiduité des groupes encadrés par le professeur."""
    if current_user.role == UserRole.ADMIN:
        records = db.query(Attendance).order_by(Attendance.session_date.desc()).all()
    else:
        assigns = db.query(GroupAssignment).filter(
            GroupAssignment.supervisor_id == current_user.id,
            GroupAssignment.status == AssignmentStatus.ACTIVE
        ).all()
        group_ids = [a.group_id for a in assigns]
        student_ids = [m.student_id for m in db.query(GroupMember).filter(GroupMember.group_id.in_(group_ids)).all()] if group_ids else []
        records = db.query(Attendance).filter(Attendance.student_id.in_(student_ids)).order_by(Attendance.session_date.desc()).all() if student_ids else []

    out = []
    for r in records:
        st = r.student
        gm = db.query(GroupMember).filter(GroupMember.student_id == r.student_id).first()
        out.append({
            "id": r.id,
            "student_id": r.student_id,
            "student_name": st.full_name if st else "",
            "student_cne": st.cne if st else "",
            "filiere": st.filiere if st else "",
            "group_id": gm.group_id if gm else None,
            "group_name": gm.group.name if (gm and gm.group) else "",
            "course_name": r.course_name,
            "session_date": r.session_date,
            "status": r.status.value if hasattr(r.status, "value") else r.status,
            "justification_file": r.justification_file,
            "justification_reason": r.justification_reason,
            "justification_status": r.justification_status,
            "submitted_at": r.submitted_at,
        })
    return out


@router.post("/mark", response_model=AttendanceOut)
def mark_attendance(
    payload: AttendanceMarkRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """Permet à l'encadrant de pointer la présence ou l'absence d'un étudiant."""
    student = db.query(User).filter(User.id == payload.student_id, User.role == UserRole.STUDENT).first()
    if not student:
        raise HTTPException(status_code=404, detail="Étudiant introuvable.")

    if current_user.role == UserRole.SUPERVISOR:
        gm = db.query(GroupMember).filter(GroupMember.student_id == student.id).first()
        if not gm:
            raise HTTPException(status_code=403, detail="Étudiant sans groupe.")
        assign = db.query(GroupAssignment).filter(
            GroupAssignment.group_id == gm.group_id,
            GroupAssignment.supervisor_id == current_user.id,
            GroupAssignment.status == AssignmentStatus.ACTIVE
        ).first()
        if not assign:
            raise HTTPException(status_code=403, detail="Cet étudiant n'appartient pas à vos groupes encadrés.")

    att = Attendance(
        student_id=payload.student_id,
        course_name=payload.course_name,
        session_date=payload.session_date or datetime.utcnow(),
        week_number=payload.week_number,
        status=payload.status,
        justification_status="none"
    )
    db.add(att)
    db.commit()
    db.refresh(att)

    log_action(db, "MARK_ATTENDANCE", "attendance", att.id, current_user.id, f"Pointage {payload.status.value} pour étudiant #{payload.student_id}")
    return att


@router.put("/{attendance_id}/review-justification", response_model=AttendanceOut)
def review_justification(
    attendance_id: int,
    payload: JustificationReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """Approuve ou refuse le justificatif d'absence soumis par un étudiant."""
    att = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Enregistrement d'assiduité introuvable.")

    if payload.decision not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Décision invalide (approved ou rejected).")

    att.justification_status = payload.decision
    if payload.decision == "approved":
        att.status = AttendanceStatus.JUSTIFIED
    else:
        att.status = AttendanceStatus.ABSENT

    db.commit()
    db.refresh(att)

    create_notification(
        db,
        att.student_id,
        "success" if payload.decision == "approved" else "warning",
        "Justificatif d'absence examiné",
        f"Votre justificatif pour la séance '{att.course_name}' a été {'accepté' if payload.decision == 'approved' else 'refusé'}."
    )
    db.commit()

    log_action(db, "REVIEW_JUSTIFICATION", "attendance", att.id, current_user.id, f"Justificatif #{att.id} : {payload.decision}")
    return att
