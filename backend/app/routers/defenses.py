"""
Module Soutenances & Planification (préfixe /api/defenses).
Gère les demandes de salles, le solveur automatique Zéro-Conflit (R7-R11), l'ajustement manuel,
la délibération du jury (grille 25%/45%/30%) et la génération/téléchargement des PDF (Convocation et PV).
"""
import os
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, UserRole, Project, DefenseSession, DefenseStatus,
    Room, RoomRequest, RequestStatus, JuryMember, JuryRole, GroupMember
)
from app.schemas import (
    DefenseSessionOut, RoomRequestCreate, RoomRequestOut, RoomRequestDecision,
    DefenseScheduleCreate, DefenseGrading, AutoScheduleRequest
)
from app.utils.rbac import get_current_user, require_role
from app.services.scheduler_engine import ZeroConflictScheduler
from app.services.pdf_service import generate_convocation_pdf, generate_pv_pdf
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/defenses", tags=["Soutenances & Planification"])

# --- ROOM REQUESTS ---
@router.post("/room-requests", response_model=RoomRequestOut)
def request_room(
    project_id: int,
    payload: RoomRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Projet non trouvé.")
    
    # R7: Check quitus
    if not project.quitus_granted:
        raise HTTPException(
            status_code=400,
            detail="R7 : Le Quitus est obligatoire avant de demander une salle pour la soutenance."
        )

    req = RoomRequest(
        project_id=project_id,
        requested_by_id=current_user.id,
        preferred_room_id=payload.preferred_room_id,
        date=payload.date,
        start_time=payload.start_time,
        duration_minutes=payload.duration_minutes,
        min_capacity=payload.min_capacity,
        needs_projector=payload.needs_projector,
        needs_videoconf=payload.needs_videoconf,
        needs_sound=payload.needs_sound,
        comments=payload.comments,
        status=RequestStatus.PENDING,
        created_at=datetime.utcnow()
    )
    db.add(req)
    db.commit()
    db.refresh(req)

    log_action(db, "REQUEST_ROOM", "room_request", req.id, current_user.id, f"Demande salle {payload.date} {payload.start_time}")
    return req

@router.get("/room-requests", response_model=List[RoomRequestOut])
def list_room_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == UserRole.ADMIN:
        return db.query(RoomRequest).order_by(RoomRequest.created_at.desc()).all()
    elif current_user.role == UserRole.SUPERVISOR:
        return db.query(RoomRequest).filter(RoomRequest.requested_by_id == current_user.id).all()
    return []

@router.post("/room-requests/{request_id}/decision", response_model=RoomRequestOut)
def decide_room_request(
    request_id: int,
    payload: RoomRequestDecision,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    req = db.query(RoomRequest).filter(RoomRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Demande introuvable.")

    if payload.status == RequestStatus.REJECTED:
        if not payload.rejection_reason or not payload.rejection_reason.strip():
            raise HTTPException(status_code=400, detail="R6 : Le rejet d'une demande de salle exige obligatoirement un motif.")
        req.status = RequestStatus.REJECTED
        req.rejection_reason = payload.rejection_reason
        req.decided_by_id = admin.id
        db.commit()
        db.refresh(req)
        return req

    elif payload.status == RequestStatus.APPROVED:
        chosen_room_id = payload.approved_room_id or req.preferred_room_id
        if not chosen_room_id:
            raise HTTPException(status_code=400, detail="Veuillez spécifier une salle approuvée.")

        # R8: Check room availability at that slot
        existing = db.query(DefenseSession).filter(
            DefenseSession.room_id == chosen_room_id,
            DefenseSession.date == req.date,
            DefenseSession.start_time == req.start_time,
            DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED])
        ).first()

        if existing:
            raise HTTPException(
                status_code=400,
                detail="R8 : Conflit ! Cette salle est déjà occupée sur ce créneau."
            )

        req.status = RequestStatus.APPROVED
        req.decided_by_id = admin.id

        # Calculate end_time
        start_h, start_m = map(int, req.start_time.split(":"))
        start_dt = datetime(2026, 1, 1, start_h, start_m)
        end_dt = start_dt + (datetime(2026, 1, 1, 0, req.duration_minutes) - datetime(2026, 1, 1, 0, 0))
        end_time_str = end_dt.strftime("%H:%M")

        # Create defense session within same transaction
        defense = DefenseSession(
            project_id=req.project_id,
            room_id=chosen_room_id,
            date=req.date,
            start_time=req.start_time,
            end_time=end_time_str,
            status=DefenseStatus.SCHEDULED,
            created_at=datetime.utcnow()
        )
        db.add(defense)
        db.flush()

        # Add supervisor as default jury member
        jm_sup = JuryMember(
            defense_id=defense.id,
            professor_id=req.requested_by_id,
            role=JuryRole.SUPERVISOR
        )
        db.add(jm_sup)

        db.commit()
        db.refresh(req)

        log_action(db, "APPROVE_ROOM_REQUEST", "defense_session", defense.id, admin.id, f"Soutenance planifiée salle #{chosen_room_id} le {req.date} {req.start_time}")
        return req

    raise HTTPException(status_code=400, detail="Statut non valide.")


# --- DEFENSE PLANNING & ENGINE ---
@router.post("/auto-schedule")
def trigger_auto_schedule(
    payload: AutoScheduleRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Executes the zero-conflict scheduling solver for all candidate projects."""
    scheduler = ZeroConflictScheduler(db)
    result = scheduler.schedule_all(
        start_date=payload.start_date,
        end_date=payload.end_date,
        max_defenses_per_day=payload.max_defenses_per_day_per_prof
    )
    log_action(db, "RUN_AUTO_SCHEDULER", "defenses", None, admin.id, f"Planification auto : {result.get('scheduled_count')} soutenances créées")
    return result

@router.post("/manual-schedule", response_model=DefenseSessionOut)
def manual_schedule(
    payload: DefenseScheduleCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Allows admin to schedule or adjust a defense manually while checking zero-conflict constraints."""
    scheduler = ZeroConflictScheduler(db)
    is_valid, error_msg = scheduler.validate_manual_assignment(
        project_id=payload.project_id,
        room_id=payload.room_id,
        date_str=payload.date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        president_id=payload.president_id,
        rapporteur_id=payload.rapporteur_id,
        supervisor_id=payload.supervisor_id
    )

    if not is_valid:
        raise HTTPException(status_code=400, detail=error_msg)

    # Check existing defense for project
    existing = db.query(DefenseSession).filter(DefenseSession.project_id == payload.project_id).first()
    if existing:
        existing.room_id = payload.room_id
        existing.date = payload.date
        existing.start_time = payload.start_time
        existing.end_time = payload.end_time
        existing.status = DefenseStatus.SCHEDULED
        # Replace jury
        db.query(JuryMember).filter(JuryMember.defense_id == existing.id).delete()
        defense = existing
    else:
        defense = DefenseSession(
            project_id=payload.project_id,
            room_id=payload.room_id,
            date=payload.date,
            start_time=payload.start_time,
            end_time=payload.end_time,
            status=DefenseStatus.SCHEDULED
        )
        db.add(defense)
        db.flush()

    jm1 = JuryMember(defense_id=defense.id, professor_id=payload.president_id, role=JuryRole.PRESIDENT)
    jm2 = JuryMember(defense_id=defense.id, professor_id=payload.rapporteur_id, role=JuryRole.RAPPORTEUR)
    jm3 = JuryMember(defense_id=defense.id, professor_id=payload.supervisor_id, role=JuryRole.SUPERVISOR)
    db.add_all([jm1, jm2, jm3])

    db.commit()
    db.refresh(defense)

    log_action(db, "MANUAL_SCHEDULE_DEFENSE", "defense_session", defense.id, admin.id, f"Soutenance manuelle le {defense.date} {defense.start_time}")
    return defense


@router.get("", response_model=List[DefenseSessionOut])
def list_defenses(
    date: Optional[str] = None,
    room_id: Optional[int] = None,
    filiere: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(DefenseSession)
    if date:
        query = query.filter(DefenseSession.date == date)
    if room_id:
        query = query.filter(DefenseSession.room_id == room_id)
    return query.order_by(DefenseSession.date.asc(), DefenseSession.start_time.asc()).all()


@router.get("/my-defense", response_model=Optional[DefenseSessionOut])
def get_my_defense(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT]))
):
    membership = db.query(GroupMember).filter(GroupMember.student_id == current_user.id).first()
    if not membership:
        return None
    project = db.query(Project).filter(Project.group_id == membership.group_id).first()
    if not project:
        return None
    return db.query(DefenseSession).filter(DefenseSession.project_id == project.id).first()


@router.get("/my-jury-sessions", response_model=List[DefenseSessionOut])
def get_my_jury_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR]))
):
    defense_ids = [j.defense_id for j in db.query(JuryMember.defense_id).filter(JuryMember.professor_id == current_user.id).all()]
    if not defense_ids:
        return []
    return db.query(DefenseSession).filter(DefenseSession.id.in_(defense_ids)).all()


@router.post("/{defense_id}/grade", response_model=DefenseSessionOut)
def submit_grades(
    defense_id: int,
    payload: DefenseGrading,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """
    Jury submits defense evaluation:
    - Presentation: 25%
    - Work / Technical: 45%
    - Report: 30%
    Computes weighted final grade and official mention.
    """
    defense = db.query(DefenseSession).filter(DefenseSession.id == defense_id).first()
    if not defense:
        raise HTTPException(status_code=404, detail="Soutenance introuvable.")

    final_grade = (payload.notes_presentation * 0.25) + (payload.notes_work * 0.45) + (payload.notes_report * 0.30)
    final_grade = round(final_grade, 2)

    if final_grade >= 16.0:
        mention = "Très Bien"
    elif final_grade >= 14.0:
        mention = "Bien"
    elif final_grade >= 12.0:
        mention = "Assez Bien"
    elif final_grade >= 10.0:
        mention = "Passable"
    else:
        mention = "Ajourné"

    defense.notes_presentation = payload.notes_presentation
    defense.notes_work = payload.notes_work
    defense.notes_report = payload.notes_report
    defense.final_grade = final_grade
    defense.mention = mention
    defense.status = DefenseStatus.COMPLETED

    # Generate PV PDF automatically
    pv_filename = f"pv_defense_{defense.id}.pdf"
    pv_path = generate_pv_pdf(defense, pv_filename)
    defense.pv_generated = True
    defense.pv_path = pv_path

    db.commit()
    db.refresh(defense)

    # Notify students
    for m in defense.project.group.members:
        create_notification(db, m.student_id, "success", "Résultat de soutenance", f"Votre note finale est de {final_grade}/20 (Mention : {mention}). Le PV est disponible.")

    log_action(db, "GRADE_DEFENSE", "defense_session", defense.id, current_user.id, f"Note finale {final_grade}/20 - {mention}")
    return defense


@router.get("/{defense_id}/convocation-pdf")
def download_convocation(
    defense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    defense = db.query(DefenseSession).filter(DefenseSession.id == defense_id).first()
    if not defense:
        raise HTTPException(status_code=404, detail="Soutenance introuvable.")

    filename = f"convocation_defense_{defense.id}.pdf"
    file_path = generate_convocation_pdf(defense, filename)

    return FileResponse(
        file_path,
        media_type="application/pdf",
        filename=f"Convocation_PFE_{defense.project.group.name}.pdf"
    )


@router.get("/{defense_id}/pv-pdf")
def download_pv(
    defense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    defense = db.query(DefenseSession).filter(DefenseSession.id == defense_id).first()
    if not defense:
        raise HTTPException(status_code=404, detail="Soutenance introuvable.")

    filename = f"pv_defense_{defense.id}.pdf"
    file_path = generate_pv_pdf(defense, filename)

    return FileResponse(
        file_path,
        media_type="application/pdf",
        filename=f"PV_Soutenance_{defense.project.group.name}.pdf"
    )
