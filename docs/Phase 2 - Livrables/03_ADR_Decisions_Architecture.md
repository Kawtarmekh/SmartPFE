# Phase 2 — Livrable 3 : Registre des Décisions d'Architecture (ADR)

Ce document trace les choix techniques structurants de **SmartPFE v2.2** et leurs justifications.

---

## ADR-01 : Backend FastAPI (Python 3.12) vs Django / Express
* **Statut :** Accepté
* **Contexte :** Besoin d'une API REST rapide, fortement typée et documentée automatiquement (Swagger) pour intégrer un solveur combinatoire, du traitement NLP (similarité R10) et de la génération PDF.
* **Décision :** Choisir **FastAPI + Pydantic v2 + SQLAlchemy 2**.
* **Conséquences :** Validation automatique des contrats JSON, documentation `/docs` native pour les tests, et compatibilité directe avec Pytest `TestClient` et ReportLab.

## ADR-02 : Frontend React 18 + TypeScript + Vite + Tailwind CSS
* **Statut :** Accepté
* **Contexte :** Application riche multi-rôles (Étudiant, Encadrant, Admin) intégrant tableaux Kanban, graphiques KPIs et scènes 3D WebGL.
* **Décision :** **React 18 + TypeScript (`strict: true`) + Vite + Tailwind CSS**.
* **Conséquences :** Détection des erreurs de types dès la compilation (`tsc --noEmit`), démarrage instantané en développement (`:3000`) et design épuré maintenable.

## ADR-03 : Base SQLite locale avec ORM SQLAlchemy 2
* **Statut :** Accepté
* **Contexte :** Le projet doit pouvoir être lancé en 1 clic sur n'importe quel poste de démonstration/jury sans installer de serveur de base externe.
* **Décision :** Utiliser **SQLAlchemy 2** sur **SQLite (`smartpfe.db`)**, avec schéma 100% portable vers **PostgreSQL** en production.
* **Conséquences :** Zéro configuration pour la soutenance et isolation facile via `test_smartpfe.db` pour Pytest.

## ADR-04 : Authentification JWT (HS256) + Bcrypt + Isolation RBAC R5
* **Statut :** Accepté
* **Décision :** Mots de passe hachés avec Bcrypt natif, tokens JWT signés HS256, et vérifications systématiques côté serveur (`require_role`, `verify_student_group_access`).
* **Conséquences :** Aucun étudiant ne peut contourner l'interface pour accéder à un groupe tiers (`HTTP 403`).

## ADR-05 : Moteur Zéro-Conflit dédié (`ZeroConflictScheduler`)
* **Statut :** Accepté
* **Décision :** Centraliser l'ordonnancement automatique ET la validation des saisies manuelles dans une seule classe Python (`scheduler_engine.py`), doublée d'une contrainte SQL `UniqueConstraint('room_id', 'date', 'start_time')`.
* **Conséquences :** Garantie mathématique et transactionnelle du respect des règles R7, R8, R9 et R11.

## ADR-06 : Jumeau Numérique WebGL Natif Three.js (sans moteur externe lourd)
* **Statut :** Accepté
* **Décision :** Intégrer **Three.js + OrbitControls** directement dans React (`ThreeAmphitheater.tsx`, `Hero3DVisual.tsx`, `Workflow3DVisual.tsx`) avec conditionnement strict d'accès au jour J (`Room3DPage.tsx`).
* **Conséquences :** Aucune dépendance externe lourde, rendu fluide directement dans le navigateur.
