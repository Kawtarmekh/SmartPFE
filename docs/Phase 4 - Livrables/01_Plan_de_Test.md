# Phase 4 — Livrable 1 : Plan de Test (Stratégie QA)

* **Responsable QA / DevOps :** Imane Hassani
* **Objectif :** Garantir la conformité fonctionnelle des 13 règles métier (R1 à R13), la sécurité RBAC et la compilation sans erreur avant mise en production / soutenance.

---

## 1. Niveaux de Test Retenus
1. **Tests Unitaires & Algorithmes (Pytest) :** Validation isolée du moteur de similarité R10 (`similarity_service.py`) et du solveur de planification (`ZeroConflictScheduler`).
2. **Tests d'Intégration API (FastAPI `TestClient` + SQLite isolée `test_smartpfe.db`) :** Vérification des codes HTTP (`200`, `400`, `403`, `404`), du cloisonnement des groupes (R5) et des contraintes relationnelles.
3. **Analyse Statique & Compilation Frontend (`tsc --noEmit` & `vite build`) :** Validation de tous les types TypeScript et du bundle de production.
4. **Tests de Recette Fonctionnelle (Bout en Bout) :** Parcours complets sur le navigateur (`http://localhost:3000`) et Swagger (`http://127.0.0.1:8000/docs`) pour chaque rôle (Visiteur, Étudiant, Encadrant, Jury, Admin).

## 2. Environnement et Commandes d'Exécution
* **Configuration :** `pytest.ini` (`pythonpath = backend`, `testpaths = backend/tests`).
* **Lancement Backend :** `python -m pytest backend/tests/test_smartpfe.py -v`
* **Lancement Frontend :** `npm --prefix frontend run typecheck` et `npm --prefix frontend run build`

## 3. Critères d'Acceptation (Go / No-Go Soutenance)
* 100 % des tests automatisés Pytest au vert (`PASSED`).
* 0 erreur TypeScript et build Vite sans échec.
* Aucun bug critique bloquant ouvert (`bug-critique`).
