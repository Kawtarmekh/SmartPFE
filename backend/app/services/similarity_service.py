"""
Moteur d'analyse lexicale et sémantique des sujets (règle anti-doublon R10).
Normalise les textes (accents, casse, mots vides), calcule un score combiné titre (60%) + Jaccard (40%)
et déclenche une alerte (>= 50%) ou un blocage (>= 85%) si le sujet existe déjà.
"""
import re
import unicodedata
from difflib import SequenceMatcher
from typing import Tuple, List, Optional
from sqlalchemy.orm import Session
from app.models import SubjectProposal, ProposalStatus, Project, Alert, AlertType

def normalize_text(text: str) -> str:
    if not text:
        return ""
    # Lowercase and remove accents
    text = unicodedata.normalize('NFKD', text).encode('ASCII', 'ignore').decode('utf-8').lower()
    # Remove non-alphanumeric chars
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    # Collapse multiple whitespaces
    return " ".join(text.split())

def extract_keywords(text: str) -> List[str]:
    # Common French & English stopwords
    stopwords = {
        "le", "la", "les", "un", "une", "des", "du", "de", "d", "l", "et", "ou", "pour", "dans",
        "avec", "sur", "sous", "par", "en", "au", "aux", "ce", "cet", "cette", "ces", "qui",
        "que", "quoi", "dont", "est", "sont", "ete", "avoir", "faire", "projet", "systeme",
        "application", "plateforme", "developpement", "conception", "realisation", "the",
        "and", "for", "with", "using", "pfe"
    }
    words = normalize_text(text).split()
    return [w for w in words if len(w) > 2 and w not in stopwords]

def compute_similarity(title1: str, desc1: str, title2: str, desc2: str) -> float:
    # 1. Title direct sequence similarity (weight: 0.6)
    title_ratio = SequenceMatcher(None, normalize_text(title1), normalize_text(title2)).ratio()
    
    # 2. Keywords Jaccard similarity (weight: 0.4)
    kw1 = set(extract_keywords(f"{title1} {desc1}"))
    kw2 = set(extract_keywords(f"{title2} {desc2}"))
    
    if not kw1 or not kw2:
        jaccard = 0.0
    else:
        intersection = len(kw1.intersection(kw2))
        union = len(kw1.union(kw2))
        jaccard = intersection / union if union > 0 else 0.0
        
    combined_score = (title_ratio * 0.65) + (jaccard * 0.35)
    return round(combined_score, 3)

def check_proposal_similarity(
    title: str, 
    description: str, 
    current_proposal_id: Optional[int], 
    db: Session
) -> Tuple[float, Optional[SubjectProposal], str]:
    """
    Checks proposal against all other approved or existing proposals.
    Returns: (score, most_similar_proposal, severity_level: 'none' | 'warning' | 'block')
    """
    proposals = db.query(SubjectProposal).filter(
        SubjectProposal.status.in_([ProposalStatus.APPROVED, ProposalStatus.IN_DISCUSSION, ProposalStatus.PROPOSED])
    )
    if current_proposal_id:
        proposals = proposals.filter(SubjectProposal.id != current_proposal_id)
        
    max_score = 0.0
    most_similar: Optional[SubjectProposal] = None
    
    for p in proposals.all():
        score = compute_similarity(title, description, p.title, p.description)
        if score > max_score:
            max_score = score
            most_similar = p
            
    if max_score >= 0.85:
        severity = "block"
    elif max_score >= 0.50:
        severity = "warning"
    else:
        severity = "none"
        
    return max_score, most_similar, severity
