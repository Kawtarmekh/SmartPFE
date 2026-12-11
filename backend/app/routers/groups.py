"""
Module Groupes & Affectations (préfixe /api/groups).
Gère la constitution des groupes d'étudiants (unicité R1 : 1 étudiant = 1 groupe),
l'affectation d'un encadrant (plafond R4 = 5 groupes) et le signalement de conflits (R3).
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, UserRole, StudentGroup, GroupMember, GroupAssignment, 
    AssignmentStatus, Project, LevelRule
)
from app.schemas import (
    GroupCreate, StudentGroupOut, AssignSupervisorRequest, 
    ReportConflictRequest, GroupMemberOut
)
from app.utils.rbac import get_current_user, require_role, verify_student_group_access
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/groups", tags=["Groupes & Affectations"])

@router.post("", response_model=StudentGroupOut)
def create_group(
    payload: GroupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only Admin or designated responsible (can_assign_groups)
    if current_user.role != UserRole.ADMIN and not current_user.can_assign_groups:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seul l'administrateur ou un responsable d'affectation peut constituer des groupes."
        )

    level = payload.level if payload.level in ("Licence", "Master", "Doctorat") else "Licence"
    rule = db.query(LevelRule).filter(LevelRule.level == level).first()
    min_sz = rule.min_group_size if rule else (2 if level == "Licence" else 1)
    max_sz = rule.max_group_size if rule else (3 if level == "Licence" else 1)
    allow_solo = rule.allow_solo_derogation if rule else True

    if payload.student_ids:
        count = len(payload.student_ids)
        if count > max_sz:
            raise HTTPException(
                status_code=400,
                detail=f"Taille de groupe invalide pour {level} : maximum {max_sz} étudiant(s) autorisé(s)."
            )
        if count < min_sz:
            if not (level == "Licence" and count == 1 and payload.solo_derogation and allow_solo):
                raise HTTPException(
                    status_code=400,
                    detail=f"Le niveau {level} exige au minimum {min_sz} étudiant(s) par groupe (sauf dérogation admin)."
                )

    # R1: Check student uniqueness across active groups
    for sid in payload.student_ids:
        existing = db.query(GroupMember).filter(GroupMember.student_id == sid).first()
        if existing:
            student = db.query(User).filter(User.id == sid).first()
            sname = student.full_name if student else f"ID {sid}"
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"L'étudiant {sname} appartient déjà au groupe #{existing.group_id}. R1 : un étudiant = un seul groupe actif."
            )

    group = StudentGroup(
        name=payload.name,
        filiere=payload.filiere,
        level=level,
        solo_derogation=bool(payload.solo_derogation),
        academic_year=payload.academic_year,
        created_by_id=current_user.id,
        created_at=datetime.utcnow()
    )
    db.add(group)
    db.flush()

    for sid in payload.student_ids:
        gm = GroupMember(group_id=group.id, student_id=sid, joined_at=datetime.utcnow())
        db.add(gm)
        create_notification(db, sid, "info", "Nouveau Groupe", f"Vous avez été ajouté au groupe {group.name}.")

    db.commit()
    db.refresh(group)

    log_action(db, "CREATE_GROUP", "student_group", group.id, current_user.id, f"Création du groupe {group.name} ({len(payload.student_ids)} étudiants)")
    return group


@router.post("/{group_id}/assign-supervisor", response_model=StudentGroupOut)
def assign_supervisor(
    group_id: int,
    payload: AssignSupervisorRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN and not current_user.can_assign_groups:
        raise HTTPException(status_code=403, detail="Non autorisé.")

    group = db.query(StudentGroup).filter(StudentGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Groupe non trouvé.")

    supervisor = db.query(User).filter(
        User.id == payload.supervisor_id,
        User.role == UserRole.SUPERVISOR
    ).first()
    if not supervisor:
        raise HTTPException(status_code=404, detail="Enseignant introuvable ou rôle invalide.")

    # R4: Check supervisor max groups threshold
    active_assignments_count = db.query(GroupAssignment).filter(
        GroupAssignment.supervisor_id == supervisor.id,
        GroupAssignment.status == AssignmentStatus.ACTIVE
    ).count()

    if active_assignments_count >= supervisor.max_groups:
        raise HTTPException(
            status_code=400,
            detail=f"Le professeur {supervisor.full_name} a atteint sa charge maximale ({active_assignments_count}/{supervisor.max_groups} groupes)."
        )

    # Deactivate existing active assignment if any
    prev_assignments = db.query(GroupAssignment).filter(
        GroupAssignment.group_id == group.id,
        GroupAssignment.status == AssignmentStatus.ACTIVE
    ).all()
    for prev in prev_assignments:
        prev.status = AssignmentStatus.REASSIGNED
        create_notification(db, prev.supervisor_id, "warning", "Réaffectation", f"Le groupe {group.name} a été réaffecté à un autre encadrant.")

    new_assign = GroupAssignment(
        group_id=group.id,
        supervisor_id=supervisor.id,
        assigned_by_id=current_user.id,
        status=AssignmentStatus.ACTIVE,
        assigned_at=datetime.utcnow()
    )
    db.add(new_assign)

    # Notifications
    create_notification(db, supervisor.id, "info", "Nouveau groupe affecté", f"Le groupe {group.name} ({group.filiere}) vous a été affecté.")
    for m in group.members:
        create_notification(db, m.student_id, "info", "Encadrant affecté", f"Votre encadrant de PFE est Pr. {supervisor.full_name}.")

    db.commit()
    db.refresh(group)

    log_action(db, "ASSIGN_SUPERVISOR", "student_group", group.id, current_user.id, f"Affectation de Pr. {supervisor.full_name} au groupe {group.name}")
    return group


@router.post("/{group_id}/report-conflict")
def report_supervisor_conflict(
    group_id: int,
    payload: ReportConflictRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR]))
):
    assignment = db.query(GroupAssignment).filter(
        GroupAssignment.group_id == group_id,
        GroupAssignment.supervisor_id == current_user.id,
        GroupAssignment.status == AssignmentStatus.ACTIVE
    ).first()

    if not assignment:
        raise HTTPException(status_code=404, detail="Affectation active introuvable pour ce groupe.")

    assignment.status = AssignmentStatus.CONFLICT_REPORTED
    assignment.conflict_reason = payload.conflict_reason
    db.commit()

    log_action(db, "REPORT_SUPERVISOR_CONFLICT", "student_group", group_id, current_user.id, f"Pr. {current_user.full_name} signale un conflit: {payload.conflict_reason}")
    return {"message": "Conflit signalé à l'administration. Une réaffectation sera effectuée."}


@router.get("/my-group", response_model=Optional[StudentGroupOut])
def get_my_group(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == UserRole.STUDENT:
        membership = db.query(GroupMember).filter(GroupMember.student_id == current_user.id).first()
        if not membership:
            return None
        return membership.group
    elif current_user.role == UserRole.SUPERVISOR:
        # Returns the first active group or None
        assign = db.query(GroupAssignment).filter(
            GroupAssignment.supervisor_id == current_user.id,
            GroupAssignment.status == AssignmentStatus.ACTIVE
        ).first()
        return assign.group if assign else None
    return None


@router.get("/my-supervised-groups", response_model=List[StudentGroupOut])
def get_my_supervised_groups(
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR]))
):
    assignments = db.query(GroupAssignment).filter(
        GroupAssignment.supervisor_id == current_user.id,
        GroupAssignment.status == AssignmentStatus.ACTIVE
    ).all()
    groups = [a.group for a in assignments if a.group]
    if level and level != "Tous":
        groups = [g for g in groups if (g.level or "Licence") == level]
    return groups


@router.get("/by-level", response_model=List[StudentGroupOut])
def list_groups_for_student_level(
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Liste en lecture seule des groupes du niveau de l'étudiant (noms, membres, statut, sans accès aux messages privés)."""
    target_level = level or (current_user.level if current_user.role == UserRole.STUDENT else None)
    query = db.query(StudentGroup)
    if target_level and target_level != "Tous":
        query = query.filter(StudentGroup.level == target_level)
    return query.order_by(StudentGroup.id.asc()).all()


@router.get("", response_model=List[StudentGroupOut])
def list_all_groups(
    filiere: Optional[str] = None,
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN and not current_user.can_assign_groups:
        raise HTTPException(status_code=403, detail="Accès réservé à l'administration ou au coordinateur.")
    query = db.query(StudentGroup)
    if filiere:
        query = query.filter(StudentGroup.filiere == filiere)
    if level and level != "Tous":
        query = query.filter(StudentGroup.level == level)
    return query.all()


@router.get("/{group_id}", response_model=StudentGroupOut)
def get_group_details(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_student_group_access(group_id, current_user, db)
    group = db.query(StudentGroup).filter(StudentGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Groupe non trouvé.")
    return group
