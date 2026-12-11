import sys
import os
from datetime import datetime, timedelta

# Ensure backend root is on sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine, Base, ensure_sqlite_columns
from app.models import (
    User, UserRole, AccountStatus, StudentGroup, GroupMember,
    GroupAssignment, AssignmentStatus, SubjectProposal, ProposalStatus,
    Project, ProjectStatus, Task, TaskStatus, Deliverable, MilestoneType,
    ReviewStatus, CodeVersion, DefenseSession, DefenseStatus, Room,
    RoomRequest, RequestStatus, JuryMember, JuryRole, Attendance, AttendanceStatus,
    Message, JournalEntry, WeeklyLog, StudentModuleRecord, LevelRule,
    Alert, AlertType, Notification
)
from app.utils.security import get_password_hash
from app.services.pdf_service import generate_pv_pdf, generate_convocation_pdf
from app.config import settings


def _create_dummy_file(folder: str, filename: str, content: bytes):
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, filename)
    with open(path, "wb") as f:
        f.write(content)
    return path


def _seed_academic_modules(db, student: User, level: str):
    if level == "Licence":
        modules = [
            ("INF301", "Algorithmique & Structures de Données", "S5", 15.5, 24, 23, 1),
            ("INF302", "Bases de Données Relationnelles & SQL", "S5", 16.0, 20, 19, 1),
            ("INF303", "Programmation Orientée Objet (Java)", "S5", 14.5, 22, 20, 2),
            ("INF304", "Génie Logiciel & Modélisation UML", "S6", 16.5, 20, 20, 0),
            ("INF305", "Développement Web Full-Stack", "S6", 17.0, 24, 22, 2),
        ]
    elif level == "Master":
        modules = [
            ("MST401", "Architecture Microservices & Cloud", "M1", 16.25, 20, 19, 1),
            ("MST402", "Intelligence Artificielle & Machine Learning", "M1", 15.75, 22, 21, 1),
            ("MST403", "Sécurité Applicative & DevSecOps", "M2", 16.8, 18, 18, 0),
            ("MST404", "Méthodologie de Recherche Scientifique", "M2", 17.2, 14, 14, 0),
        ]
    else:
        modules = [
            ("DOC501", "Séminaire Doctoral IA & Systèmes Complexes", "D1", 17.5, 12, 12, 0),
            ("DOC502", "Rédaction d'Articles Scientifiques IEEE/ACM", "D1", 18.0, 10, 10, 0),
            ("DOC503", "Méthodes Formelles & Vérification Avancée", "D2", 16.9, 10, 9, 1),
        ]

    for code, name, sem, grade, tot, pres, abs_c in modules:
        db.add(StudentModuleRecord(
            student_id=student.id,
            module_code=code,
            module_name=name,
            semester=sem,
            grade=grade,
            total_sessions=tot,
            present_count=pres,
            absent_count=abs_c,
        ))


def seed(force_reseed: bool = False):
    if force_reseed:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_columns()

    db = SessionLocal()
    if not force_reseed and db.query(User).filter(User.email == "admin@smartpfe.ma").first():
        print("Database already seeded. Run with --reseed to refresh.")
        db.close()
        return

    print("Seeding SmartPFE multi-niveaux (Licence / Master / Doctorat)...")

    demo_hash = get_password_hash("Test@2026")
    justif_pdf = _create_dummy_file(
        settings.JUSTIFICATIONS_DIR,
        "certificat_medical_demo.pdf",
        b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
    )
    deliverable_pdf = _create_dummy_file(
        settings.DELIVERABLES_DIR,
        "rapport_pfe_demo.pdf",
        b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
    )

    # 1. Règles paramétrables par niveau
    db.add_all([
        LevelRule(
            level="Licence", min_group_size=2, max_group_size=3, allow_solo_derogation=True,
            deliverables_label="Fiche de cadrage, Rapport intermédiaire, Mémoire final",
            jury_size=3, defense_duration_minutes=45
        ),
        LevelRule(
            level="Master", min_group_size=1, max_group_size=1, allow_solo_derogation=True,
            deliverables_label="Fiche de cadrage, Rapport intermédiaire, Mémoire final",
            jury_size=3, defense_duration_minutes=60
        ),
        LevelRule(
            level="Doctorat", min_group_size=1, max_group_size=1, allow_solo_derogation=True,
            deliverables_label="Rapport d'avancement annuel, Articles, Manuscrit de thèse",
            jury_size=5, defense_duration_minutes=90
        ),
    ])
    db.flush()

    # 2. Administration & Coordination (mot de passe Test@2026 pour tous)
    admin = User(
        email="admin@smartpfe.ma", hashed_password=demo_hash,
        full_name="Dr. Admin SmartPFE", role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Direction des Études", can_assign_groups=True,
        supervised_levels="Licence,Master,Doctorat"
    )
    coordinateur = User(
        email="coordinateur@smartpfe.ma", hashed_password=demo_hash,
        full_name="Karim Coordinateur", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Génie Informatique", grade="Coordinateur Pédagogique",
        specialties="Affectation Groupes, Pilotage PFE",
        supervised_levels="Licence,Master,Doctorat", can_assign_groups=True, max_groups=6
    )

    # 3. Encadrants (6 cas demandés)
    prof_sansgroupe = User(
        email="prof.sansgroupe@smartpfe.ma", hashed_password=demo_hash,
        full_name="Omar El Ouafi", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Génie Logiciel", grade="Professeur Assistant (PA)",
        specialties="Cloud, DevOps, Microservices", supervised_levels="Licence,Master,Doctorat"
    )
    prof_licence = User(
        email="prof.licence@smartpfe.ma", hashed_password=demo_hash,
        full_name="Mohamed Alami", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Génie Informatique", grade="Professeur Habilité (PH)",
        specialties="Développement Web, Architectures Distribuées", supervised_levels="Licence"
    )
    prof_master = User(
        email="prof.master@smartpfe.ma", hashed_password=demo_hash,
        full_name="Fatima Bennani", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Intelligence Artificielle", grade="PES",
        specialties="Deep Learning, NLP, Vision par Ordinateur", supervised_levels="Master"
    )
    prof_doctorat = User(
        email="prof.doctorat@smartpfe.ma", hashed_password=demo_hash,
        full_name="Nadia El Fassi", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Laboratoire LRIT", grade="Directrice de Thèse (PES)",
        specialties="Systèmes Multi-Agents, Calcul Quantique", supervised_levels="Doctorat"
    )
    prof_multi = User(
        email="prof.multi@smartpfe.ma", hashed_password=demo_hash,
        full_name="Youssef Mansouri", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Génie Informatique & Data", grade="Professeur Habilité (PH)",
        specialties="Big Data, IoT, Cybersécurité",
        supervised_levels="Licence,Master,Doctorat", max_groups=6
    )
    prof_jury = User(
        email="prof.jury@smartpfe.ma", hashed_password=demo_hash,
        full_name="Sanae Chraibi", role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        department="Systèmes d'Information", grade="Professeur Habilité (PH)",
        specialties="Audit SI, Qualité Logicielle", supervised_levels=""  # Jury uniquement
    )

    db.add_all([admin, coordinateur, prof_sansgroupe, prof_licence, prof_master, prof_doctorat, prof_multi, prof_jury])
    db.flush()

    # 4. Étudiants (3 Licence + coéquipiers trinôme + 3 Master + 3 Doctorat)
    etu_l1 = User(
        email="etu.licence1@smartpfe.ma", hashed_password=demo_hash,
        full_name="Salma Idrissi (L1)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="L2026001", filiere="Génie Logiciel", level="Licence"
    )
    etu_l2 = User(
        email="etu.licence2@smartpfe.ma", hashed_password=demo_hash,
        full_name="Hamza Berrada (L2)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="L2026002", filiere="Génie Informatique", level="Licence"
    )
    etu_l2b = User(
        email="etu.licence2b@smartpfe.ma", hashed_password=demo_hash,
        full_name="Zineb Alaoui (Coéquipière L2)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="L2026002B", filiere="Génie Informatique", level="Licence"
    )
    etu_l2c = User(
        email="etu.licence2c@smartpfe.ma", hashed_password=demo_hash,
        full_name="Amine Tazi (Coéquipier L2)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="L2026002C", filiere="Génie Informatique", level="Licence"
    )
    etu_l3 = User(
        email="etu.licence3@smartpfe.ma", hashed_password=demo_hash,
        full_name="Kenza Benali (L3)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="L2026003", filiere="Génie Informatique", level="Licence"
    )
    etu_l3b = User(
        email="etu.licence3b@smartpfe.ma", hashed_password=demo_hash,
        full_name="Mehdi Lahlou (Binôme L3)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="L2026003B", filiere="Génie Informatique", level="Licence"
    )

    etu_m1 = User(
        email="etu.master1@smartpfe.ma", hashed_password=demo_hash,
        full_name="Aya Rahmani (M1)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="M2026001", filiere="Data Science & IA", level="Master"
    )
    etu_m2 = User(
        email="etu.master2@smartpfe.ma", hashed_password=demo_hash,
        full_name="Othmane Ziani (M2)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="M2026002", filiere="Data Science & IA", level="Master"
    )
    etu_m3 = User(
        email="etu.master3@smartpfe.ma", hashed_password=demo_hash,
        full_name="Ines Fassi (M3)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="M2026003", filiere="Cybersécurité & Cloud", level="Master"
    )

    etu_d1 = User(
        email="etu.doctorat1@smartpfe.ma", hashed_password=demo_hash,
        full_name="Yassine Kadiri (D1)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="D2026001", filiere="Informatique & Systèmes", level="Doctorat",
        laboratory="Laboratoire LRIT", thesis_director="Pr. Nadia El Fassi"
    )
    etu_d2 = User(
        email="etu.doctorat2@smartpfe.ma", hashed_password=demo_hash,
        full_name="Meriem Sabri (D2)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="D2026002", filiere="Informatique & Systèmes", level="Doctorat",
        laboratory="Laboratoire LRIT", thesis_director="Pr. Nadia El Fassi"
    )
    etu_d3 = User(
        email="etu.doctorat3@smartpfe.ma", hashed_password=demo_hash,
        full_name="Tariq Benjelloun (D3)", role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE, email_verified=True,
        cne="D2026003", filiere="Réseaux & Quantique", level="Doctorat",
        laboratory="Laboratoire LaRIT", thesis_director="Pr. Youssef Mansouri"
    )

    # 1 Pending account for Admin validation demo
    pending_etu = User(
        email="nouveau.etudiant@smartpfe.ma", hashed_password=demo_hash,
        full_name="Rania Mouline (En attente)", role=UserRole.STUDENT,
        account_status=AccountStatus.PENDING, email_verified=True,
        cne="L2026099", filiere="Génie Logiciel", level="Licence"
    )

    all_students = [etu_l1, etu_l2, etu_l2b, etu_l2c, etu_l3, etu_l3b, etu_m1, etu_m2, etu_m3, etu_d1, etu_d2, etu_d3]
    db.add_all(all_students + [pending_etu])
    db.flush()

    for st in all_students:
        _seed_academic_modules(db, st, st.level or "Licence")
    db.flush()

    # 5. Salles (incluant Salle B pour tester le conflit horaire grisé)
    salle_a = Room(name="Amphi A (Principal)", capacity=120, has_projector=True, has_videoconf=True, has_sound_system=True)
    salle_b = Room(name="Salle B (Conférences)", capacity=45, has_projector=True, has_videoconf=True, has_sound_system=False)
    salle_c = Room(name="Salle C102 (Séminaire)", capacity=30, has_projector=True, has_videoconf=False, has_sound_system=False)
    db.add_all([salle_a, salle_b, salle_c])
    db.flush()

    # 6. Groupes multi-niveaux (Licence trinôme/binôme, Master solo, Doctorat solo)
    grp_l2 = StudentGroup(name="G-LIC-01 (Trinôme)", filiere="Génie Informatique", level="Licence", created_by_id=coordinateur.id)
    grp_l3 = StudentGroup(name="G-LIC-02 (Binôme)", filiere="Génie Informatique", level="Licence", created_by_id=coordinateur.id)
    grp_m2 = StudentGroup(name="G-MST-01 (Solo)", filiere="Data Science & IA", level="Master", created_by_id=coordinateur.id)
    grp_m3 = StudentGroup(name="G-MST-02 (Solo Soutenu)", filiere="Cybersécurité & Cloud", level="Master", created_by_id=coordinateur.id)
    grp_d2 = StudentGroup(name="G-DOC-01 (Thèse En Cours)", filiere="Informatique & Systèmes", level="Doctorat", created_by_id=coordinateur.id)
    grp_d3 = StudentGroup(name="G-DOC-02 (Thèse Soutenue)", filiere="Réseaux & Quantique", level="Doctorat", created_by_id=coordinateur.id)
    db.add_all([grp_l2, grp_l3, grp_m2, grp_m3, grp_d2, grp_d3])
    db.flush()

    db.add_all([
        GroupMember(group_id=grp_l2.id, student_id=etu_l2.id),
        GroupMember(group_id=grp_l2.id, student_id=etu_l2b.id),
        GroupMember(group_id=grp_l2.id, student_id=etu_l2c.id),
        GroupMember(group_id=grp_l3.id, student_id=etu_l3.id),
        GroupMember(group_id=grp_l3.id, student_id=etu_l3b.id),
        GroupMember(group_id=grp_m2.id, student_id=etu_m2.id),
        GroupMember(group_id=grp_m3.id, student_id=etu_m3.id, supervisor_grade=17.5, supervisor_feedback="Excellent travail d'architecture Zero-Trust."),
        GroupMember(group_id=grp_d2.id, student_id=etu_d2.id),
        GroupMember(group_id=grp_d3.id, student_id=etu_d3.id, supervisor_grade=18.5, supervisor_feedback="Publications Q1 acceptées, soutenance remarquable."),
    ])

    db.add_all([
        GroupAssignment(group_id=grp_l2.id, supervisor_id=prof_licence.id, assigned_by_id=coordinateur.id, status=AssignmentStatus.ACTIVE),
        GroupAssignment(group_id=grp_l3.id, supervisor_id=prof_multi.id, assigned_by_id=coordinateur.id, status=AssignmentStatus.ACTIVE),
        GroupAssignment(group_id=grp_m2.id, supervisor_id=prof_master.id, assigned_by_id=coordinateur.id, status=AssignmentStatus.ACTIVE),
        GroupAssignment(group_id=grp_m3.id, supervisor_id=prof_multi.id, assigned_by_id=coordinateur.id, status=AssignmentStatus.ACTIVE),
        GroupAssignment(group_id=grp_d2.id, supervisor_id=prof_doctorat.id, assigned_by_id=coordinateur.id, status=AssignmentStatus.ACTIVE),
        GroupAssignment(group_id=grp_d3.id, supervisor_id=prof_multi.id, assigned_by_id=coordinateur.id, status=AssignmentStatus.ACTIVE),
    ])
    db.flush()

    # 7. Catalogue de sujets par niveau + Proposition en discussion pour G-LIC-01 + Propositions solo
    db.add_all([
        SubjectProposal(
            group_id=None, proposed_by_id=prof_sansgroupe.id, level="Licence", is_catalog=True,
            title="Plateforme E-Santé de suivi post-opératoire",
            description="Application web et mobile permettant aux patients de renseigner leurs constantes quotidiennes avec alertes médecins.",
            technologies="React, FastAPI, PostgreSQL", status=ProposalStatus.PROPOSED
        ),
        SubjectProposal(
            group_id=None, proposed_by_id=prof_licence.id, level="Licence", is_catalog=True,
            title="Gestion intelligente des stages en entreprise",
            description="Portail de mise en relation étudiants-entreprises avec suivi des conventions et attestations PDF.",
            technologies="TypeScript, Python, Docker", status=ProposalStatus.PROPOSED
        ),
        SubjectProposal(
            group_id=None, proposed_by_id=prof_master.id, level="Master", is_catalog=True,
            title="Détection de fraude financière par Graph Neural Networks",
            description="Modèle GNN explicable sur transactions bancaires temps réel pour réduire les faux positifs.",
            technologies="PyTorch Geometric, Kafka, FastAPI", status=ProposalStatus.PROPOSED
        ),
        SubjectProposal(
            group_id=None, proposed_by_id=prof_doctorat.id, level="Doctorat", is_catalog=True,
            title="Optimisation multi-agents de réseaux énergétiques intelligents",
            description="Recherche sur l'apprentissage par renforcement décentralisé appliqué aux micro-réseaux urbains.",
            technologies="Multi-Agent RL, Python, Simulation", status=ProposalStatus.PROPOSED
        ),
        # Sujet en discussion pour etu.licence2 (Trinôme)
        SubjectProposal(
            group_id=grp_l2.id, proposed_by_id=etu_l2.id, level="Licence", is_catalog=False,
            title="Assistant intelligent d'orientation universitaire",
            description="Application web de recommandation de parcours et gestion des vœux étudiants.",
            objectives="Automatiser l'aide au choix des filières et réduire les erreurs d'inscription.",
            technologies="React, FastAPI, Scikit-Learn", status=ProposalStatus.IN_DISCUSSION
        ),
    ])

    # 8. Projets actifs / soutenus
    proj_l3 = Project(
        group_id=grp_l3.id, level="Licence",
        title="Jumeau numérique 3D pour la maintenance prédictive",
        description="Modélisation 3D temps réel des capteurs industriels et détection d'anomalies.",
        objectives="Tableaux de bord 3D Three.js + pipeline IoT.", technologies="React, Three.js, FastAPI, Python",
        status=ProjectStatus.ACTIVE, quitus_granted=True, quitus_granted_at=datetime.utcnow(), quitus_granted_by_id=prof_multi.id
    )
    proj_m2 = Project(
        group_id=grp_m2.id, level="Master",
        title="Détection automatique du plagiat académique par LLM",
        description="Analyse sémantique multilingue des mémoires PFE basée sur des embeddings vectoriels.",
        objectives="Indexation vectorielle et score de similarité explicable.", technologies="Python, Transformers, FastAPI, React",
        status=ProjectStatus.ACTIVE, quitus_granted=True, quitus_granted_at=datetime.utcnow(), quitus_granted_by_id=prof_master.id
    )
    proj_m3 = Project(
        group_id=grp_m3.id, level="Master",
        title="Architecture Zero-Trust pour environnements Kubernetes",
        description="Sécurisation inter-services par mTLS et politiques OPA dynamiques.",
        objectives="Zero confiance implicite sur cluster multi-tenant.", technologies="Kubernetes, Istio, OPA, Go",
        status=ProjectStatus.COMPLETED, quitus_granted=True, quitus_granted_at=datetime.utcnow() - timedelta(days=20), quitus_granted_by_id=prof_multi.id
    )
    proj_d2 = Project(
        group_id=grp_d2.id, level="Doctorat",
        title="Systèmes multi-agents distribués pour la résilience des Smart Grids",
        description="Thèse sur la convergence distribuée sous contraintes de latence réseau.",
        objectives="Preuves formelles de convergence et benchmark expérimental.", technologies="Python, Ray, PyTorch",
        status=ProjectStatus.ACTIVE, quitus_granted=False
    )
    proj_d3 = Project(
        group_id=grp_d3.id, level="Doctorat",
        title="Protocoles de routage quantique résistants aux interférences",
        description="Thèse de doctorat validant des protocoles d'intrication longue distance.",
        objectives="Réduction de 35% de la perte de fidélité sur simulateur.", technologies="Qiskit, Python, C++",
        status=ProjectStatus.COMPLETED, quitus_granted=True, quitus_granted_at=datetime.utcnow() - timedelta(days=30), quitus_granted_by_id=prof_multi.id
    )
    db.add_all([proj_l3, proj_m2, proj_m3, proj_d2, proj_d3])
    db.flush()

    # Tâches, livrables, versions de code, messages
    db.add_all([
        Task(project_id=proj_l3.id, title="Intégrer scène Three.js & capteurs", status=TaskStatus.DONE, created_by_id=etu_l3.id),
        Task(project_id=proj_l3.id, title="Finaliser l'API WebSocket temps réel", status=TaskStatus.IN_PROGRESS, created_by_id=etu_l3.id),
        Task(project_id=proj_m2.id, title="Benchmark des modèles d'embeddings FR/EN", status=TaskStatus.DONE, created_by_id=etu_m2.id),
        Task(project_id=proj_m2.id, title="Rédaction du mémoire final Master", status=TaskStatus.IN_PROGRESS, created_by_id=etu_m2.id),
        Task(project_id=proj_d2.id, title="Soumission article IEEE SmartGrid", status=TaskStatus.IN_PROGRESS, created_by_id=etu_d2.id),
    ])
    db.add_all([
        Deliverable(project_id=proj_l3.id, milestone=MilestoneType.CADRAGE, version_number=1, file_path=deliverable_pdf, file_name="cadrage_l3.pdf", file_size=240000, review_status=ReviewStatus.APPROVED, uploaded_by_id=etu_l3.id),
        Deliverable(project_id=proj_m2.id, milestone=MilestoneType.FINAL, version_number=1, file_path=deliverable_pdf, file_name="memoire_master_othmane.pdf", file_size=1200000, review_status=ReviewStatus.APPROVED, uploaded_by_id=etu_m2.id),
        Deliverable(project_id=proj_d2.id, milestone=MilestoneType.INTERMEDIAIRE, version_number=1, file_path=deliverable_pdf, file_name="rapport_avancement_these_d2.pdf", file_size=850000, review_status=ReviewStatus.PENDING, uploaded_by_id=etu_d2.id),
    ])
    db.add_all([
        CodeVersion(project_id=proj_l3.id, repo_url="https://github.com/smartpfe/twin-3d-l3", version_number="v1.2.0", description="Module 3D stable avec capteurs simulés.", uploaded_by_id=etu_l3.id),
        CodeVersion(project_id=proj_m2.id, repo_url="https://github.com/smartpfe/llm-plagiarism-m2", version_number="v2.0.0", description="Pipeline complet d'analyse sémantique.", uploaded_by_id=etu_m2.id),
    ])
    db.add_all([
        Message(group_id=grp_l2.id, sender_id=etu_l2.id, text="Bonjour Pr. Alami, nous avons déposé notre proposition pour l'assistant d'orientation."),
        Message(group_id=grp_l2.id, sender_id=prof_licence.id, text="Bien reçu le trinôme ! Précisez les jeux de données utilisés et je valide le sujet."),
        Message(project_id=proj_l3.id, group_id=grp_l3.id, sender_id=prof_multi.id, text="Excellent avancement sur la partie 3D, le Quitus est accordé."),
    ])

    # 9. Journal de bord hebdomadaire (WeeklyLog) — semaines 1..4 + semaine manquante pour démonstration
    for wk in [1, 2, 3]:
        db.add(WeeklyLog(
            project_id=proj_l3.id, student_id=etu_l3.id, week_number=wk,
            log_date=(datetime.utcnow() - timedelta(weeks=4 - wk)).strftime("%Y-%m-%d"),
            done_content=f"Semaine {wk} : Mise en place de l'architecture et des premiers composants Three.js.",
            difficulties="Calibration des caméras WebGL sur petit écran." if wk == 2 else "Aucune difficulté majeure.",
            next_steps=f"Préparer les tests d'intégration de la semaine {wk + 1}.",
            supervisor_comment="Très bon rythme, continuez ainsi." if wk <= 2 else None,
            commented_at=datetime.utcnow() if wk <= 2 else None,
            is_locked=(wk == 1),
        ))
    # Laisser la semaine 4 manquante pour montrer la détection encadrant, et semaine 5 remplie pour Master 2
    db.add(WeeklyLog(
        project_id=proj_m2.id, student_id=etu_m2.id, week_number=1,
        log_date=(datetime.utcnow() - timedelta(weeks=2)).strftime("%Y-%m-%d"),
        done_content="État de l'art sur les modèles d'embeddings multilingues.",
        difficulties="Temps d'inférence sur gros corpus.",
        next_steps="Quantification ONNX pour accélérer la comparaison.",
        supervisor_comment="Pertinent, testez BGE-M3 la semaine prochaine.",
        commented_at=datetime.utcnow(),
        is_locked=True,
    ))
    db.add(WeeklyLog(
        project_id=proj_d2.id, student_id=etu_d2.id, week_number=1,
        log_date=(datetime.utcnow() - timedelta(weeks=1)).strftime("%Y-%m-%d"),
        done_content="Formalisation mathématique du théorème de convergence du chapitre 2.",
        difficulties="Preuve du cas asynchrone avec perte de paquets.",
        next_steps="Rédaction de la section expériences IEEE.",
        is_locked=False,
    ))

    # 10. Séances d'encadrement PFE (Présent, Absent, En retard, Justificatif déposé sans accept/refus)
    db.add_all([
        Attendance(student_id=etu_l3.id, course_name="Réunion d'encadrement PFE — Semaine 1", session_date=datetime.utcnow() - timedelta(days=21), week_number=1, status=AttendanceStatus.PRESENT),
        Attendance(student_id=etu_l3.id, course_name="Réunion d'encadrement PFE — Semaine 2", session_date=datetime.utcnow() - timedelta(days=14), week_number=2, status=AttendanceStatus.JUSTIFIED, justification_file=justif_pdf, justification_reason="Consultation médicale urgente (certificat joint).", justification_status="attached", submitted_at=datetime.utcnow() - timedelta(days=13)),
        Attendance(student_id=etu_l3.id, course_name="Réunion d'encadrement PFE — Semaine 3", session_date=datetime.utcnow() - timedelta(days=7), week_number=3, status=AttendanceStatus.LATE),
        Attendance(student_id=etu_l3.id, course_name="Réunion d'encadrement PFE — Semaine 4", session_date=datetime.utcnow() - timedelta(days=2), week_number=4, status=AttendanceStatus.ABSENT),
        Attendance(student_id=etu_m3.id, course_name="Suivi Master — Architecture Zero-Trust", session_date=datetime.utcnow() - timedelta(days=40), week_number=1, status=AttendanceStatus.PRESENT),
        Attendance(student_id=etu_d3.id, course_name="Séminaire Doctoral — Avancement S2", session_date=datetime.utcnow() - timedelta(days=45), week_number=1, status=AttendanceStatus.PRESENT),
    ])

    # 11. Soutenances & Demandes de Salles (avec créneau réservé 09h-11h Salle B pour test conflit)
    # A) Soutenances publiées (etu.master3 & etu.doctorat3) + prof.multi avec 2 soutenances le même jour
    def_m3 = DefenseSession(
        project_id=proj_m3.id, room_id=salle_a.id,
        date="2026-06-22", start_time="09:00", end_time="10:00", duration_minutes=60,
        status=DefenseStatus.COMPLETED,
        notes_presentation=17.5, notes_work=18.0, notes_report=17.0,
        final_grade=17.58, mention="Très Bien",
        supervisor_comments="Maîtrise remarquable des concepts Zero-Trust et implémentation Kubernetes propre.",
        jury_comments="Félicitations du jury à l'unanimité. Présentation très claire et rigoureuse.",
        grades_published=True, published_at=datetime.utcnow() - timedelta(days=5), pv_generated=True,
    )
    def_d3 = DefenseSession(
        project_id=proj_d3.id, room_id=salle_a.id,
        date="2026-06-22", start_time="14:00", end_time="15:30", duration_minutes=90,
        status=DefenseStatus.COMPLETED,
        notes_presentation=18.5, notes_work=19.0, notes_report=18.0,
        final_grade=18.58, mention="Très Bien",
        supervisor_comments="Contribution scientifique solide publiée en conférence et revue.",
        jury_comments="Thèse de très haut niveau. Le jury décerne la mention Très Honorable.",
        grades_published=True, published_at=datetime.utcnow() - timedelta(days=2), pv_generated=True,
    )
    # B) Soutenance planifiée à venir pour etu.master2 (aujourd'hui pour démo Salle 3D + PV pas encore publié)
    today_str = datetime.utcnow().strftime("%Y-%m-%d")
    def_m2 = DefenseSession(
        project_id=proj_m2.id, room_id=salle_a.id,
        date=today_str, start_time="10:30", end_time="11:30", duration_minutes=60,
        status=DefenseStatus.SCHEDULED,
    )
    # C) Et la soutenance de etu.licence3 est laissée NON PLANIFIÉE (quitus_granted=True) afin que l'Admin puisse tester le solveur Auto-Schedule !
    db.add_all([def_m3, def_d3, def_m2])
    db.flush()

    db.add_all([
        JuryMember(defense_id=def_m3.id, professor_id=prof_jury.id, role=JuryRole.PRESIDENT),
        JuryMember(defense_id=def_m3.id, professor_id=prof_master.id, role=JuryRole.RAPPORTEUR),
        JuryMember(defense_id=def_m3.id, professor_id=prof_multi.id, role=JuryRole.SUPERVISOR),
        JuryMember(defense_id=def_d3.id, professor_id=prof_doctorat.id, role=JuryRole.PRESIDENT),
        JuryMember(defense_id=def_d3.id, professor_id=prof_jury.id, role=JuryRole.RAPPORTEUR),
        JuryMember(defense_id=def_d3.id, professor_id=prof_multi.id, role=JuryRole.SUPERVISOR),
        JuryMember(defense_id=def_m2.id, professor_id=prof_jury.id, role=JuryRole.PRESIDENT),
        JuryMember(defense_id=def_m2.id, professor_id=prof_multi.id, role=JuryRole.RAPPORTEUR),
        JuryMember(defense_id=def_m2.id, professor_id=prof_master.id, role=JuryRole.SUPERVISOR),
    ])
    db.flush()

    # Générer les PDFs PV & Convocations réels pour les soutenances existantes
    def_m3.pv_path = generate_pv_pdf(def_m3, f"pv_defense_{def_m3.id}.pdf")
    def_d3.pv_path = generate_pv_pdf(def_d3, f"pv_defense_{def_d3.id}.pdf")
    generate_convocation_pdf(def_m2, f"convocation_defense_{def_m2.id}.pdf")

    # Réservation de salle déjà prise par Prof A sur Salle B le 2026-06-25 de 09:00 à 11:00
    # Ainsi Prof B voit ce créneau grisé, tandis que 11:00-13:00 ou 14:00-16:00 reste libre !
    db.add(RoomRequest(
        project_id=proj_l3.id,
        requested_by_id=prof_licence.id,
        preferred_room_id=salle_b.id,
        date="2026-06-25",
        start_time="09:00",
        duration_minutes=120,
        min_capacity=20,
        needs_projector=True,
        comments="Réservation Salle B (09h-11h) par Pr. Mohamed Alami.",
        status=RequestStatus.APPROVED,
        decided_by_id=admin.id,
    ))

    # 12. Alertes système (dont cas multi-niveaux de prof.multi)
    db.add_all([
        Alert(
            type=AlertType.JURY_OVERLOAD,
            professor_id=prof_multi.id,
            details="Pr. Youssef Mansouri participe à 2 soutenances le même jour (2026-06-22).",
            status="pending"
        ),
        Alert(
            type=AlertType.SAME_SUBJECT,
            project_id=proj_m2.id,
            professor_id=prof_multi.id,
            details="Similarité détectée (62%) entre deux sujets Master / Licence sur l'analyse NLP.",
            status="pending"
        ),
    ])

    db.add_all([
        Notification(user_id=etu_m3.id, type="success", title="Votre note de PFE est disponible", message="Note finale : 17.58/20 (Très Bien). PV officiel disponible."),
        Notification(user_id=etu_d3.id, type="success", title="Votre note de PFE est disponible", message="Note finale : 18.58/20 (Très Bien). PV officiel disponible."),
        Notification(user_id=etu_l1.id, type="info", title="Bienvenue sur SmartPFE (Licence)", message="Consultez le catalogue des sujets Licence et suivez les étapes pour former votre groupe."),
    ])

    db.commit()
    print("Seed complet terminé : 17 comptes de démonstration créés avec mot de passe Test@2026.")
    db.close()


if __name__ == "__main__":
    force = "--reseed" in sys.argv
    seed(force_reseed=force)
