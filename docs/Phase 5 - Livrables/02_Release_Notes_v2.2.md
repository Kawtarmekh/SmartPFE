# Phase 5 — Livrable 2 : Notes de Version (Release Notes v2.2)

* **Version livrée :** `v2.2` (incluant le socle `v1.0 MVP` et les améliorations UI/3D/Évaluation)

---

## Nouveautés & Fonctionnalités Clés
* **Authentification & Sécurité :** Inscription Étudiant (filière prédéfinie ou **`Autre`**) et Enseignant, file de validation admin, JWT HS256, Bcrypt, cloisonnement strict RBAC (R5).
* **Groupes & Sujets :** Formation de binômes uniques (R1), affectation encadrant sous plafond R4, signalement de conflit R3, détection automatique de similarité R10 (50% / 85%) et refus motivé R6.
* **Suivi Collaboratif :** Kanban 3 colonnes, versions de code GitHub, messagerie liée aux versions, journal hebdomadaire, dépôt PDF 3 jalons (≤ 20 Mo), Espace Groupe Encadrant 4 onglets et Quitus (R7).
* **Assiduité & Évaluation :** Suivi confidentiel (R13) avec alerte dès 3 absences + grille d'évaluation PFE filtrable par Nom, Filière, Code Projet et Titre.
* **Soutenances, 3D & PDF :** Solveur Zéro-Conflit (`ZeroConflictScheduler`, R7-R11), amphithéâtre 3D WebGL conditionné au jour J, portail public avec double scène 3D et cookies CNDP, délibération pondérée (25% / 45% / 30%) et génération PDF ReportLab (Convocation + PV).
* **Outillage & Documentation :** Configuration VS Code sans warning, `pytest.ini`, scripts 1-clic, 17 diagrammes PlantUML + images PNG et dossier complet `docs/Jira/` (4 Sprints, 16 Epics).
