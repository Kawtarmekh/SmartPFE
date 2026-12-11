"""
Module Assiduité & Justificatifs (préfixe /api/attendances).
Assure la confidentialité stricte des absences (R13), le dépôt de certificats médicaux <= 5 Mo
par les étudiants, et le pointage + alerte (>= 3 absences) côté encadrant.
"""
import os
import shutil
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    Attendance, AttendanceStatus, User, UserRole,
    GroupMember, GroupAssignment, AssignmentStatus
)
from app.schemas import AttendanceOut, AttendanceMarkRequest, JustificationReviewRequest
from app.utils.rbac import get_current_user, require_role
from app.config import settings
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/attendances", tags=["Assiduité & Justificatifs"])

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
    attendance.justification_status = "pending"
    attendance.submitted_at = datetime.utcnow()
    db.commit()
    db.refresh(attendance)

    log_action(db, "UPLOAD_JUSTIFICATION", "attendance", attendance.id, current_user.id, f"Justificatif pour absence #{attendance.id}")
    return attendance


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
        status=payload.status,
        justification_status="none"
    )
    db.add(att)
    db.commit()
    db.refresh(att)

    if payload.status == AttendanceStatus.ABSENT:
        unexcused_count = db.query(Attendance).filter(
            Attendance.student_id == payload.student_id,
            Attendance.status == AttendanceStatus.ABSENT
        ).count()
        if unexcused_count >= 3:
            create_notification(
                db,
                payload.student_id,
                "alert",
                "Alerte Absentéisme (R13)",
                f"Attention : vous avez cumulé {unexcused_count} absences non justifiées. Cela peut bloquer la délivrance du Quitus."
            )
            db.commit()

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
