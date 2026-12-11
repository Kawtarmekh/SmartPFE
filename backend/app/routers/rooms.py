"""
Module Référentiel des Salles (préfixe /api/rooms).
Permet de consulter les amphis/salles actifs et à l'administrateur d'en ajouter avec leurs équipements.
"""
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Room, User, UserRole
from app.schemas import RoomCreate, RoomOut
from app.utils.rbac import get_current_user, require_role

router = APIRouter(prefix="/rooms", tags=["Salles"])

@router.get("", response_model=List[RoomOut])
def list_rooms(db: Session = Depends(get_db)):
    return db.query(Room).filter(Room.is_active == True).all()

@router.post("", response_model=RoomOut)
def create_room(
    payload: RoomCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    existing = db.query(Room).filter(Room.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Une salle avec ce nom existe déjà.")
    
    room = Room(
        name=payload.name,
        capacity=payload.capacity,
        has_projector=payload.has_projector,
        has_videoconf=payload.has_videoconf,
        has_sound_system=payload.has_sound_system,
        created_at=datetime.utcnow()
    )
    db.add(room)
    db.commit()
    db.refresh(room)
    return room

@router.get("/{room_id}", response_model=RoomOut)
def get_room(room_id: int, db: Session = Depends(get_db)):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Salle non trouvée.")
    return room
