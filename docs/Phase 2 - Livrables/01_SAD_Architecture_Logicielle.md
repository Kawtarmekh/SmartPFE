# Phase 2 — Livrable 1 : Document d'Architecture Logicielle (SAD)

* **Projet :** SmartPFE v2.2
* **Diagramme d'architecture logique :** [`package_architecture_diagram.png`](../diagrams/images/package_architecture_diagram.png)
* **Diagramme de déploiement physique :** [`deployment_diagram.png`](../diagrams/images/deployment_diagram.png)

---

## 1. Style Architectural : 3-Tiers Découplé
SmartPFE suit une architecture modulaire en 3 couches distinctes :
1. **Couche Présentation (Frontend SPA — Port 3000) :** React 18 + TypeScript + Vite + Tailwind CSS + Three.js. Toutes les vues sont séparées par rôle (`pages/public`, `pages/student`, `pages/supervisor`, `pages/admin`) et communiquent via un client Axios centralisé (`services/api.ts`).
2. **Couche Métier & API REST (Backend ASGI — Port 8000) :** Python 3.12 + FastAPI. Organisée en **10 routeurs spécialisés** (`routers/`), **4 services métier** (`services/` : similarité NLP R10, solveur zéro-conflit R7-R11, génération PDF ReportLab, audit R12) et **2 modules sécurité** (`utils/security.py`, `utils/rbac.py`).
3. **Couche Persistance (Base Relationnelle + Stockage Fichiers) :** SQLAlchemy 2 ORM relié à `smartpfe.db` (SQLite local / compatible PostgreSQL) pour 19 tables relationnelles, et `backend/uploads/` pour les livrables PDF, justificatifs et PV générés.

---

## 2. Chaîne de Sécurité et Contrôle d'Accès (RBAC)
1. **Hachage des mots de passe :** Bcrypt (12 rounds).
2. **Authentification sans état :** JWT signé HS256 (`Authorization: Bearer <token>`).
3. **Isolation stricte :** Chaque route critique vérifie le rôle via `require_role(...)` et l'appartenance au groupe via `verify_student_group_access(...)` / `verify_project_access(...)` (`HTTP 403` si accès non autorisé).

---

## 3. Architecture Temps Réel 3D (WebGL Three.js)
* **Accueil public :** Deux scènes WebGL légères (`Hero3DVisual.tsx`, `Workflow3DVisual.tsx`).
* **Espace étudiant :** `ThreeAmphitheater.tsx` + `Room3DPage.tsx` avec texture dynamique Canvas affichant le nom de la salle, le titre du projet, les étudiants et l'horaire uniquement lorsque la soutenance est planifiée.
