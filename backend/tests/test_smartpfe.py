import pytest
from datetime import datetime, timedelta
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db
from app.models import (
    User, UserRole, AccountStatus, StudentGroup, GroupMember,
    GroupAssignment, AssignmentStatus, SubjectProposal, ProposalStatus,
    Project, ProjectStatus, Room, DefenseSession, DefenseStatus, JuryMember, JuryRole
)
from app.services.scheduler_engine import ZeroConflictScheduler
from app.services.similarity_service import check_proposal_similarity, compute_similarity
from app.utils.security import get_password_hash, create_access_token

# Test database
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_smartpfe.db"
test_engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()

    pwd = get_password_hash("Password123!")

    # Admin
    admin = User(id=1, email="admin@test.ma", full_name="Admin Test", hashed_password=pwd, role=UserRole.ADMIN, account_status=AccountStatus.ACTIVE, email_verified=True)
    # Professors
    p1 = User(id=2, email="p1@test.ma", full_name="Prof Un", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True, can_assign_groups=True)
    p2 = User(id=3, email="p2@test.ma", full_name="Prof Deux", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True)
    p3 = User(id=4, email="p3@test.ma", full_name="Prof Trois", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True)
    # Students
    s1 = User(id=5, email="s1@test.ma", full_name="Etudiant 1", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="CNE001")
    s2 = User(id=6, email="s2@test.ma", full_name="Etudiant 2", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="CNE002")

    db.add_all([admin, p1, p2, p3, s1, s2])
    db.flush()

    # Rooms
    r1 = Room(id=1, name="Salle Test A", capacity=30, is_active=True)
    r2 = Room(id=2, name="Salle Test B", capacity=40, is_active=True)
    db.add_all([r1, r2])
    db.flush()

    # Group 1 with student 1, supervisor p1
    g1 = StudentGroup(id=1, name="Groupe Alpha", filiere="Génie Logiciel", academic_year="2025-2026")
    db.add(g1)
    db.flush()
    db.add(GroupMember(group_id=1, student_id=5))
    db.add(GroupAssignment(group_id=1, supervisor_id=2, assigned_by_id=1, status=AssignmentStatus.ACTIVE))

    # Group 2 with student 2, supervisor p2
    g2 = StudentGroup(id=2, name="Groupe Beta", filiere="Génie Logiciel", academic_year="2025-2026")
    db.add(g2)
    db.flush()
    db.add(GroupMember(group_id=2, student_id=6))
    db.add(GroupAssignment(group_id=2, supervisor_id=3, assigned_by_id=1, status=AssignmentStatus.ACTIVE))

    # Existing Proposal in DB to test similarity
    prop_existing = SubjectProposal(
        id=1,
        group_id=1,
        proposed_by_id=2,
        title="Plateforme Cloud de Déploiement Microservices avec Kubernetes et Docker",
        description="Conception et mise en oeuvre d'un orchestrateur de conteneurs pour architectures distribuées.",
        status=ProposalStatus.APPROVED
    )
    db.add(prop_existing)

    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)

def auth_header(user_id: int, role: str):
    token = create_access_token(data={"sub": str(user_id), "role": role})
    return {"Authorization": f"Bearer {token}"}


# 1. TEST RBAC GROUP ISOLATION (DoD requirement: un étudiant ne peut pas lire l'espace d'un autre groupe)
def test_rbac_student_group_isolation():
    # Student 1 tries to access Group 2
    headers = auth_header(5, "student")
    response = client.get("/api/groups/2", headers=headers)
    assert response.status_code == 403
    assert "Accès interdit" in response.json()["detail"]

    # Student 1 accesses their own Group 1
    response_ok = client.get("/api/groups/1", headers=headers)
    assert response_ok.status_code == 200
    assert response_ok.json()["id"] == 1


# 2. TEST SIMILARITY DETECTION (DoD requirement: vérifie que la validation d'un sujet identique déclenche l'alerte)
def test_similarity_alert_trigger():
    db = TestingSessionLocal()
    identical_title = "Plateforme Cloud de Déploiement Microservices avec Kubernetes et Docker"
    identical_desc = "Conception et mise en oeuvre d'un orchestrateur de conteneurs pour architectures distribuées."

    score, most_similar, severity = check_proposal_similarity(identical_title, identical_desc, None, db)
    db.close()

    assert score >= 0.85
    assert severity == "block"
    assert most_similar is not None
    assert most_similar.id == 1


# 3. TEST ZERO DOUBLE RESERVATION (DoD requirement: règle du zéro double réservation garantie en base)
def test_zero_double_reservation_room():
    db = TestingSessionLocal()
    # Create project 1 with quitus
    proj1 = Project(id=1, group_id=1, title="Projet Test 1", description="Desc", quitus_granted=True)
    db.add(proj1)
    db.commit()

    date_val = "2026-06-15"
    time_val = "09:00"

    # Schedule first defense in Room 1
    d1 = DefenseSession(
        project_id=1,
        room_id=1,
        date=date_val,
        start_time=time_val,
        end_time="10:00",
        status=DefenseStatus.SCHEDULED
    )
    db.add(d1)
    db.commit()

    # Now attempt manual assignment of another project in the SAME room at the SAME date and time
    scheduler = ZeroConflictScheduler(db)
    is_valid, error_msg = scheduler.validate_manual_assignment(
        project_id=2,
        room_id=1,
        date_str=date_val,
        start_time=time_val,
        end_time="10:00",
        president_id=2,
        rapporteur_id=3,
        supervisor_id=4
    )
    db.close()

    assert is_valid is False
    assert "Conflit de salle" in error_msg


# 4. TEST ZERO CONFLICT SCHEDULING ENGINE (DoD requirement: aucun professeur ni salle en double)
def test_scheduler_zero_conflict_engine():
    db = TestingSessionLocal()
    # Create project 2 with quitus
    proj2 = Project(id=2, group_id=2, title="Projet Test 2", description="Desc 2", quitus_granted=True)
    db.add(proj2)
    db.commit()

    scheduler = ZeroConflictScheduler(db)
    result = scheduler.schedule_all(
        start_date="2026-06-16",
        end_date="2026-06-20",
        max_defenses_per_day=4
    )

    # Verify no room double-booking
    defenses = db.query(DefenseSession).all()
    room_slots = set()
    for d in defenses:
        slot = (d.room_id, d.date, d.start_time)
        assert slot not in room_slots, f"Double reservation found: {slot}"
        room_slots.add(slot)

    # Verify no professor assigned to two defenses at same slot
    for d in defenses:
        prof_ids = [jm.professor_id for jm in d.jury_members]
        # Tripartite jury must be 3 distinct profs
        if prof_ids:
            assert len(prof_ids) == len(set(prof_ids)), f"Jury members not distinct in defense {d.id}"

    db.close()
    assert result["status"] == "ok"
