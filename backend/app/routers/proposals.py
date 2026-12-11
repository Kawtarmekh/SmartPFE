"""
Module Propositions de Sujets (préfixe /api/groups/{group_id}/proposals).
Permet aux étudiants et encadrants de proposer un sujet de PFE avec détection automatique
de similarité (R10), discussion privée (R2), refus motivé (R6) et création automatique du Project.
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    User, UserRole, SubjectProposal, ProposalStatus, Project, ProjectStatus,
    Alert, AlertType
)
from app.schemas import ProposalCreate, ProposalDecision, SubjectProposalOut, ProjectOut
from app.utils.rbac import get_current_user, require_role, verify_student_group_access
from app.services.similarity_service import check_proposal_similarity, normalize_text
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/groups/{group_id}/proposals", tags=["Propositions de Sujets"])

@router.get("", response_model=List[SubjectProposalOut])
def get_group_proposals(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_student_group_access(group_id, current_user, db)
    return db.query(SubjectProposal).filter(SubjectProposal.group_id == group_id).all()


@router.post("", response_model=SubjectProposalOut)
def create_proposal(
    group_id: int,
    payload: ProposalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_student_group_access(group_id, current_user, db)

    # Check if a project is already active for this group
    existing_project = db.query(Project).filter(Project.group_id == group_id).first()
    if existing_project:
        raise HTTPException(
            status_code=400,
            detail="Ce groupe a déjà un projet validé et verrouillé."
        )

    # Run preliminary similarity check
    score, similar_prop, severity = check_proposal_similarity(payload.title, payload.description, None, db)

    proposal = SubjectProposal(
        group_id=group_id,
        proposed_by_id=current_user.id,
        title=payload.title,
        description=payload.description,
        objectives=payload.objectives,
        technologies=payload.technologies,
        company_name=payload.company_name,
        status=ProposalStatus.PROPOSED,
        normalized_title=normalize_text(payload.title),
        similarity_flag=(severity != "none"),
        similar_to_id=similar_prop.id if similar_prop else None,
        difference_note=payload.difference_note,
        created_at=datetime.utcnow()
    )
    db.add(proposal)
    db.commit()
    db.refresh(proposal)

    log_action(db, "PROPOSE_SUBJECT", "subject_proposal", proposal.id, current_user.id, f"Proposition: {proposal.title}")
    return proposal


@router.put("/{proposal_id}/status", response_model=SubjectProposalOut)
def update_proposal_status(
    group_id: int,
    proposal_id: int,
    new_status: ProposalStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Move status to in_discussion."""
    verify_student_group_access(group_id, current_user, db)
    proposal = db.query(SubjectProposal).filter(
        SubjectProposal.id == proposal_id,
        SubjectProposal.group_id == group_id
    ).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposition introuvable.")

    proposal.status = new_status
    db.commit()
    db.refresh(proposal)
    return proposal


@router.post("/{proposal_id}/decision", response_model=SubjectProposalOut)
def decide_proposal(
    group_id: int,
    proposal_id: int,
    payload: ProposalDecision,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN]))
):
    """
    R2: Le sujet final est décidé uniquement par l'encadrant.
    R6: Un refus exige un motif obligatoire.
    R10: Vérification de similarité avant validation finale.
    """
    verify_student_group_access(group_id, current_user, db)

    proposal = db.query(SubjectProposal).filter(
        SubjectProposal.id == proposal_id,
        SubjectProposal.group_id == group_id
    ).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposition introuvable.")

    if payload.status == ProposalStatus.REJECTED:
        if not payload.rejection_reason or not payload.rejection_reason.strip():
            raise HTTPException(
                status_code=400,
                detail="R6 : Le refus d'un sujet exige obligatoirement un motif explicite."
            )
        proposal.status = ProposalStatus.REJECTED
        proposal.rejection_reason = payload.rejection_reason
        db.commit()
        db.refresh(proposal)

        log_action(db, "REJECT_PROPOSAL", "subject_proposal", proposal.id, current_user.id, f"Rejet sujet {proposal.title}: {payload.rejection_reason}")
        return proposal

    elif payload.status == ProposalStatus.APPROVED:
        # Check similarity (R10)
        score, similar_prop, severity = check_proposal_similarity(proposal.title, proposal.description, proposal.id, db)

        if severity == "block" and not payload.difference_note:
            # Create alert for admin
            alert = Alert(
                type=AlertType.SAME_SUBJECT,
                details=f"Tentative de validation d'un sujet identique/très similaire ({int(score*100)}%): '{proposal.title}' vs '{similar_prop.title if similar_prop else ''}'",
                status="pending"
            )
            db.add(alert)
            db.commit()
            raise HTTPException(
                status_code=400,
                detail=f"R10 : Sujet très proche d'un sujet existant ({int(score*100)}%). Une justification de la différence (difference_note) est obligatoire."
            )
        
        proposal.status = ProposalStatus.APPROVED
        proposal.difference_note = payload.difference_note or proposal.difference_note
        if severity != "none":
            proposal.similarity_flag = True
            proposal.similar_to_id = similar_prop.id if similar_prop else None

        # Check if project already created
        existing_proj = db.query(Project).filter(Project.group_id == group_id).first()
        if not existing_proj:
            # Create the locked project
            project = Project(
                group_id=group_id,
                title=proposal.title,
                description=proposal.description,
                objectives=proposal.objectives,
                technologies=proposal.technologies,
                start_date=datetime.utcnow(),
                status=ProjectStatus.ACTIVE,
                shared_subject_group=similar_prop.group.name if (similar_prop and similar_prop.group) else None,
                quitus_granted=False,
                created_at=datetime.utcnow()
            )
            db.add(project)

        # Notify group members
        group = proposal.group
        for m in group.members:
            create_notification(db, m.student_id, "success", "Projet validé !", f"Votre sujet de PFE '{proposal.title}' a été validé par votre encadrant.")

        db.commit()
        db.refresh(proposal)

        log_action(db, "APPROVE_PROPOSAL", "subject_proposal", proposal.id, current_user.id, f"Validation sujet {proposal.title} (Score similarité: {score})")
        return proposal

    raise HTTPException(status_code=400, detail="Statut de décision non valide.")
