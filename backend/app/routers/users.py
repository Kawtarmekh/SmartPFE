"""
Module Utilisateurs (préfixe /api/users).
Permet à l'administrateur de valider ou désactiver les inscriptions en attente,
et de lister les encadrants disponibles ou les étudiants sans groupe.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, UserRole, AccountStatus, GroupMember
from app.schemas import UserOut, UserStatusUpdate
from app.utils.rbac import get_current_user, require_role
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/users", tags=["Utilisateurs"])

@router.get("/pending", response_model=List[UserOut])
def get_pending_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    return db.query(User).filter(User.account_status == AccountStatus.PENDING).all()

@router.put("/{user_id}/status", response_model=UserOut)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé.")
    
    old_status = user.account_status
    user.account_status = payload.account_status
    db.commit()
    db.refresh(user)

    action_name = "APPROVE_USER" if payload.account_status == AccountStatus.ACTIVE else "UPDATE_USER_STATUS"
    log_action(db, action_name, "user", user.id, admin.id, f"Statut de {user.full_name} passé de {old_status} à {payload.account_status}")
    
    if payload.account_status == AccountStatus.ACTIVE:
        create_notification(db, user.id, "success", "Compte activé", "Votre compte SmartPFE a été validé par l'administration. Bienvenue !")
    
    return user

@router.get("/supervisors", response_model=List[UserOut])
def list_supervisors(
    department: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(User).filter(
        User.role == UserRole.SUPERVISOR,
        User.account_status == AccountStatus.ACTIVE
    )
    if department:
        query = query.filter(User.department == department)
    return query.all()

@router.get("/students/unassigned", response_model=List[UserOut])
def list_unassigned_students(
    filiere: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Students who are not yet in any active group."""
    assigned_ids = db.query(GroupMember.student_id).subquery()
    query = db.query(User).filter(
        User.role == UserRole.STUDENT,
        User.account_status == AccountStatus.ACTIVE,
        ~User.id.in_(assigned_ids)
    )
    if filiere:
        query = query.filter(User.filiere == filiere)
    return query.all()

@router.get("/all", response_model=List[UserOut])
def list_all_users(
    role: Optional[UserRole] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.all()
