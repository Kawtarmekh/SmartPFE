from datetime import datetime, timedelta
import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models import (
    User, UserRole, AccountStatus, StudentGroup, GroupMember,
    GroupAssignment, AssignmentStatus, Project, Room,
    DefenseSession, DefenseStatus, JuryMember, JuryRole,
    LevelRule, PasswordResetToken, Attendance, AttendanceStatus,
    StudentModuleRecord,
)
from app.schemas import (
    DefenseSessionOut, ForgotPasswordRequest, ResetPasswordRequest,
    GroupCreate, DefenseGrading, RoomRequestCreate,
)
from app.services.scheduler_engine import ZeroConflictScheduler
from app.utils.security import get_password_hash, create_access_token
from app.utils.rbac import get_current_user, verify_dossier_access
from app.routers.auth import forgot_password, reset_password, GENERIC_RESET_MESSAGE
from app.routers.groups import create_group
from app.routers.defenses import (
    list_defenses, get_my_defense, submit_grades, publish_defense_grades, request_room
)


SQLALCHEMY_DATABASE_URL = "sqlite:///./test_features_v2.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
HASHED_TEST_PWD = get_password_hash("Test@2026")


@pytest.fixture(scope="function")
def db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()

    pwd = HASHED_TEST_PWD
    admin = User(id=1, email="admin@v2.ma", full_name="Admin V2", hashed_password=pwd, role=UserRole.ADMIN, account_status=AccountStatus.ACTIVE, email_verified=True)
    prof1 = User(id=2, email="prof1@v2.ma", full_name="Prof Un", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True, max_groups=5)
    prof2 = User(id=3, email="prof2@v2.ma", full_name="Prof Deux", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True, max_groups=5)
    prof3 = User(id=4, email="prof3@v2.ma", full_name="Prof Trois", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True, max_groups=5)
    prof_unassigned = User(id=5, email="prof4@v2.ma", full_name="Prof Externe", hashed_password=pwd, role=UserRole.SUPERVISOR, account_status=AccountStatus.ACTIVE, email_verified=True, max_groups=5)

    st_lic1 = User(id=10, email="lic1@v2.ma", full_name="Etudiant L1", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="L001", level="Licence")
    st_lic2 = User(id=11, email="lic2@v2.ma", full_name="Etudiant L2", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="L002", level="Licence")
    st_master = User(id=12, email="mas1@v2.ma", full_name="Etudiant M1", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="M001", level="Master")
    st_doc = User(id=13, email="doc1@v2.ma", full_name="Doctorant D1", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="D001", level="Doctorat", laboratory="LaRI", thesis_director="Pr. Un")
    st_other = User(id=14, email="other@v2.ma", full_name="Autre Etudiant", hashed_password=pwd, role=UserRole.STUDENT, account_status=AccountStatus.ACTIVE, email_verified=True, cne="L099", level="Licence")

    session.add_all([admin, prof1, prof2, prof3, prof_unassigned, st_lic1, st_lic2, st_master, st_doc, st_other])

    session.add_all([
        LevelRule(level="Licence", min_group_size=2, max_group_size=3, allow_solo_derogation=True, deliverables_label="CDCF, Intermédiaire, Mémoire Licence", jury_size=3, defense_duration_minutes=60),
        LevelRule(level="Master", min_group_size=1, max_group_size=1, allow_solo_derogation=True, deliverables_label="Proposition, Mémoire Master", jury_size=3, defense_duration_minutes=90),
        LevelRule(level="Doctorat", min_group_size=1, max_group_size=1, allow_solo_derogation=True, deliverables_label="État de l'art, Publications, Thèse", jury_size=4, defense_duration_minutes=120),
    ])

    r1 = Room(id=1, name="Salle A", capacity=30, is_active=True)
    r2 = Room(id=2, name="Salle B", capacity=40, is_active=True)
    session.add_all([r1, r2])
    session.flush()

    g1 = StudentGroup(id=1, name="Groupe Licence 1", filiere="Génie Informatique", level="Licence", academic_year="2025-2026")
    session.add(g1)
    session.flush()
    session.add(GroupMember(group_id=1, student_id=10))
    session.add(GroupAssignment(group_id=1, supervisor_id=2, assigned_by_id=1, status=AssignmentStatus.ACTIVE))

    proj1 = Project(id=1, group_id=1, level="Licence", title="SmartPFE Test", description="Desc", quitus_granted=True)
    session.add(proj1)
    session.flush()

    session.add(StudentModuleRecord(student_id=10, module_code="INF401", module_name="Architecture Logicielle", semester="S5", grade=16.0, total_sessions=20, present_count=19, absent_count=1))
    session.add(Attendance(student_id=10, course_name="Réunion S1", session_date=datetime.utcnow(), status=AttendanceStatus.PRESENT, week_number=1))

    session.commit()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


def test_defense_session_out_serialization_regression(db):
    """Régression critique : GET /api/defenses ne doit pas lever PydanticSerializationError quand DefenseSession.project est chargé."""
    d = DefenseSession(
        project_id=1,
        room_id=2,
        date="2026-06-25",
        start_time="09:00",
        end_time="11:00",
        duration_minutes=120,
        status=DefenseStatus.SCHEDULED,
    )
    db.add(d)
    db.commit()

    admin = db.query(User).filter(User.id == 1).first()
    results = list_defenses(db=db, current_user=admin)
    assert len(results) == 1
    serialized = [DefenseSessionOut.model_validate(item) for item in results]
    assert serialized[0].project is not None
    assert serialized[0].project.title == "SmartPFE Test"
    assert serialized[0].project.group is not None
    assert len(serialized[0].project.group.members) == 1


def test_room_overlap_rules_and_consecutive_slot(db):
    """Vérifie qu'un chevauchement même salle/date/heure bloque mais qu'un créneau consécutif (11h-13h après 9h-11h) est autorisé."""
    d = DefenseSession(
        project_id=1,
        room_id=2,
        date="2026-06-25",
        start_time="09:00",
        end_time="11:00",
        duration_minutes=120,
        status=DefenseStatus.SCHEDULED,
    )
    db.add(d)
    db.commit()

    scheduler = ZeroConflictScheduler(db)

    # Overlap inside 09:00-11:00 -> blocked
    conflict = scheduler.check_room_overlap(room_id=2, date_str="2026-06-25", start_time="10:00", end_time="11:00")
    assert conflict is not None

    # Consecutive 11:00-13:00 -> allowed
    consecutive = scheduler.check_room_overlap(room_id=2, date_str="2026-06-25", start_time="11:00", end_time="13:00")
    assert consecutive is None

    # Same slot on different day -> allowed
    diff_day = scheduler.check_room_overlap(room_id=2, date_str="2026-06-26", start_time="09:00", end_time="11:00")
    assert diff_day is None

    # Room request API rejects overlap with 409
    prof = db.query(User).filter(User.id == 2).first()
    with pytest.raises(HTTPException) as exc:
        request_room(
            project_id=1,
            payload=RoomRequestCreate(preferred_room_id=2, date="2026-06-25", start_time="09:30", duration_minutes=60),
            db=db,
            current_user=prof,
        )
    assert exc.value.status_code == 409


def test_forgot_and_reset_password_security_flow(db):
    """Vérifie : anti-énumération, hachage SHA-256, limite 3/h, usage unique et révocation de session via token_version."""
    # 1. Unknown email gets exact same message as known email
    res_unknown = forgot_password(ForgotPasswordRequest(email="inexistant@v2.ma"), db=db)
    assert res_unknown["message"] == GENERIC_RESET_MESSAGE
    assert "dev_reset_link" not in res_unknown

    # 2. Known email generates token + dev_reset_link
    res1 = forgot_password(ForgotPasswordRequest(email="lic1@v2.ma"), db=db)
    assert res1["message"] == GENERIC_RESET_MESSAGE
    raw_token = res1["dev_reset_link"].split("token=")[-1]

    # Issue a pre-reset JWT (tv=1)
    old_token = create_access_token({"sub": "10", "role": "student", "tv": 1})
    assert get_current_user(token=old_token, db=db).id == 10

    # 3. Rate limit check (2nd and 3rd succeed, 4th does NOT create another row)
    forgot_password(ForgotPasswordRequest(email="lic1@v2.ma"), db=db)
    forgot_password(ForgotPasswordRequest(email="lic1@v2.ma"), db=db)
    res4 = forgot_password(ForgotPasswordRequest(email="lic1@v2.ma"), db=db)
    assert res4["message"] == GENERIC_RESET_MESSAGE
    assert db.query(PasswordResetToken).filter(PasswordResetToken.user_id == 10).count() == 3

    # 4. Reset password with first raw token
    reset_res = reset_password(ResetPasswordRequest(token=raw_token, new_password="NewStrong@2026"), db=db)
    assert "succès" in reset_res["message"]

    # Token is single-use: second attempt fails with 400
    with pytest.raises(HTTPException) as exc:
        reset_password(ResetPasswordRequest(token=raw_token, new_password="Another@2026"), db=db)
    assert exc.value.status_code == 400

    # Old JWT is invalidated because token_version incremented (1 -> 2)
    with pytest.raises(HTTPException) as auth_exc:
        get_current_user(token=old_token, db=db)
    assert auth_exc.value.status_code == 401


def test_level_rules_and_solo_derogation(db):
    """Vérifie les tailles de groupe Licence (2-3 ou dérogation solo) vs Master/Doctorat (1 étudiant solo)."""
    admin = db.query(User).filter(User.id == 1).first()

    # Licence with 1 student and no derogation -> 400
    with pytest.raises(HTTPException) as exc:
        create_group(
            GroupCreate(name="Lic Solo Refusé", filiere="Info", level="Licence", solo_derogation=False, student_ids=[11]),
            db=db,
            current_user=admin,
        )
    assert exc.value.status_code == 400

    # Licence with 1 student + solo_derogation=True -> OK
    g_lic = create_group(
        GroupCreate(name="Lic Solo Derogation", filiere="Info", level="Licence", solo_derogation=True, student_ids=[11]),
        db=db,
        current_user=admin,
    )
    assert g_lic.solo_derogation is True

    # Master with 2 students -> 400
    with pytest.raises(HTTPException) as exc_m:
        create_group(
            GroupCreate(name="Master Binome", filiere="IA", level="Master", student_ids=[12, 14]),
            db=db,
            current_user=admin,
        )
    assert exc_m.value.status_code == 400

    # Master with 1 student -> OK
    g_mas = create_group(
        GroupCreate(name="Master Recherche Solo", filiere="IA", level="Master", student_ids=[12]),
        db=db,
        current_user=admin,
    )
    assert g_mas.level == "Master"

    # Doctorat with 1 student -> OK
    g_doc = create_group(
        GroupCreate(name="Thèse Doctorat IA", filiere="IA", level="Doctorat", student_ids=[13]),
        db=db,
        current_user=admin,
    )
    assert g_doc.level == "Doctorat"


def test_controlled_grade_publication_visibility(db):
    """La note et les commentaires restent masqués pour l'étudiant jusqu'à publication officielle."""
    d = DefenseSession(
        id=99,
        project_id=1,
        room_id=1,
        date="2026-06-28",
        start_time="14:00",
        end_time="15:00",
        duration_minutes=60,
        status=DefenseStatus.SCHEDULED,
    )
    db.add(d)
    db.commit()

    prof = db.query(User).filter(User.id == 2).first()
    student = db.query(User).filter(User.id == 10).first()

    # Submit grades WITHOUT immediate publication
    submit_grades(
        defense_id=99,
        payload=DefenseGrading(
            notes_presentation=16.0,
            notes_work=18.0,
            notes_report=16.0,
            supervisor_comments="Excellent travail d'ingénierie",
            jury_comments="Félicitations",
            publish_immediately=False,
        ),
        db=db,
        current_user=prof,
    )

    hidden = get_my_defense(db=db, current_user=student)
    assert hidden.grades_published is False
    assert hidden.final_grade is None
    assert hidden.mention is None
    assert hidden.supervisor_comments is None

    # Publish officially
    publish_defense_grades(defense_id=99, db=db, current_user=prof)
    visible = get_my_defense(db=db, current_user=student)
    assert visible.grades_published is True
    assert visible.final_grade == 16.9
    assert visible.mention == "Très Bien"
    assert visible.supervisor_comments == "Excellent travail d'ingénierie"


def test_dossier_rbac_isolation(db):
    """Seuls l'étudiant concerné, son encadrant, son jury et l'admin peuvent lire le dossier académique."""
    student_owner = db.query(User).filter(User.id == 10).first()
    student_other = db.query(User).filter(User.id == 14).first()
    supervisor = db.query(User).filter(User.id == 2).first()
    prof_external = db.query(User).filter(User.id == 5).first()
    admin = db.query(User).filter(User.id == 1).first()

    # Owner, assigned supervisor, admin -> allowed
    verify_dossier_access(10, student_owner, db)
    verify_dossier_access(10, supervisor, db)
    verify_dossier_access(10, admin, db)

    # Other student -> 403
    with pytest.raises(HTTPException) as e1:
        verify_dossier_access(10, student_other, db)
    assert e1.value.status_code == 403

    # External unassigned professor -> 403
    with pytest.raises(HTTPException) as e2:
        verify_dossier_access(10, prof_external, db)
    assert e2.value.status_code == 403
