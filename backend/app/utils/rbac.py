"""
Contrôle d'accès basé sur les rôles (RBAC) et cloisonnement strict des groupes (règles R1, R5).
Vérifie le token JWT, autorise uniquement les rôles attendus (require_role) et bloque par HTTP 403
tout étudiant essayant d'accéder aux données d'un autre groupe ou projet.
"""
from typing import List, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, UserRole, AccountStatus, StudentGroup, GroupMember, Project
from app.utils.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

def get_current_user(token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Non authentifié. Token manquant.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session invalide ou expirée. Veuillez vous reconnecter.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id: int = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Jeton d'authentification invalide.",
        )
    
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé.",
        )
    
    if user.account_status == AccountStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Votre compte est en attente de validation par l'administrateur.",
        )
    elif user.account_status == AccountStatus.DISABLED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Votre compte a été désactivé par l'administration.",
        )
    
    return user

def require_role(allowed_roles: List[UserRole]):
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Accès refusé. Rôle requis: {[r.value for r in allowed_roles]}",
            )
        return current_user
    return role_checker

def verify_student_group_access(group_id: int, current_user: User, db: Session) -> bool:
    """Ensure a student can only view/interact with their own group (strict RBAC)."""
    if current_user.role == UserRole.ADMIN:
        return True
    
    if current_user.role == UserRole.STUDENT:
        membership = db.query(GroupMember).filter(
            GroupMember.group_id == group_id,
            GroupMember.student_id == current_user.id
        ).first()
        if not membership:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Accès interdit : vous ne faites pas partie de ce groupe.",
            )
        return True

    if current_user.role == UserRole.SUPERVISOR:
        group = db.query(StudentGroup).filter(StudentGroup.id == group_id).first()
        if not group:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Groupe non trouvé.")
        # Check active assignment
        active_assignment = [a for a in group.assignments if a.supervisor_id == current_user.id and a.status.value == "active"]
        if not active_assignment:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Accès interdit : vous n'êtes pas l'encadrant assigné à ce groupe.",
            )
        return True

    return False

def verify_project_access(project_id: int, current_user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Projet non trouvé.")
    
    verify_student_group_access(project.group_id, current_user, db)
    return project
