"""
Module d'administration générale (préfixe /api/admin).
Regroupe les indicateurs globaux du tableau de bord administrateur,
la consultation/résolution des alertes système (R8, R10) et le journal d'audit (R12).
"""
from typing import List, Dict, Any, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import (
    User, UserRole, AccountStatus, StudentGroup, Project, ProjectStatus,
    DefenseSession, DefenseStatus, Alert, AuditLog, LevelRule, SubjectProposal
)
from app.schemas import AlertOut, AuditLogOut, LevelRuleOut, LevelRuleUpdate, SubjectProposalOut
from app.utils.rbac import get_current_user, require_role
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/admin", tags=["Administration & Métriques"])

@router.get("/metrics")
def get_admin_metrics(
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN]))
):
    """Calcule et retourne les statistiques globales (KPIs, répartition par filière/niveau, mentions et taux de réussite)."""
    st_q = db.query(User).filter(User.role == UserRole.STUDENT)
    grp_q = db.query(StudentGroup)
    proj_q = db.query(Project)
    if level and level != "Tous":
        st_q = st_q.filter(User.level == level)
        grp_q = grp_q.filter(StudentGroup.level == level)
        proj_q = proj_q.filter(Project.level == level)

    total_students = st_q.count()
    total_supervisors = db.query(User).filter(User.role == UserRole.SUPERVISOR).count()
    pending_accounts = db.query(User).filter(User.account_status == AccountStatus.PENDING).count()
    total_groups = grp_q.count()
    total_projects = proj_q.count()
    quitus_count = proj_q.filter(Project.quitus_granted == True).count()
    total_defenses = db.query(DefenseSession).count()
    completed_defenses = db.query(DefenseSession).filter(DefenseSession.status == DefenseStatus.COMPLETED).count()

    # PFE per filiere
    pfe_by_filiere = db.query(
        StudentGroup.filiere, func.count(Project.id)
    ).join(Project, Project.group_id == StudentGroup.id).group_by(StudentGroup.filiere).all()

    filiere_data = [{"name": f or "Autre", "value": count} for f, count in pfe_by_filiere]

    # PFE per level (Licence / Master / Doctorat)
    pfe_by_level = db.query(
        Project.level, func.count(Project.id)
    ).group_by(Project.level).all()
    level_data = [{"name": lv or "Licence", "value": count} for lv, count in pfe_by_level]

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
        "pfe_by_level": level_data,
        "mentions_distribution": mention_data
    }


@router.get("/level-rules", response_model=List[LevelRuleOut])
def get_level_rules(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(LevelRule).order_by(LevelRule.id.asc()).all()


@router.put("/level-rules/{level}", response_model=LevelRuleOut)
def update_level_rule(
    level: str,
    payload: LevelRuleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN])),
):
    rule = db.query(LevelRule).filter(LevelRule.level == level).first()
    if not rule:
        rule = LevelRule(level=level)
        db.add(rule)
    rule.min_group_size = payload.min_group_size
    rule.max_group_size = payload.max_group_size
    rule.allow_solo_derogation = payload.allow_solo_derogation
    rule.deliverables_label = payload.deliverables_label
    rule.jury_size = payload.jury_size
    rule.defense_duration_minutes = payload.defense_duration_minutes
    rule.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(rule)
    log_action(db, "UPDATE_LEVEL_RULE", "level_rule", rule.id, admin.id, f"Règles modifiées pour {level}")
    return rule


@router.get("/solo-proposals", response_model=List[SubjectProposalOut])
def get_solo_student_proposals(
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != UserRole.ADMIN and not current_user.can_assign_groups:
        raise HTTPException(status_code=403, detail="Accès réservé à l'administration ou au coordinateur.")
    q = db.query(SubjectProposal).filter(
        SubjectProposal.group_id.is_(None),
        SubjectProposal.is_catalog == False,
    )
    if level and level != "Tous":
        q = q.filter(SubjectProposal.level == level)
    return q.order_by(SubjectProposal.created_at.desc()).all()


@router.post("/projects/{project_id}/abandon")
def mark_project_abandoned(
    project_id: int,
    reason: str = "Abandon déclaré par l'administration",
    db: Session = Depends(get_db),
    admin: User = Depends(require_role([UserRole.ADMIN])),
):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Projet introuvable.")
    proj.is_abandoned = True
    proj.status = ProjectStatus.ARCHIVED
    db.commit()
    log_action(db, "ABANDON_PROJECT", "project", proj.id, admin.id, reason)
    return {"message": "Projet archivé pour abandon."}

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
