import sys
import os
from datetime import datetime, timedelta

# Ensure backend root is on sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine, Base
from app.models import (
    User, UserRole, AccountStatus, StudentGroup, GroupMember,
    GroupAssignment, AssignmentStatus, SubjectProposal, ProposalStatus,
    Project, ProjectStatus, Task, TaskStatus, Deliverable, MilestoneType,
    ReviewStatus, CodeVersion, DefenseSession, DefenseStatus, Room,
    JuryMember, JuryRole, Attendance, AttendanceStatus, Message, JournalEntry,
    Alert, AlertType
)
from app.utils.security import get_password_hash

def seed(force_reseed=False):
    # Recreate tables if forced or fresh
    if force_reseed:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if not force_reseed and db.query(User).filter(User.email == "admin@smartpfe.ma").first():
        print("Database already seeded. Run with --reseed to refresh.")
        db.close()
        return

    print("Seeding database with SmartPFE v2.2 test data (Every professor has at least 1 group)...")

    default_pwd = get_password_hash("Password123!")

    # 1. Admin
    admin = User(
        email="admin@smartpfe.ma",
        hashed_password=get_password_hash("Admin123!"),
        full_name="Dr. Administrateur Général",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        department="Direction des Études"
    )
    db.add(admin)

    # 2. Professors / Supervisors (5 profs)
    p_alami = User(
        email="prof.alami@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Mohamed Alami",
        role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        department="Génie Informatique",
        grade="Professeur de l'Enseignement Supérieur (PES)",
        specialties="Génie Logiciel, Cloud, Architecture Microservices",
        can_assign_groups=True
    )
    p_bennani = User(
        email="prof.bennani@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Fatima Bennani",
        role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        department="Génie Informatique",
        grade="Professeur Habilité (PH)",
        specialties="Intelligence Artificielle, Deep Learning, Vision par Ordinateur",
        can_assign_groups=False
    )
    p_chraibi = User(
        email="prof.chraibi@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Karim Chraibi",
        role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        department="Réseaux & Télécommunications",
        grade="Professeur Habilité (PH)",
        specialties="Cybersécurité, Cryptographie, Systèmes Distribués",
        can_assign_groups=False
    )
    p_drissi = User(
        email="prof.drissi@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Sanae Drissi",
        role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        department="Génie Informatique",
        grade="Professeur Assistant (PA)",
        specialties="IoT, Systèmes Embarqués, Edge Computing",
        can_assign_groups=False
    )
    p_elouafi = User(
        email="prof.elouafi@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Omar El Ouafi",
        role=UserRole.SUPERVISOR,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        department="Informatique & Mathématiques",
        grade="Professeur de l'Enseignement Supérieur (PES)",
        specialties="DevOps, Conteneurs, Big Data",
        can_assign_groups=False
    )
    db.add_all([p_alami, p_bennani, p_chraibi, p_drissi, p_elouafi])
    db.flush()

    # 3. Students
    # Group 1 students (Kawtar, Afaf, Imane)
    s_kawtar = User(
        email="kawtar.mekhfioui@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Kawtar Mekhfioui",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456789",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    s_afaf = User(
        email="afaf.amghar@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Afaf Amghar",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456790",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    s_imane = User(
        email="imane.hassani@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Imane Hassani",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456791",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    # Group 2 students (Yassine, Salma)
    s_yassine = User(
        email="yassine.tazi@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Yassine Tazi",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456792",
        filiere="Réseaux & Télécoms",
        level="5ème Année (PFE)"
    )
    s_salma = User(
        email="salma.berrada@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Salma Berrada",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456793",
        filiere="Réseaux & Télécoms",
        level="5ème Année (PFE)"
    )
    # Group 3 students (Hamza, Salma M) -> for Pr. Bennani
    s_hamza = User(
        email="hamza.bennani@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Hamza Bennani",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456794",
        filiere="Data Science & IA",
        level="5ème Année (PFE)"
    )
    s_salma_m = User(
        email="salma.mnaour@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Salma Mnaour",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456795",
        filiere="Data Science & IA",
        level="5ème Année (PFE)"
    )
    # Group 4 students (Amine, Nouhaila) -> for Pr. Drissi
    s_amine = User(
        email="amine.chami@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Amine Chami",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456796",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    s_nouhaila = User(
        email="nouhaila.lahlou@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Nouhaila Lahlou",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456797",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    # Group 5 students (Othmane, Kenza) -> for Pr. El Ouafi
    s_othmane = User(
        email="othmane.bennis@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Othmane Bennis",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456798",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    s_kenza = User(
        email="kenza.filali@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Kenza Filali",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456799",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    # Group 6 students (Lina, Mehdi) -> 2ème groupe pour Pr. Mohamed Alami !
    s_lina = User(
        email="lina.mansouri@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Lina El Mansouri",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456801",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    s_mehdi = User(
        email="mehdi.ziani@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Mehdi Ziani",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        cne="G13456802",
        filiere="Génie Informatique",
        level="5ème Année (PFE)"
    )
    # Un compte étudiant en attente (pour tester la validation admin)
    s_pending = User(
        email="nouveau.candidat@smartpfe.ma",
        hashed_password=default_pwd,
        full_name="Youssef Naciri",
        role=UserRole.STUDENT,
        account_status=AccountStatus.PENDING,
        email_verified=True,
        cne="G13456800",
        filiere="Génie Civil",
        level="5ème Année (PFE)"
    )
    db.add_all([
        s_kawtar, s_afaf, s_imane, s_yassine, s_salma,
        s_hamza, s_salma_m, s_amine, s_nouhaila, s_othmane, s_kenza,
        s_lina, s_mehdi, s_pending
    ])
    db.flush()

    # 4. Rooms
    r_amphi = Room(name="Amphithéâtre Ibn Khaldoun", capacity=120, has_projector=True, has_videoconf=True, has_sound_system=True)
    r_salle1 = Room(name="Salle A101 (Conférences)", capacity=40, has_projector=True, has_videoconf=True, has_sound_system=False)
    r_salle2 = Room(name="Salle B204 (Soutenances)", capacity=30, has_projector=True, has_videoconf=False, has_sound_system=False)
    db.add_all([r_amphi, r_salle1, r_salle2])
    db.flush()

    # 5. Student Groups (G1 à G6 - Chaque prof a au moins 1 groupe, Pr. Alami a 2 groupes : G1 & G6)
    g1 = StudentGroup(name="Groupe G1 - SmartPFE", filiere="Génie Informatique", academic_year="2025-2026", created_by_id=admin.id)
    g2 = StudentGroup(name="Groupe G2 - CyberSec AI", filiere="Réseaux & Télécoms", academic_year="2025-2026", created_by_id=admin.id)
    g3 = StudentGroup(name="Groupe G3 - Vision IA & Santé", filiere="Data Science & IA", academic_year="2025-2026", created_by_id=admin.id)
    g4 = StudentGroup(name="Groupe G4 - IoT Smart Campus", filiere="Génie Informatique", academic_year="2025-2026", created_by_id=admin.id)
    g5 = StudentGroup(name="Groupe G5 - Cloud DevOps Microservices", filiere="Génie Informatique", academic_year="2025-2026", created_by_id=admin.id)
    g6 = StudentGroup(name="Groupe G6 - SmartCampus Analytics", filiere="Génie Informatique", academic_year="2025-2026", created_by_id=admin.id)
    db.add_all([g1, g2, g3, g4, g5, g6])
    db.flush()

    # Group Members with initial supervisor continuous evaluations
    db.add_all([
        # G1 (Mohamed Alami)
        GroupMember(group_id=g1.id, student_id=s_kawtar.id, supervisor_grade=17.5, supervisor_feedback="Excellente rigueur architecturale et leadership."),
        GroupMember(group_id=g1.id, student_id=s_afaf.id, supervisor_grade=17.0, supervisor_feedback="Algorithmes d'optimisation très performants."),
        GroupMember(group_id=g1.id, student_id=s_imane.id, supervisor_grade=17.0, supervisor_feedback="Conception UI et scène 3D de haute qualité."),
        # G2 (Karim Chraibi)
        GroupMember(group_id=g2.id, student_id=s_yassine.id, supervisor_grade=15.5, supervisor_feedback="Bonne maîtrise des protocoles cryptographiques."),
        GroupMember(group_id=g2.id, student_id=s_salma.id, supervisor_grade=16.0, supervisor_feedback="Analyse de sécurité réseau approfondie."),
        # G3 (Fatima Bennani)
        GroupMember(group_id=g3.id, student_id=s_hamza.id, supervisor_grade=16.5, supervisor_feedback="Précision des modèles CNN remarquable."),
        GroupMember(group_id=g3.id, student_id=s_salma_m.id, supervisor_grade=16.0, supervisor_feedback="Excellente segmentation d'images biomédicales."),
        # G4 (Sanae Drissi)
        GroupMember(group_id=g4.id, student_id=s_amine.id, supervisor_grade=15.0, supervisor_feedback="Bonne intégration des capteurs LoRaWAN."),
        GroupMember(group_id=g4.id, student_id=s_nouhaila.id, supervisor_grade=15.5, supervisor_feedback="Dashboard temps réel très réactif."),
        # G5 (Omar El Ouafi)
        GroupMember(group_id=g5.id, student_id=s_othmane.id, supervisor_grade=16.0, supervisor_feedback="Pipelines CI/CD Kubernetes sans faille."),
        GroupMember(group_id=g5.id, student_id=s_kenza.id, supervisor_grade=16.5, supervisor_feedback="Architecture microservices résiliente."),
        # G6 (2ème groupe de Mohamed Alami)
        GroupMember(group_id=g6.id, student_id=s_lina.id, supervisor_grade=15.0, supervisor_feedback="Très bonne progression sur le module d'analyse Big Data."),
        GroupMember(group_id=g6.id, student_id=s_mehdi.id, supervisor_grade=None, supervisor_feedback=None)
    ])

    # Assign Supervisors (Pr. Alami encadre G1 et G6 !)
    db.add(GroupAssignment(group_id=g1.id, supervisor_id=p_alami.id, assigned_by_id=admin.id, status=AssignmentStatus.ACTIVE))
    db.add(GroupAssignment(group_id=g2.id, supervisor_id=p_chraibi.id, assigned_by_id=admin.id, status=AssignmentStatus.ACTIVE))
    db.add(GroupAssignment(group_id=g3.id, supervisor_id=p_bennani.id, assigned_by_id=admin.id, status=AssignmentStatus.ACTIVE))
    db.add(GroupAssignment(group_id=g4.id, supervisor_id=p_drissi.id, assigned_by_id=admin.id, status=AssignmentStatus.ACTIVE))
    db.add(GroupAssignment(group_id=g5.id, supervisor_id=p_elouafi.id, assigned_by_id=admin.id, status=AssignmentStatus.ACTIVE))
    db.add(GroupAssignment(group_id=g6.id, supervisor_id=p_alami.id, assigned_by_id=admin.id, status=AssignmentStatus.ACTIVE))
    db.flush()

    # 6. Proposals & Projects for each group
    # Project 1 (SmartPFE - Group 1)
    prop1 = SubjectProposal(
        group_id=g1.id,
        proposed_by_id=p_alami.id,
        title="SmartPFE — Système universitaire de gestion des PFE et de planification automatique des soutenances",
        description="Plateforme web unifiée permettant la gestion complète du cycle de vie des PFE : constitution des groupes, validation des sujets, suivi en 3 jalons, moteur de planification sans conflit et amphithéâtre 3D.",
        objectives="Automatiser la planification, éliminer les doubles réservations, centraliser les livrables et générer les PV officiels.",
        technologies="React 18, TypeScript, Tailwind CSS, Three.js, FastAPI, Python 3.12, SQLite/PostgreSQL",
        similarity_flag=False,
        status=ProposalStatus.APPROVED
    )
    db.add(prop1)
    db.flush()

    proj1 = Project(
        group_id=g1.id,
        title=prop1.title,
        description=prop1.description,
        objectives=prop1.objectives,
        technologies=prop1.technologies,
        status=ProjectStatus.ACTIVE,
        quitus_granted=True, # Validated Quitus for G1
        quitus_granted_at=datetime.utcnow() - timedelta(days=2),
        quitus_granted_by_id=p_alami.id
    )
    db.add(proj1)

    # Project 2 (CyberSec AI - Group 2)
    prop2 = SubjectProposal(
        group_id=g2.id,
        proposed_by_id=p_chraibi.id,
        title="Plateforme d'audit et de détection automatique des vulnérabilités réseau par IA",
        description="Système d'évaluation de posture de sécurité basé sur l'apprentissage par renforcement pour simuler des cyberattaques et proposer des correctifs.",
        objectives="Automatiser les tests d'intrusion et générer des rapports de conformité.",
        technologies="Python, PyTorch, Snort, Wireshark, Docker, Vue.js",
        similarity_flag=False,
        status=ProposalStatus.APPROVED
    )
    db.add(prop2)
    db.flush()

    proj2 = Project(
        group_id=g2.id,
        title=prop2.title,
        description=prop2.description,
        objectives=prop2.objectives,
        technologies=prop2.technologies,
        status=ProjectStatus.ACTIVE,
        quitus_granted=False # En cours pour G2
    )
    db.add(proj2)

    # Project 3 (Vision IA - Group 3 for Pr. Bennani)
    proj3 = Project(
        group_id=g3.id,
        title="Diagnostic assisté par ordinateur des pathologies rétiniennes par Deep Learning",
        description="Algorithmes de vision par ordinateur pour la détection précoce de la rétinopathie diabétique à partir de photographies du fond d'œil.",
        objectives="Segmentation sémantique des microanévrismes et classification multiclasse.",
        technologies="Python, TensorFlow, OpenCV, FastAPI, React",
        status=ProjectStatus.ACTIVE,
        quitus_granted=True,
        quitus_granted_at=datetime.utcnow() - timedelta(days=5),
        quitus_granted_by_id=p_bennani.id
    )
    db.add(proj3)

    # Project 4 (IoT Smart Campus - Group 4 for Pr. Drissi)
    prop4 = SubjectProposal(
        group_id=g4.id,
        proposed_by_id=p_drissi.id,
        title="Gestion énergétique intelligente d'un campus universitaire via capteurs IoT et Edge AI",
        description="Optimisation de l'éclairage et de la climatisation des amphithéâtres basée sur la détection d'occupation et la prédiction météo.",
        objectives="Réduire l'empreinte carbone et surveiller les consommations en temps réel.",
        technologies="ESP32, LoRaWAN, MQTT, InfluxDB, Grafana, Node.js",
        similarity_flag=False,
        status=ProposalStatus.APPROVED
    )
    db.add(prop4)
    db.flush()

    proj4 = Project(
        group_id=g4.id,
        title=prop4.title,
        description=prop4.description,
        objectives=prop4.objectives,
        technologies=prop4.technologies,
        status=ProjectStatus.ACTIVE,
        quitus_granted=False
    )
    db.add(proj4)

    # Project 5 (Cloud DevOps - Group 5 for Pr. El Ouafi)
    proj5 = Project(
        group_id=g5.id,
        title="Infrastructure GitOps multi-cloud et monitoring automatisé pour microservices",
        description="Mise en place d'un pipeline continu avec déploiements progressifs Canary et observabilité complète OpenTelemetry.",
        objectives="Zéro downtime lors des releases et auto-scaling prédictif.",
        technologies="Kubernetes, ArgoCD, Prometheus, Terraform, Go",
        status=ProjectStatus.ACTIVE,
        quitus_granted=False
    )
    db.add(proj5)

    # Project 6 (SmartCampus Analytics - Group 6, 2ème groupe de Pr. Mohamed Alami)
    # Démontre aussi le cas R10 : deux groupes travaillant sur le thème Smart Campus avec différentiation claire
    prop6 = SubjectProposal(
        group_id=g6.id,
        proposed_by_id=s_lina.id,
        title="Gestion et prédiction analytique de la fréquentation d'un campus universitaire par Big Data",
        description="Plateforme analytique temps réel exploitant les données historiques et capteurs du campus pour prévoir l'occupation des salles et l'affluence.",
        objectives="Tableaux de bord décisionnels pour l'administration et prédiction par séries temporelles.",
        technologies="Python, Apache Kafka, Spark, FastAPI, React, PostgreSQL",
        similarity_flag=True,
        similar_to_id=prop4.id,
        difference_note="Orientation Big Data prédictif & aide à la décision (distinct du volet matériel IoT/ESP32 du Groupe G4).",
        status=ProposalStatus.APPROVED
    )
    db.add(prop6)
    db.flush()

    proj6 = Project(
        group_id=g6.id,
        title=prop6.title,
        description=prop6.description,
        objectives=prop6.objectives,
        technologies=prop6.technologies,
        shared_subject_group="Groupe G4 - IoT Smart Campus",
        status=ProjectStatus.ACTIVE,
        quitus_granted=False
    )
    db.add(proj6)
    db.flush()

    # Alerte R10 conservée dans l'historique pour démonstration
    db.add(Alert(
        type=AlertType.SAME_SUBJECT,
        project_id=proj6.id,
        professor_id=p_alami.id,
        details="Thématique Smart Campus partagée avec Groupe G4 (similarité 62%). Différenciation validée : Big Data Analytics vs IoT Edge.",
        status="resolved",
        decided_by_id=p_alami.id
    ))

    # Tasks for Group 1 Kanban
    db.add_all([
        Task(project_id=proj1.id, title="Rédaction du Cahier des Charges Fonctionnel", status=TaskStatus.DONE, created_by_id=s_kawtar.id),
        Task(project_id=proj1.id, title="Modélisation UML (Cas d'utilisation, Classes, Séquences)", status=TaskStatus.DONE, created_by_id=s_afaf.id),
        Task(project_id=proj1.id, title="Implémentation du Moteur de Planification Zéro-Conflit", status=TaskStatus.DONE, created_by_id=s_afaf.id),
        Task(project_id=proj1.id, title="Développement du Jumeau Numérique 3D Three.js", status=TaskStatus.DONE, created_by_id=s_imane.id),
        Task(project_id=proj1.id, title="Finalisation du Mémoire et Répétition de la Soutenance", status=TaskStatus.IN_PROGRESS, created_by_id=s_kawtar.id),
    ])

    # Tasks for Group 6 Kanban (Pr. Alami - 60% avancement)
    db.add_all([
        Task(project_id=proj6.id, title="Cadrage Big Data & Architecture Pipeline Kafka", status=TaskStatus.DONE, created_by_id=s_lina.id),
        Task(project_id=proj6.id, title="Collecte & Nettoyage du Dataset de fréquentation", status=TaskStatus.DONE, created_by_id=s_mehdi.id),
        Task(project_id=proj6.id, title="Modèle de prédiction Prophet / LSTM", status=TaskStatus.DONE, created_by_id=s_lina.id),
        Task(project_id=proj6.id, title="Intégration API FastAPI & Graphiques Recharts", status=TaskStatus.IN_PROGRESS, created_by_id=s_mehdi.id),
        Task(project_id=proj6.id, title="Rédaction du Mémoire Final & Tests de charge", status=TaskStatus.TODO, created_by_id=s_lina.id, proposed_by_student=True, is_approved=False),
    ])

    # Code Versions (pour G1 et G6)
    cv1_g1 = CodeVersion(
        project_id=proj1.id,
        repo_url="https://github.com/smartpfe-team/smartpfe-core",
        version_number="v2.1.0-rc1",
        description="Intégration du solveur zéro-conflit R8/R9/R11 et export PDF ReportLab.",
        uploaded_by_id=s_afaf.id,
        created_at=datetime.now() - timedelta(days=10)
    )
    cv2_g1 = CodeVersion(
        project_id=proj1.id,
        repo_url="https://github.com/smartpfe-team/smartpfe-core",
        version_number="v2.2.0-final",
        description="Finalisation du Jumeau Numérique 3D Three.js et tests unitaires complets.",
        uploaded_by_id=s_imane.id,
        created_at=datetime.now() - timedelta(days=2)
    )
    cv1_g6 = CodeVersion(
        project_id=proj6.id,
        repo_url="https://github.com/g6-analytics/smartcampus-analytics",
        version_number="v1.0.0-alpha",
        description="Pipeline d'ingestion Kafka + schéma PostgreSQL initial.",
        uploaded_by_id=s_lina.id,
        created_at=datetime.now() - timedelta(days=14)
    )
    cv2_g6 = CodeVersion(
        project_id=proj6.id,
        repo_url="https://github.com/g6-analytics/smartcampus-analytics",
        version_number="v1.2.0-beta",
        description="Ajout du module de prédiction d'occupation des amphithéâtres (précision 91%).",
        uploaded_by_id=s_mehdi.id,
        created_at=datetime.now() - timedelta(days=1)
    )
    db.add_all([cv1_g1, cv2_g1, cv1_g6, cv2_g6])
    db.flush()

    # Messages d'encadrement entre étudiants et Pr. Mohamed Alami (liés aux versions)
    db.add_all([
        Message(
            project_id=proj1.id, group_id=g1.id, sender_id=s_kawtar.id,
            text="Bonjour Pr. Alami, nous venons de publier la version v2.2.0-final avec l'amphithéâtre 3D et le solveur sans conflit.",
            related_version_id=cv2_g1.id,
            created_at=datetime.now() - timedelta(days=2, hours=3)
        ),
        Message(
            project_id=proj1.id, group_id=g1.id, sender_id=p_alami.id,
            text="Excellent travail à toutes les trois ! J'ai testé la version v2.2.0 et validé votre mémoire final pour le Quitus.",
            related_version_id=cv2_g1.id,
            created_at=datetime.now() - timedelta(days=2, hours=1)
        ),
        Message(
            project_id=proj6.id, group_id=g6.id, sender_id=s_lina.id,
            text="Bonjour Professeur, voici la version v1.2.0-beta incluant les modèles de prédiction. Pouvez-vous consulter notre avancement ?",
            related_version_id=cv2_g6.id,
            created_at=datetime.now() - timedelta(days=1, hours=5)
        ),
        Message(
            project_id=proj6.id, group_id=g6.id, sender_id=p_alami.id,
            text="Bien reçu Lina. Je vais passer en revue votre code v1.2.0-beta et le rapport intermédiaire aujourd'hui. Attention également à l'assiduité de Mehdi aux réunions.",
            related_version_id=cv2_g6.id,
            created_at=datetime.now() - timedelta(days=1, hours=2)
        ),
    ])

    # Journal de bord hebdomadaire
    db.add_all([
        JournalEntry(project_id=proj1.id, student_id=s_kawtar.id, week_number=10, text="Finalisation des tests d'intégration et préparation de la soutenance."),
        JournalEntry(project_id=proj6.id, student_id=s_lina.id, week_number=6, text="Entraînement du modèle prédictif et déploiement de la v1.2.0-beta sur le dépôt Git."),
    ])

    # Deliverables for Group 6
    db.add_all([
        Deliverable(
            project_id=proj6.id,
            milestone=MilestoneType.CADRAGE,
            version_number=1,
            file_name="CDCF_SmartCampus_Analytics.pdf",
            file_path="uploads/deliverables/CDCF_SmartCampus_Analytics.pdf",
            file_size=89000,
            review_status=ReviewStatus.APPROVED,
            score=16.0,
            review_notes="Bon cadrage avec différenciation claire par rapport à G4.",
            uploaded_by_id=s_lina.id
        ),
        Deliverable(
            project_id=proj6.id,
            milestone=MilestoneType.INTERMEDIAIRE,
            version_number=1,
            file_name="Rapport_Intermediaire_G6_v1.pdf",
            file_path="uploads/deliverables/Rapport_Intermediaire_G6_v1.pdf",
            file_size=154000,
            review_status=ReviewStatus.PENDING,
            uploaded_by_id=s_mehdi.id
        ),
    ])

    # Deliverables for Group 1
    db.add_all([
        Deliverable(
            project_id=proj1.id,
            milestone=MilestoneType.CADRAGE,
            version_number=1,
            file_name="CDCF_SmartPFE_v1.0.pdf",
            file_path="uploads/deliverables/CDCF_SmartPFE_v1.0.pdf",
            file_size=102400,
            review_status=ReviewStatus.APPROVED,
            score=17.5,
            review_notes="Cahier des charges exceptionnellement complet et rigoureux.",
            uploaded_by_id=s_kawtar.id
        ),
        Deliverable(
            project_id=proj1.id,
            milestone=MilestoneType.INTERMEDIAIRE,
            version_number=1,
            file_name="Rapport_Intermediaire_SmartPFE.pdf",
            file_path="uploads/deliverables/Rapport_Intermediaire_SmartPFE.pdf",
            file_size=245000,
            review_status=ReviewStatus.APPROVED,
            score=18.0,
            review_notes="Avancement technique remarquable, architecture microservices validée.",
            uploaded_by_id=s_afaf.id
        ),
        Deliverable(
            project_id=proj1.id,
            milestone=MilestoneType.FINAL,
            version_number=1,
            file_name="Memoire_Final_SmartPFE_v2.2.pdf",
            file_path="uploads/deliverables/Memoire_Final_SmartPFE_v2.2.pdf",
            file_size=420000,
            review_status=ReviewStatus.APPROVED,
            score=18.5,
            review_notes="Mémoire d'excellence. Quitus de soutenance accordé avec les félicitations de l'encadrant.",
            uploaded_by_id=s_kawtar.id
        )
    ])

    # Deliverables for Group 3 (Pr. Bennani)
    db.add(Deliverable(
        project_id=proj3.id,
        milestone=MilestoneType.FINAL,
        version_number=1,
        file_name="Memoire_Final_Retinopathie_AI.pdf",
        file_path="uploads/deliverables/Memoire_Final_Retinopathie_AI.pdf",
        file_size=380000,
        review_status=ReviewStatus.APPROVED,
        score=16.5,
        review_notes="Modèles bien entraînés, validation clinique satisfaisante.",
        uploaded_by_id=s_hamza.id
    ))

    # 7. Scheduled Defense for Group 1
    defense1 = DefenseSession(
        project_id=proj1.id,
        room_id=r_amphi.id,
        date="2026-06-25",
        start_time="10:00",
        end_time="11:15",
        status=DefenseStatus.SCHEDULED,
        pv_generated=False
    )
    db.add(defense1)
    db.flush()

    # Tripartite Jury for Defense 1 (R11: 3 distinct professors)
    db.add_all([
        JuryMember(defense_id=defense1.id, professor_id=p_bennani.id, role=JuryRole.PRESIDENT),
        JuryMember(defense_id=defense1.id, professor_id=p_drissi.id, role=JuryRole.RAPPORTEUR),
        JuryMember(defense_id=defense1.id, professor_id=p_alami.id, role=JuryRole.SUPERVISOR),
    ])

    # 8. Sample Attendance Records for Students
    base_date = datetime.now() - timedelta(days=60)
    for i in range(8):
        sess_date = base_date + timedelta(days=i*7)
        db.add(Attendance(student_id=s_kawtar.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        db.add(Attendance(student_id=s_afaf.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        db.add(Attendance(student_id=s_imane.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        # Group 2 sample attendances
        db.add(Attendance(student_id=s_yassine.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT if i != 2 else AttendanceStatus.JUSTIFIED))
        db.add(Attendance(student_id=s_salma.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        # Group 3 sample attendances
        db.add(Attendance(student_id=s_hamza.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        db.add(Attendance(student_id=s_salma_m.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        # Group 6 sample attendances (pour tester alerte absentéisme >= 3 et justificatif en attente)
        if i == 3:
            db.add(Attendance(
                student_id=s_lina.id,
                course_name="Encadrement PFE — Revue Sprint",
                session_date=sess_date,
                status=AttendanceStatus.ABSENT,
                justification_reason="Certificat médical fourni suite à une grippe.",
                justification_status="pending",
                submitted_at=datetime.now() - timedelta(days=1)
            ))
        else:
            db.add(Attendance(student_id=s_lina.id, course_name="Encadrement PFE", session_date=sess_date, status=AttendanceStatus.PRESENT))
        db.add(Attendance(
            student_id=s_mehdi.id,
            course_name="Encadrement PFE",
            session_date=sess_date,
            status=AttendanceStatus.ABSENT if i in [2, 4, 6] else AttendanceStatus.PRESENT
        ))

    db.commit()
    db.close()
    print("Database seeding completed successfully. 6 groups (2 for Pr. Alami), 5 professors, zero conflicts.")

if __name__ == "__main__":
    force = "--reseed" in sys.argv
    seed(force_reseed=force)
