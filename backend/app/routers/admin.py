"""
Module d'administration générale (préfixe /api/admin).
Regroupe les indicateurs globaux du tableau de bord administrateur,
la consultation/résolution des alertes système (R8, R10) et le journal d'audit (R12).
"""
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import (
    User, UserRole, AccountStatus, StudentGroup, Project, ProjectStatus,
    DefenseSession, DefenseStatus, Alert, AuditLog
)
from app.schemas import AlertOut, AuditLogOut
from app.utils.rbac import require_role

router = APIRouter(prefix="/admin", tags=["Administration & Métriques"])

@router.get("/metrics")
def get_admin_metrics(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Calcule et retourne les statistiques globales (KPIs, répartition par filière, mentions et taux de réussite) pour le tableau de bord administrateur."""
    total_students = db.query(User).filter(User.role == UserRole.STUDENT).count()
    total_supervisors = db.query(User).filter(User.role == UserRole.SUPERVISOR).count()
    pending_accounts = db.query(User).filter(User.account_status == AccountStatus.PENDING).count()
    total_groups = db.query(StudentGroup).count()
    total_projects = db.query(Project).count()
    quitus_count = db.query(Project).filter(Project.quitus_granted == True).count()
    total_defenses = db.query(DefenseSession).count()
    completed_defenses = db.query(DefenseSession).filter(DefenseSession.status == DefenseStatus.COMPLETED).count()

    # PFE per filiere
    pfe_by_filiere = db.query(
        StudentGroup.filiere, func.count(Project.id)
    ).join(Project, Project.group_id == StudentGroup.id).group_by(StudentGroup.filiere).all()

    filiere_data = [{"name": f or "Autre", "value": count} for f, count in pfe_by_filiere]

    # Mention distribution
    mentions = db.query(
        DefenseSession.mention, func.count(DefenseSession.id)
    ).filter(DefenseSession.mention.isnot(None)).group_by(DefenseSession.mention).all()

    mention_data = [{"name": m, "count": count} for m, count in mentions]

    # Success rate
    passed_count = db.query(DefenseSession).filter(
        DefenseSession.status == DefenseStatus.COMPLETED,
        DefenseSession.final_grade >= 10.0
    ).count()
    success_rate = round((passed_count / completed_defenses * 100), 1) if completed_defenses > 0 else 100.0

    return {
        "kpis": {
            "total_students": total_students,
            "total_supervisors": total_supervisors,
            "pending_accounts": pending_accounts,
            "total_groups": total_groups,
            "total_projects": total_projects,
            "quitus_count": quitus_count,
            "total_defenses": total_defenses,
            "completed_defenses": completed_defenses,
            "success_rate": success_rate
        },
        "pfe_by_filiere": filiere_data,
        "mentions_distribution": mention_data
    }

@router.get("/alerts", response_model=List[AlertOut])
def list_alerts(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Liste toutes les alertes générées par la plateforme (similarité R10, surcharge jury R9, conflits)."""
    return db.query(Alert).order_by(Alert.created_at.desc()).all()

@router.put("/alerts/{alert_id}/resolve")
def resolve_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Permet à l'administrateur d'arbitrer et de clôturer une alerte système en enregistrant sa décision."""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alerte non trouvée.")
    alert.status = "resolved"
    alert.decided_by_id = admin.id
    db.commit()
    return {"message": "Alerte traitée avec succès."}

@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    limit: int = 100,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Retourne les dernières entrées du registre immuable d'audit (R12) pour la traçabilité des actions critiques."""
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(limit).all()
