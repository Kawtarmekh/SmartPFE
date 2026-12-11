# Phase 3 — Livrable 1 : Code Source Versionné (Git & GitHub)

* **Dépôt distant :** `https://github.com/Kawtarmekh/SmartPFE.git`
* **Branche principale :** `main`

---

## 1. Convention de Versionnement & Traçabilité Jira
* **Branches de développement :** `feature/SPFE-<ID>-<nom-court>` (ex. `feature/SPFE-12-login`).
* **Messages de commit :** toujours préfixés par la clé du ticket Jira (ex. `SPFE-1 Init SmartPFE`, `SPFE-30 Ajout commentaires et documentation`).
* **Fichiers exclus (`.gitignore`) :** `node_modules/`, `frontend/dist/`, `__pycache__/`, `.pytest_cache/`, `*.db`, `backend/uploads/`, `.vscode/`, `*.log`.

## 2. Arborescence du Code Source
* **`backend/app/` :** API FastAPI modulaire (10 routeurs, 4 services métier, 2 utilitaires sécurité/RBAC, 19 tables SQLAlchemy).
* **`backend/tests/` :** Tests automatisés Pytest (`test_smartpfe.py`) + configuration racine (`pytest.ini`).
* **`backend/seed_data.py` :** Jeu de données réaliste (6 groupes, 2 pour Pr. Alami, salles, livrables, soutenances).
* **`frontend/src/` :** Application React 18 + TypeScript + Tailwind CSS + Three.js (10 composants, 26 pages classées par rôle, `AuthContext.tsx`, `api.ts`).
* **`run_smartpfe.bat` & `run_smartpfe.ps1` :** Scripts de démarrage automatique en un clic.
