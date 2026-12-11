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
    Alert, AlertType, StudentGroup, SubjectInterest
)
from app.schemas import (
    ProposalCreate, ProposalDecision, SubjectProposalOut, ProjectOut,
    SubjectInterestCreate, SubjectInterestOut
)
from app.utils.rbac import get_current_user, require_role, verify_student_group_access
from app.services.similarity_service import check_proposal_similarity, normalize_text
from app.services.audit_service import log_action, create_notification

router = APIRouter(prefix="/groups/{group_id}/proposals", tags=["Propositions de Sujets"])
catalog_router = APIRouter(prefix="/proposals", tags=["Catalogue & Propositions Individuelles"])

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
    group = db.query(StudentGroup).filter(StudentGroup.id == group_id).first()

    proposal = SubjectProposal(
        group_id=group_id,
        proposed_by_id=current_user.id,
        level=(group.level if group else None) or payload.level or "Licence",
        is_catalog=False,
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
            group = proposal.group
            project = Project(
                group_id=group_id,
                level=(group.level if group else proposal.level) or "Licence",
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


# --- CATALOGUE & PROPOSITIONS INDIVIDUELLES (Sans Groupe / Multi-niveaux) ---
@catalog_router.get("/catalog", response_model=List[SubjectProposalOut])
def list_catalog_proposals(
    level: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Catalogue des sujets publiés en lecture seule, filtrable par niveau (Licence/Master/Doctorat)."""
    query = db.query(SubjectProposal).filter(SubjectProposal.is_catalog == True)
    target_level = level
    if not target_level and current_user.role == UserRole.STUDENT:
        target_level = current_user.level or "Licence"
    if target_level and target_level != "Tous":
        query = query.filter(SubjectProposal.level == target_level)
    return query.order_by(SubjectProposal.created_at.desc()).all()


@catalog_router.post("/catalog", response_model=SubjectProposalOut)
def publish_catalog_subject(
    payload: ProposalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.SUPERVISOR, UserRole.ADMIN])),
):
    """Permet à un encadrant (avec ou sans groupe) de publier un sujet dans le catalogue d'un niveau."""
    target_level = payload.level if payload.level in ("Licence", "Master", "Doctorat") else "Licence"
    proposal = SubjectProposal(
        group_id=None,
        proposed_by_id=current_user.id,
        level=target_level,
        is_catalog=True,
        title=payload.title,
        description=payload.description,
        objectives=payload.objectives,
        technologies=payload.technologies,
        company_name=payload.company_name,
        status=ProposalStatus.PROPOSED,
        normalized_title=normalize_text(payload.title),
        created_at=datetime.utcnow(),
    )
    db.add(proposal)
    db.commit()
    db.refresh(proposal)
    log_action(db, "PUBLISH_CATALOG_SUBJECT", "subject_proposal", proposal.id, current_user.id, f"Sujet catalogue ({target_level}) : {proposal.title}")
    return proposal


@catalog_router.post("/solo", response_model=SubjectProposalOut)
def submit_solo_student_proposal(
    payload: ProposalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT])),
):
    """Permet à un étudiant sans groupe de proposer son propre sujet à l'administration / coordinateur."""
    score, similar_prop, severity = check_proposal_similarity(payload.title, payload.description, None, db)
    level = current_user.level if current_user.level in ("Licence", "Master", "Doctorat") else "Licence"
    proposal = SubjectProposal(
        group_id=None,
        proposed_by_id=current_user.id,
        level=level,
        is_catalog=False,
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
        created_at=datetime.utcnow(),
    )
    db.add(proposal)
    db.flush()

    admins_coords = db.query(User).filter(
        (User.role == UserRole.ADMIN) | (User.can_assign_groups == True)
    ).all()
    for ac in admins_coords:
        create_notification(
            db, ac.id, "info",
            f"Proposition étudiant ({level})",
            f"{current_user.full_name} a soumis une proposition de sujet : « {proposal.title} »."
        )
    db.commit()
    db.refresh(proposal)
    log_action(db, "SOLO_PROPOSE_SUBJECT", "subject_proposal", proposal.id, current_user.id, f"Proposition étudiant sans groupe : {proposal.title}")
    return proposal


@catalog_router.get("/solo/mine", response_model=List[SubjectProposalOut])
def get_my_solo_proposals(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT])),
):
    return db.query(SubjectProposal).filter(
        SubjectProposal.proposed_by_id == current_user.id,
        SubjectProposal.group_id.is_(None),
        SubjectProposal.is_catalog == False,
    ).order_by(SubjectProposal.created_at.desc()).all()


@catalog_router.post("/{proposal_id}/interest", response_model=SubjectInterestOut)
def express_interest_in_subject(
    proposal_id: int,
    payload: SubjectInterestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT])),
):
    proposal = db.query(SubjectProposal).filter(
        SubjectProposal.id == proposal_id,
        SubjectProposal.is_catalog == True
    ).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Sujet catalogue introuvable.")

    existing = db.query(SubjectInterest).filter(
        SubjectInterest.student_id == current_user.id,
        SubjectInterest.proposal_id == proposal_id
    ).first()
    if existing:
        existing.message = payload.message or existing.message
        db.commit()
        db.refresh(existing)
        return existing

    interest = SubjectInterest(
        student_id=current_user.id,
        proposal_id=proposal_id,
        message=payload.message,
        created_at=datetime.utcnow()
    )
    db.add(interest)
    create_notification(
        db,
        proposal.proposed_by_id,
        "info",
        "Vœu étudiant sur votre sujet",
        f"{current_user.full_name} ({current_user.level}) est intéressé(e) par « {proposal.title} »."
    )
    db.commit()
    db.refresh(interest)
    return interest


@catalog_router.get("/my-interests", response_model=List[SubjectInterestOut])
def list_my_interests(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.STUDENT])),
):
    return db.query(SubjectInterest).filter(SubjectInterest.student_id == current_user.id).all()
