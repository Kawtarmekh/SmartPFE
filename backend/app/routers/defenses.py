"""
Module Soutenances & Planification (préfixe /api/defenses).
Gère les demandes de salles, le solveur automatique Zéro-Conflit (R7-R11), l'ajustement manuel,
la délibération du jury (grille 25%/45%/30%) et la génération/téléchargement des PDF (Convocation et PV).
"""
import os
from typing import List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import (
    User, UserRole, Project, DefenseSession, DefenseStatus,
    Room, RoomRequest, RequestStatus, JuryMember, JuryRole, GroupMember
)
from app.schemas import (
    DefenseSessionOut, RoomRequestCreate, RoomRequestOut, RoomRequestDecision,
    DefenseScheduleCreate, DefenseGrading, AutoScheduleRequest, PostponeDefenseRequest
)
from app.utils.rbac import get_current_user, require_role
from app.services.scheduler_engine import ZeroConflictScheduler, add_minutes_hhmm, times_overlap
from app.services.pdf_service import generate_convocation_pdf, generate_pv_pdf
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/defenses", tags=["Soutenances & Planification"])


@router.get("/occupied-slots")
def get_occupied_room_slots(
    room_id: int,
    date: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retourne les créneaux déjà réservés ou occupés pour une salle et une date données
    afin de griser ces horaires dans le calendrier de réservation.
    """
    occupied = []
    defenses = db.query(DefenseSession).filter(
        DefenseSession.room_id == room_id,
        DefenseSession.date == date,
        DefenseSession.status.in_([DefenseStatus.SCHEDULED, DefenseStatus.COMPLETED]),
    ).all()
    for d in defenses:
        occupied.append({
            "start_time": d.start_time,
            "end_time": d.end_time,
            "source": "defense",
            "label": "Réservée (Soutenance planifiée)",
        })

    requests = db.query(RoomRequest).filter(
        RoomRequest.preferred_room_id == room_id,
        RoomRequest.date == date,
        RoomRequest.status.in_([RequestStatus.PENDING, RequestStatus.APPROVED]),
    ).all()
    for r in requests:
        end_t = add_minutes_hhmm(r.start_time, r.duration_minutes)
        # Avoid exact duplicate entry if already approved into a defense session
        if not any(o["start_time"] == r.start_time and o["end_time"] == end_t for o in occupied):
            occupied.append({
                "start_time": r.start_time,
                "end_time": end_t,
                "source": "request",
                "label": "Réservée par un autre professeur" if r.requested_by_id != current_user.id else "Votre réservation existante",
                "status": r.status.value if hasattr(r.status, "value") else str(r.status),
            })

    occupied.sort(key=lambda x: x["start_time"])
    return occupied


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

    if payload.preferred_room_id:
        end_time_str = add_minutes_hhmm(payload.start_time, payload.duration_minutes)
        scheduler = ZeroConflictScheduler(db)
        overlap_msg = scheduler.check_room_overlap(
            payload.preferred_room_id,
            payload.date,
            payload.start_time,
            end_time_str,
            buffer_minutes=settings.ROOM_BUFFER_MINUTES,
        )
        if overlap_msg:
            raise HTTPException(
                status_code=409,
                detail=f"Créneau indisponible : {overlap_msg}"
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

        end_time_str = add_minutes_hhmm(req.start_time, req.duration_minutes)

        # R8: Check room interval availability in same transaction
        scheduler = ZeroConflictScheduler(db)
        overlap_err = scheduler.check_room_overlap(
            chosen_room_id,
            req.date,
            req.start_time,
            end_time_str,
            buffer_minutes=settings.ROOM_BUFFER_MINUTES,
            exclude_request_id=req.id,
        )
        if overlap_err:
            raise HTTPException(
                status_code=400,
                detail=f"R8 : Conflit ! {overlap_err}"
            )

        req.status = RequestStatus.APPROVED
        req.decided_by_id = admin.id

        # Create defense session within same transaction
        defense = DefenseSession(
            project_id=req.project_id,
            room_id=chosen_room_id,
            date=req.date,
            start_time=req.start_time,
            end_time=end_time_str,
            duration_minutes=req.duration_minutes,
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
        create_notification(
            db,
            req.requested_by_id,
            "success",
            "Réservation de salle approuvée",
            f"Votre réservation pour le {req.date} ({req.start_time} - {end_time_str}) a été approuvée."
        )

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
        max_defenses_per_day=payload.max_defenses_per_day_per_prof,
        slot_duration_minutes=payload.slot_duration_minutes,
        daily_start_time=payload.daily_start_time,
        daily_end_time=payload.daily_end_time,
        level=payload.level if payload.level and payload.level != "Tous" else None,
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
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(DefenseSession)
    if date:
        query = query.filter(DefenseSession.date == date)
    if room_id:
        query = query.filter(DefenseSession.room_id == room_id)
    results = query.order_by(DefenseSession.date.asc(), DefenseSession.start_time.asc()).all()
    if level and level != "Tous":
        results = [d for d in results if d.project and (d.project.level or "Licence") == level]
    if filiere:
        results = [d for d in results if d.project and d.project.group and d.project.group.filiere == filiere]
    return results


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
    defense = db.query(DefenseSession).filter(DefenseSession.project_id == project.id).first()
    if not defense:
        return None

    out = DefenseSessionOut.model_validate(defense)
    if not defense.grades_published:
        out.notes_presentation = None
        out.notes_work = None
        out.notes_report = None
        out.final_grade = None
        out.mention = None
        out.supervisor_comments = None
        out.jury_comments = None
    return out


@router.get("/my-jury-sessions", response_model=List[DefenseSessionOut])
def get_my_jury_sessions(
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR]))
):
    defense_ids = [j.defense_id for j in db.query(JuryMember.defense_id).filter(JuryMember.professor_id == current_user.id).all()]
    if not defense_ids:
        return []
    results = db.query(DefenseSession).filter(DefenseSession.id.in_(defense_ids)).order_by(DefenseSession.date.asc()).all()
    if level and level != "Tous":
        results = [d for d in results if d.project and (d.project.level or "Licence") == level]
    return results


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
    Computes weighted final grade, saves comments, generates PV PDF, and respects controlled publication.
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
    if payload.supervisor_comments is not None:
        defense.supervisor_comments = payload.supervisor_comments
    if payload.jury_comments is not None:
        defense.jury_comments = payload.jury_comments
    defense.status = DefenseStatus.COMPLETED

    # Generate PV PDF automatically
    pv_filename = f"pv_defense_{defense.id}.pdf"
    pv_path = generate_pv_pdf(defense, pv_filename)
    defense.pv_generated = True
    defense.pv_path = pv_path

    if payload.publish_immediately:
        defense.grades_published = True
        defense.published_at = datetime.utcnow()
        for m in defense.project.group.members:
            create_notification(
                db, m.student_id, "success",
                "Votre note de PFE est disponible",
                f"Votre note finale est de {final_grade}/20 (Mention : {mention}). Le PV officiel est disponible au téléchargement."
            )

    db.commit()
    db.refresh(defense)

    log_action(db, "GRADE_DEFENSE", "defense_session", defense.id, current_user.id, f"Note finale {final_grade}/20 - {mention} (publié={defense.grades_published})")
    return defense


@router.post("/{defense_id}/publish", response_model=DefenseSessionOut)
def publish_defense_grades(
    defense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.ADMIN, UserRole.SUPERVISOR]))
):
    """Publie officiellement le PV et la note afin qu'ils deviennent visibles par l'étudiant."""
    defense = db.query(DefenseSession).filter(DefenseSession.id == defense_id).first()
    if not defense:
        raise HTTPException(status_code=404, detail="Soutenance introuvable.")
    if defense.final_grade is None:
        raise HTTPException(status_code=400, detail="Les notes doivent être saisies avant publication du PV.")

    defense.grades_published = True
    defense.published_at = datetime.utcnow()
    if defense.project:
        defense.project.status = "completed"
    for m in defense.project.group.members:
        create_notification(
            db, m.student_id, "success",
            "Votre note de PFE est disponible",
            f"Le PV officiel a été validé. Votre note finale ({defense.final_grade}/20 - Mention {defense.mention}) et les commentaires du jury sont disponibles."
        )
    db.commit()
    db.refresh(defense)
    log_action(db, "PUBLISH_GRADES", "defense_session", defense.id, current_user.id, f"Publication officielle de la note soutenance #{defense.id}")
    return defense


@router.post("/{defense_id}/postpone", response_model=DefenseSessionOut)
def postpone_defense(
    defense_id: int,
    payload: PostponeDefenseRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    defense = db.query(DefenseSession).filter(DefenseSession.id == defense_id).first()
    if not defense:
        raise HTTPException(status_code=404, detail="Soutenance introuvable.")
    if not payload.reason.strip():
        raise HTTPException(status_code=400, detail="Le motif du report est obligatoire.")

    scheduler = ZeroConflictScheduler(db)
    overlap_err = scheduler.check_room_overlap(
        defense.room_id, payload.new_date, payload.new_start_time, payload.new_end_time,
        exclude_defense_id=defense.id
    )
    if overlap_err:
        raise HTTPException(status_code=400, detail=f"Conflit sur le nouveau créneau : {overlap_err}")

    if not defense.original_date:
        defense.original_date = defense.date
    defense.date = payload.new_date
    defense.start_time = payload.new_start_time
    defense.end_time = payload.new_end_time
    defense.postponement_reason = payload.reason
    defense.status = DefenseStatus.SCHEDULED
    db.commit()
    db.refresh(defense)
    log_action(db, "POSTPONE_DEFENSE", "defense_session", defense.id, admin.id, f"Report au {payload.new_date} {payload.new_start_time} : {payload.reason}")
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
    if current_user.role == UserRole.STUDENT and not defense.grades_published:
        raise HTTPException(status_code=403, detail="Le PV officiel sera téléchargeable après publication officielle des résultats.")

    filename = f"pv_defense_{defense.id}.pdf"
    file_path = generate_pv_pdf(defense, filename)

    return FileResponse(
        file_path,
        media_type="application/pdf",
        filename=f"PV_Soutenance_{defense.project.group.name}.pdf"
    )
