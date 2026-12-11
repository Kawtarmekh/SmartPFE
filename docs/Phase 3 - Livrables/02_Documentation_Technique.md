# Phase 3 — Livrable 2 : Documentation Technique

📄 **Document visuel détaillé associé :** [`SmartPFE_Architecture_Hierarchie_Complete.pdf`](../SmartPFE_Architecture_Hierarchie_Complete.pdf)

---

## 1. API REST Backend (`backend/app/routers/`, préfixe `/api`)
| Routeur | Préfixe | Endpoints principaux |
|---|---|---|
| `auth.py` | `/api/auth` | `POST /register/student`, `POST /register/supervisor`, `POST /login`, `GET /me`, `/verify-email`, `/forgot-password`, `/reset-password` |
| `users.py` | `/api/users` | `GET /pending`, `PUT /{id}/status`, `GET /supervisors`, `GET /students/unassigned`, `GET /all` |
| `groups.py` | `/api/groups` | `POST /` (R1), `POST /{id}/assign-supervisor` (R4), `POST /{id}/report-conflict` (R3), `GET /my-group`, `GET /my-supervised-groups`, `GET /{id}` |
| `proposals.py` | `/api/groups/{gid}/proposals` | `GET /`, `POST /` (calcul R10), `PUT /{id}/status`, `POST /{id}/decision` (motif R6 + création `Project`) |
| `projects.py` | `/api/projects` | `GET /my-project`, `POST /{id}/quitus` (R7), CRUD `/{id}/tasks`, `/{id}/deliverables` + `/review` (R6), `/{id}/code-versions`, `/{id}/messages`, `/{id}/journal`, `/supervisor/student-evaluations`, `/supervisor/group-workspace/{gid}`, `/supervisor/grade-student/{sid}` |
| `attendances.py` | `/api/attendances` | `GET /my-records`, `GET /student/{id}`, `POST /{id}/justification`, `GET /supervisor/all`, `POST /mark`, `PUT /{id}/review-justification` |
| `rooms.py` | `/api/rooms` | `GET /`, `POST /`, `GET /{id}` |
| `defenses.py` | `/api/defenses` | `POST/GET /room-requests`, `/room-requests/{id}/decision`, `POST /auto-schedule`, `POST /manual-schedule`, `GET /my-defense`, `GET /my-jury-sessions`, `POST /{id}/grade`, `GET /{id}/convocation-pdf`, `GET /{id}/pv-pdf` |
| `notifications.py` | `/api/notifications` | `GET /`, `PUT /{id}/read`, `PUT /mark-all-read` |
| `admin.py` | `/api/admin` | `GET /metrics`, `GET /alerts`, `PUT /alerts/{id}/resolve`, `GET /audit-logs` |

## 2. Services Métier & Sécurité (`services/` & `utils/`)
* **`similarity_service.py` :** `normalize_text()`, `extract_keywords()`, `compute_similarity()` (60% titre + 40% Jaccard), `check_proposal_similarity()` (alerte >= 50%, blocage >= 85%).
* **`scheduler_engine.py` (`ZeroConflictScheduler`) :** sélectionne uniquement `quitus_granted=True` (R7), interdit tout chevauchement salle/prof (R8), contrôle `max_defenses_per_day` (R9) et garantit 3 jurys distincts `PRESIDENT`, `RAPPORTEUR`, `SUPERVISOR` (R11).
* **`pdf_service.py` :** `generate_convocation_pdf()` et `generate_pv_pdf()` via ReportLab (grille 25% / 45% / 30% + mention).
* **`audit_service.py` :** `log_action()` (Audit Trail R12) et `create_notification()`.
* **`rbac.py` & `security.py` :** Bcrypt (12 rounds), JWT HS256, `require_role()`, `verify_student_group_access()`.
