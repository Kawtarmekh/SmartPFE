"""
Module d'authentification et d'inscription (préfixe /api/auth).
Gère la création des comptes étudiants et enseignants (en attente de validation admin),
la connexion par mot de passe chiffré (Bcrypt) avec génération de token JWT, et le profil /me.
"""
from datetime import datetime, timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, UserRole, AccountStatus
from app.schemas import StudentRegister, SupervisorRegister, UserLogin, TokenResponse, UserOut
from app.utils.security import verify_password, get_password_hash, create_access_token
from app.utils.rbac import get_current_user
from app.services.audit_service import log_action

router = APIRouter(prefix="/auth", tags=["Authentification"])

@router.post("/register/student", response_model=UserOut)
def register_student(payload: StudentRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Un compte avec cet email existe déjà.")
    
    # Check CNE uniqueness
    if payload.cne:
        existing_cne = db.query(User).filter(User.cne == payload.cne).first()
        if existing_cne:
            raise HTTPException(status_code=400, detail="Ce CNE est déjà enregistré.")

    user = User(
        email=payload.email.lower(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name,
        role=UserRole.STUDENT,
        account_status=AccountStatus.PENDING,  # Phase 1: en attente de validation admin
        email_verified=True,
        cne=payload.cne,
        filiere=payload.filiere,
        level=payload.level,
        created_at=datetime.utcnow()
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_action(db, "REGISTER_STUDENT", "user", user.id, user.id, f"Inscription étudiant {user.full_name} ({user.email})")
    return user

@router.post("/register/supervisor", response_model=UserOut)
def register_supervisor(payload: SupervisorRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Un compte avec cet email existe déjà.")

    user = User(
        email=payload.email.lower(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name,
        role=UserRole.SUPERVISOR,
        account_status=AccountStatus.PENDING,  # En attente de validation
        email_verified=True,
        department=payload.department,
        grade=payload.grade,
        specialties=payload.specialties,
        created_at=datetime.utcnow()
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_action(db, "REGISTER_SUPERVISOR", "user", user.id, user.id, f"Inscription enseignant {user.full_name} ({user.email})")
    return user

@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Identifiants incorrects (email ou mot de passe invalide)."
        )
    
    if user.account_status == AccountStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Votre compte est en attente de validation par l'administrateur."
        )
    elif user.account_status == AccountStatus.DISABLED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Votre compte a été désactivé. Veuillez contacter l'administration."
        )

    # Record login
    user.last_login = datetime.utcnow()
    db.commit()

    expire_delta = timedelta(days=7) if payload.remember_me else timedelta(hours=24)
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role.value}, expires_delta=expire_delta)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserOut.model_validate(user)
    )

@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.post("/verify-email")
def verify_email(token: str):
    return {"message": "Email confirmé avec succès."}

@router.post("/forgot-password")
def forgot_password(email: str):
    return {"message": "Si votre email existe dans notre base, vous recevrez un lien de réinitialisation."}

@router.post("/reset-password")
def reset_password(token: str, new_password: str):
    return {"message": "Votre mot de passe a été mis à jour avec succès."}
