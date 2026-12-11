# Phase 6 — Livrable 2 : Changelog Versionné

Toutes les évolutions notables de **SmartPFE** sont consignées ici selon le format *Keep a Changelog*.

---

## [v2.2.0] — Décembre 2026
### Ajouté
* Option dynamique **`Autre`** pour la filière lors de l'inscription étudiante (`RegisterPage.tsx`).
* Refonte du portail public (`LandingPage.tsx`) avec **double scène 3D Three.js** (`Hero3DVisual`, `Workflow3DVisual`), sections À propos, Contact et bannière **Cookies CNDP**.
* **Espace Groupe Encadrant** consolidé à 4 onglets (`SupervisorGroupWorkspacePage.tsx` + `/api/projects/supervisor/group-workspace/{group_id}`) incluant messagerie liée aux versions de code.
* **Grille d'évaluation PFE filtrable** (`StudentEvaluationPage.tsx`) et suivi confidentiel des absences (`attendances.py`).
* **Amphithéâtre 3D conditionné au jour J** (`Room3DPage.tsx`).
* Dossier complet `docs/` structuré par Phase 1 à 6, `docs/Jira/` (4 Sprints / 16 Epics) et `docs/diagrams/` (17 diagrammes UML/ERD/Gantt/PERT + PNG).
* Configuration VS Code (`.vscode/settings.json`, `tasks.json`), `pytest.ini` et `frontend/src/vite-env.d.ts`.

### Corrigé
* Résolution de l'import `app` pour `pytest` depuis la racine (`pytest.ini`).
* Résolution du diagnostic TypeScript sur `import './index.css'` (`vite-env.d.ts`).
* Extinction des avertissements Ruff/TSDK dans `.vscode/settings.json`.

---

## [v1.0.0 (MVP)] — Socle Initial
* Authentification JWT + Bcrypt, validation admin, groupes R1/R4, propositions R10, Kanban, livrables 3 jalons, Quitus R7, solveur Zéro-Conflit (R8-R11) et génération PDF ReportLab.
