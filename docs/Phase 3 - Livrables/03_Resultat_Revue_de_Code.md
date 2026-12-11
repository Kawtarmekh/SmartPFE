# Phase 3 — Livrable 3 : Résultat de Revue de Code

* **Relecteurs :** Kawtar Mekhfioui · Afaf Amghar · Imane Hassani
* **Périmètre analysé :** `backend/app/` (Python 3.12 / FastAPI) et `frontend/src/` (React 18 / TypeScript)

---

## 1. Points Vérifiés et Validés
1. **Sécurité & Isolation RBAC :**
   * Toutes les routes sensibles utilisent `Depends(require_role(...))` et `verify_student_group_access` / `verify_project_access`.
   * Mots de passe systématiquement hachés via Bcrypt (`get_password_hash` / `verify_password`) — aucun mot de passe en clair.
2. **Contraintes Base de Données & Transactions :**
   * Unicité groupe étudiant garantie au niveau SQL (`GroupMember.student_id unique=True`, R1).
   * Double réservation de salle bloquée par `UniqueConstraint('room_id', 'date', 'start_time')` (R8) et unicité jury par `UniqueConstraint('defense_id', 'professor_id')` (R11).
3. **Qualité TypeScript & Frontend :**
   * Mode `"strict": true` activé dans `tsconfig.json` + ajout de `frontend/src/vite-env.d.ts` pour la reconnaissance des imports `.css` et types Vite.
   * `npm run typecheck` (`tsc --noEmit`) : **0 erreur**.
4. **Lisibilité & Maintenance :**
   * Commentaires explicatifs en français ajoutés en tête et par section dans les 10 routeurs, services, utilitaires et composants/pages clés React afin de faciliter la compréhension par toute l'équipe.
   * Configuration VS Code (`.vscode/settings.json`, `pytest.ini`) ajoutée pour supprimer les avertissements stylistiques non bloquants sans altérer la logique métier.

## 2. Remarques Mineures Connues (Non Bloquantes)
* Avertissements de dépréciation Pydantic V1-style `class Config` dans `schemas.py` et `datetime.utcnow()` dans `models.py` : conservés sans risque fonctionnel, planifiés en nettoyage technique v2.1.
