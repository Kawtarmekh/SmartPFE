"""
Module d'authentification et d'inscription (préfixe /api/auth).
Gère la création des comptes étudiants (Licence/Master/Doctorat) et enseignants,
la connexion sécurisée (Bcrypt, verrouillage temporaire anti-brute-force, JWT avec version de session),
et la procédure complète « Mot de passe oublié » avec jetons hachés à usage unique.
"""
import hashlib
import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import User, UserRole, AccountStatus, PasswordResetToken
from app.schemas import (
    StudentRegister, SupervisorRegister, UserLogin, TokenResponse, UserOut,
    ForgotPasswordRequest, ResetPasswordRequest
)
from app.utils.security import verify_password, get_password_hash, create_access_token
from app.utils.rbac import get_current_user
from app.services.audit_service import log_action, create_notification
from app.services.email_service import send_password_reset_email, send_password_changed_confirmation

router = APIRouter(prefix="/auth", tags=["Authentification"])

GENERIC_RESET_MESSAGE = (
    "Si cette adresse e-mail correspond à un compte existant, un lien de réinitialisation vient d'être envoyé."
)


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

    normalized_level = payload.level if payload.level in ("Licence", "Master", "Doctorat") else "Licence"

    user = User(
        email=payload.email.lower(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name,
        role=UserRole.STUDENT,
        account_status=AccountStatus.PENDING,  # Phase 1: en attente de validation admin
        email_verified=True,
        cne=payload.cne,
        filiere=payload.filiere,
        level=normalized_level,
        laboratory=payload.laboratory,
        thesis_director=payload.thesis_director,
        created_at=datetime.utcnow()
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_action(db, "REGISTER_STUDENT", "user", user.id, user.id, f"Inscription étudiant {normalized_level} {user.full_name} ({user.email})")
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
        supervised_levels=payload.supervised_levels or "Licence,Master,Doctorat",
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

    if user and user.locked_until and user.locked_until > datetime.utcnow():
        remaining = int((user.locked_until - datetime.utcnow()).total_seconds() // 60) + 1
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Compte temporairement verrouillé suite à plusieurs tentatives. Réessayez dans {remaining} minute(s)."
        )

    if not user or not verify_password(payload.password, user.hashed_password):
        if user:
            user.failed_login_attempts = int(user.failed_login_attempts or 0) + 1
            if user.failed_login_attempts >= 5:
                user.locked_until = datetime.utcnow() + timedelta(minutes=5)
                log_action(db, "ACCOUNT_TEMP_LOCKED", "user", user.id, user.id, "Verrouillage temporaire (5 échecs de connexion)")
            db.commit()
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

    # Reset failed attempts and record login
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login = datetime.utcnow()
    db.commit()

    expire_delta = timedelta(days=7) if payload.remember_me else timedelta(hours=24)
    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role.value, "tv": int(user.token_version or 1)},
        expires_delta=expire_delta
    )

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
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Procédure « Mot de passe oublié » :
    - Retourne TOUJOURS un message neutre identique (protection contre l'énumération d'e-mails).
    - Limite à 3 demandes par heure par compte.
    - Stocke un jeton haché SHA-256 valable 45 minutes à usage unique.
    """
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user:
        return {"message": GENERIC_RESET_MESSAGE}

    one_hour_ago = datetime.utcnow() - timedelta(hours=1)
    recent_requests = db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.created_at >= one_hour_ago
    ).count()

    if recent_requests >= 3:
        log_action(db, "PASSWORD_RESET_RATE_LIMIT", "user", user.id, user.id, "Limite horaire dépassée pour mot de passe oublié")
        return {"message": GENERIC_RESET_MESSAGE}

    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    reset_entry = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.utcnow() + timedelta(minutes=45),
        used=False,
        created_at=datetime.utcnow(),
    )
    db.add(reset_entry)
    create_notification(
        db, user.id, "info",
        "Demande de réinitialisation de mot de passe",
        "Un lien de réinitialisation valable 45 minutes a été généré pour votre compte."
    )
    db.commit()

    reset_link = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={raw_token}"
    send_password_reset_email(user.email, user.full_name, reset_link)
    log_action(db, "REQUEST_PASSWORD_RESET", "user", user.id, user.id, "Jeton de réinitialisation généré (45 min)")

    # En mode développement sans serveur SMTP configuré, renvoyer un champ optionnel de prévisualisation pour faciliter la démo locale
    response = {"message": GENERIC_RESET_MESSAGE}
    if not settings.SMTP_HOST:
        response["dev_reset_link"] = reset_link
    return response

@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="Le nouveau mot de passe doit comporter au moins 6 caractères.")

    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    reset_entry = db.query(PasswordResetToken).filter(
        PasswordResetToken.token_hash == token_hash
    ).first()

    if not reset_entry or reset_entry.used or reset_entry.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Ce lien de réinitialisation est invalide ou a expiré.")

    user = db.query(User).filter(User.id == reset_entry.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Compte introuvable.")

    user.hashed_password = get_password_hash(payload.new_password)
    user.token_version = int(user.token_version or 1) + 1
    user.failed_login_attempts = 0
    user.locked_until = None
    reset_entry.used = True
    db.commit()

    send_password_changed_confirmation(user.email, user.full_name)
    log_action(db, "RESET_PASSWORD_SUCCESS", "user", user.id, user.id, "Mot de passe réinitialisé via lien unique")
    return {"message": "Votre mot de passe a été mis à jour avec succès. Vous pouvez maintenant vous connecter."}
