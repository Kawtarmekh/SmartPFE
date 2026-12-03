from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from app.models import AuditLog, Notification, User

def log_action(
    db: Session,
    action: str,
    target_type: str,
    target_id: Optional[int] = None,
    user_id: Optional[int] = None,
    details: Optional[str] = None
):
    """Record an audit trail event in compliance with R12."""
    entry = AuditLog(
        user_id=user_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=details,
        timestamp=datetime.utcnow()
    )
    db.add(entry)
    db.commit()

def create_notification(
    db: Session,
    user_id: int,
    type_: str,
    title: str,
    message: str
):
    """Send an in-app notification to a user."""
    notif = Notification(
        user_id=user_id,
        type=type_,
        title=title,
        message=message,
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    db.commit()
