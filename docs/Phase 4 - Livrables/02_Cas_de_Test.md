# Phase 4 — Livrable 2 : Cahier des Cas de Test

---

## 1. Cas de Test Automatisés (`backend/tests/test_smartpfe.py`)

| ID | Fonction de test | Règle | Scénario & Résultat attendu |
|---|---|---|---|
| **CT-AUTO-01** | `test_rbac_student_group_isolation` | **R1, R5** | L'étudiant du groupe 1 demande `GET /api/groups/2` -> **HTTP 403 (`Accès interdit`)**. Demande `GET /api/groups/1` -> **HTTP 200**. |
| **CT-AUTO-02** | `test_similarity_alert_trigger` | **R10** | Soumission d'un sujet identique à un sujet existant -> `score >= 0.85` et `severity == "block"`. |
| **CT-AUTO-03** | `test_zero_double_reservation_room` | **R8** | Tentative d'affecter une 2e soutenance dans la Salle 1 au même créneau (`2026-06-15 09:00`) -> `is_valid is False` et `"Conflit de salle"`. |
| **CT-AUTO-04** | `test_scheduler_zero_conflict_engine` | **R7, R8, R9, R11** | Exécution `schedule_all(...)` sur projets avec Quitus -> 0 double réservation salle et 3 professeurs distincts par jury. |

---

## 2. Cas de Test Fonctionnels Manuels (Recette)

| ID | Module | Action testée | Résultat attendu | Statut |
|---|---|---|---|---|
| **CT-MAN-01** | Inscription | Étudiant choisit filière `Autre` et saisit sa filière + RGPD | Compte créé en statut `PENDING`, bloqué au login avant validation | OK |
| **CT-MAN-02** | Admin Comptes | Admin approuve le compte dans `PendingAccountsPage` | Statut passe à `ACTIVE`, notification créée, connexion JWT autorisée | OK |
| **CT-MAN-03** | Charge R4 | Admin tente d'affecter un 6e groupe à un encadrant (`max=5`) | Blocage HTTP 400 avec message explicite plafond R4 | OK |
| **CT-MAN-04** | Refus R6 | Encadrant refuse un sujet ou livrable sans saisir de motif | Blocage HTTP 400 exigeant le motif obligatoire R6 | OK |
| **CT-MAN-05** | Livrables | Étudiant tente d'uploader un fichier `.docx` ou > 20 Mo | Blocage HTTP 400 : seul PDF <= 20 Mo accepté | OK |
| **CT-MAN-06** | Assiduité R13 | Encadrant marque 3 absences non justifiées à un étudiant | Alerte automatique générée ; justificatif <= 5 Mo accepté | OK |
| **CT-MAN-07** | Amphi 3D | Étudiant sans soutenance ouvre `/student/room-3d` | Page verrouillée (cadenas) ; déverrouillée après planification | OK |
| **CT-MAN-08** | Délibération & PV | Jury saisit `16` (Prés 25%), `15` (Trav 45%), `14` (Rapp 30%) | Note finale `14.95/20`, Mention `Bien`, PV PDF téléchargeable | OK |
