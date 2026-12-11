"""
Module Gestion du Profil Utilisateur (préfixe /api/profile).
Permet à chaque utilisateur (étudiant, encadrant, admin) de mettre à jour son profil,
gérer sa photo (upload/remplacement/suppression <= 2 Mo, redimensionnement Pillow),
changer son mot de passe et déconnecter toutes ses sessions actives.
"""
import os
import io
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from PIL import Image
from app.database import get_db
from app.models import User, UserRole
from app.schemas import UserOut, ProfileUpdate, PasswordChangeRequest
from app.utils.rbac import get_current_user
from app.utils.security import verify_password, get_password_hash
from app.config import settings
from app.services.audit_service import log_action

router = APIRouter(prefix="/profile", tags=["Profil & Sécurité"])


@router.get("", response_model=UserOut)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("", response_model=UserOut)
def update_my_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.full_name is not None and payload.full_name.strip():
        current_user.full_name = payload.full_name.strip()

    if current_user.role == UserRole.STUDENT:
        if payload.filiere is not None:
            current_user.filiere = payload.filiere
        if payload.level in ["Licence", "Master", "Doctorat"]:
            current_user.level = payload.level
        if payload.laboratory is not None:
            current_user.laboratory = payload.laboratory
        if payload.thesis_director is not None:
            current_user.thesis_director = payload.thesis_director

    if current_user.role == UserRole.SUPERVISOR:
        if payload.department is not None:
            current_user.department = payload.department
        if payload.grade is not None:
            current_user.grade = payload.grade
        if payload.specialties is not None:
            current_user.specialties = payload.specialties
        if payload.supervised_levels is not None:
            current_user.supervised_levels = payload.supervised_levels

    db.commit()
    db.refresh(current_user)
    log_action(db, "UPDATE_PROFILE", "user", current_user.id, current_user.id, "Mise à jour du profil utilisateur")
    return current_user


@router.post("/photo", response_model=UserOut)
async def upload_profile_photo(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    allowed_exts = [".jpg", ".jpeg", ".png"]
    ext = os.path.splitext((file.filename or "").lower())[1]
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail="Format invalide : uniquement JPG ou PNG autorisé.")

    raw_bytes = await file.read()
    if len(raw_bytes) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="La taille maximale autorisée pour la photo est de 2 Mo.")

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img = img.convert("RGB")
        img.thumbnail((320, 320))
    except Exception:
        raise HTTPException(status_code=400, detail="Le fichier fourni n'est pas une image JPG/PNG valide.")

    os.makedirs(settings.PROFILES_DIR, exist_ok=True)
    # Delete previous photo file if any
    if current_user.photo:
        old_name = os.path.basename(current_user.photo)
        old_path = os.path.join(settings.PROFILES_DIR, old_name)
        if os.path.exists(old_path):
            try:
                os.remove(old_path)
            except OSError:
                pass

    new_name = f"avatar_{current_user.id}_{uuid.uuid4().hex[:8]}.jpg"
    dest_path = os.path.join(settings.PROFILES_DIR, new_name)
    img.save(dest_path, format="JPEG", quality=88)

    current_user.photo = f"/static/uploads/profiles/{new_name}"
    db.commit()
    db.refresh(current_user)
    log_action(db, "UPDATE_PROFILE_PHOTO", "user", current_user.id, current_user.id, "Photo de profil mise à jour")
    return current_user


@router.delete("/photo", response_model=UserOut)
def delete_profile_photo(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.photo:
        old_name = os.path.basename(current_user.photo)
        old_path = os.path.join(settings.PROFILES_DIR, old_name)
        if os.path.exists(old_path):
            try:
                os.remove(old_path)
            except OSError:
                pass
    current_user.photo = None
    db.commit()
    db.refresh(current_user)
    log_action(db, "DELETE_PROFILE_PHOTO", "user", current_user.id, current_user.id, "Suppression de photo de profil")
    return current_user


@router.post("/change-password")
def change_password(
    payload: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(payload.old_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="L'ancien mot de passe est incorrect.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="Le nouveau mot de passe doit contenir au moins 6 caractères.")

    current_user.hashed_password = get_password_hash(payload.new_password)
    current_user.token_version = int(current_user.token_version or 1) + 1
    db.commit()
    log_action(db, "CHANGE_PASSWORD", "user", current_user.id, current_user.id, "Mot de passe modifié depuis le profil")
    return {"message": "Mot de passe modifié avec succès. Veuillez vous reconnecter."}


@router.post("/logout-all")
def logout_all_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Révoque instantanément tous les jetons JWT émis précédemment pour ce compte."""
    current_user.token_version = int(current_user.token_version or 1) + 1
    db.commit()
    log_action(db, "LOGOUT_ALL_SESSIONS", "user", current_user.id, current_user.id, "Déconnexion de toutes les sessions actives")
    return {"message": "Toutes vos sessions actives ont été déconnectées."}
