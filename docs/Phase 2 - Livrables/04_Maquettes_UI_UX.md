# Phase 2 — Livrable 4 : Maquettes & Spécifications UI/UX

* **Charte graphique sobre :** Palette institutionnelle *Navy (`#0F2342`), Royal Blue (`#1D4ED8`), Azure (`#E8F1FF`), Cream (`#FFFDF9`), Coral (`#EA580C` pour alertes/accents)* sur fond clair `slate-50`.
* **Composants communs :** `Navbar.tsx`, `Sidebar.tsx`, `SmartPfeLogo.tsx`, `NotificationBell.tsx`, `CookieBanner.tsx`.

---

## 1. Maquettes Espace Public (`frontend/src/pages/public/`)
* **`LandingPage.tsx` (Accueil) :** En-tête épuré avec logo SVG, double animation 3D WebGL (`Hero3DVisual` + `Workflow3DVisual`), sections *À quoi sert SmartPFE*, *Guide d'utilisation*, *À propos*, *Contact* et bannière Cookies CNDP.
* **`LoginPage.tsx` :** Formulaire email/mot de passe + boutons de connexion rapide pour les comptes de démonstration (Admin, Encadrant, Étudiante).
* **`RegisterPage.tsx` :** Double onglet Étudiant / Enseignant avec sélection de filière incluant l'option dynamique **`Autre`** et case de consentement RGPD.

## 2. Maquettes Espace Étudiant (`frontend/src/pages/student/`)
* **`StudentDashboard.tsx` :** Cartes synthétiques (Groupe, Projet, Progression Kanban %, Statut Quitus, Prochaine soutenance).
* **`MyGroupPage.tsx` :** Membres du binôme, encadrant affecté, soumission et suivi des propositions de sujet.
* **`MyProjectPage.tsx` & `StudentTasksPage.tsx` :** Tableau Kanban 3 colonnes, publication de versions de code GitHub, journal hebdomadaire et messagerie privée.
* **`DeliverablesPage.tsx` :** 3 cartes distinctes pour les jalons *Cadrage*, *Intermédiaire* et *Final* avec upload PDF, versionnement et retours encadrant.
* **`StudentAttendancesPage.tsx` :** Relevé personnel d'absences et formulaire confidentiel de justificatif médical (R13).
* **`DefenseViewPage.tsx` & `Room3DPage.tsx` :** Téléchargement convocation PDF et salle 3D (cadenas affiché si aucune soutenance planifiée ; amphithéâtre 3D interactif dès confirmation).

## 3. Maquettes Espace Encadrant & Jury (`frontend/src/pages/supervisor/`)
* **`SupervisorDashboard.tsx` & `SupervisorGroupsPage.tsx` :** Vue synthétique des groupes encadrés (`max_groups = 5`), bouton de signalement de conflit R3.
* **`SupervisorGroupWorkspacePage.tsx` :** Espace consolidé à **4 onglets** : *Messagerie liée aux versions de code*, *Avancement Kanban & Journal*, *Livrables & Quitus R7*, *Assiduité & Notation continue*.
* **`SubjectProposalsPage.tsx` & `DeliverablesReviewPage.tsx` :** Validation avec indicateur de similarité R10 et motif obligatoire R6 en cas de refus.
* **`StudentEvaluationPage.tsx` :** Grille d'évaluation filtrable en temps réel par *Nom/CNE*, *Filière*, *Code Projet* et *Titre*.
* **`RoomRequestPage.tsx` & `DefenseGradingPage.tsx` :** Demande de salle équipée et délibération pondérée (25% / 45% / 30%) avec téléchargement du PV PDF.

## 4. Maquettes Espace Administrateur (`frontend/src/pages/admin/`)
* **`AdminDashboard.tsx` :** Indicateurs KPIs et graphiques Recharts (répartition par filière, mentions, taux de réussite).
* **`PendingAccountsPage.tsx` & `GroupAssignmentPage.tsx` :** Validation des inscriptions et constitution des groupes/affectations encadrants.
* **`RoomsManagementPage.tsx`, `SchedulePlannerPage.tsx` & `AlertsAuditPage.tsx` :** Gestion des salles, lancement du solveur Zéro-Conflit, traitement des alertes R8/R10 et consultation du journal d'audit R12.
