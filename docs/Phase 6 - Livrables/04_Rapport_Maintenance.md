# Phase 6 — Livrable 4 : Rapport de Maintenance

* **Période :** Cycle de finalisation & préparation soutenance (v2.2)
* **Responsables :** Kawtar Mekhfioui · Afaf Amghar · Imane Hassani

---

## 1. Maintenance Corrective Effectuée
* **Découverte des tests Pytest depuis la racine :** Ajout de `pytest.ini` pour garantir que `python -m pytest` résolve correctement le package `backend/app`.
* **Typage Vite/CSS dans VS Code :** Ajout de `frontend/src/vite-env.d.ts` pour éliminer le faux positif sur l'import CSS dans `main.tsx`.
* **Confort développeur VS Code :** Mise à jour de `.vscode/settings.json` (`js/ts.tsdk.path` et filtrage Ruff) sans modifier la logique métier.

## 2. Maintenance Évolutive Effectuée
* Enrichissement du portail public (double scène 3D Three.js, Cookies CNDP, About/Contact), option filière `Autre`, Espace Groupe Encadrant 4 onglets et Grille d'évaluation filtrable.
* Alignement complet des 17 diagrammes PlantUML (`docs/diagrams/*.puml` + PNG) sur les entités et endpoints réels.
* Ajout de commentaires pédagogiques en français dans les fichiers clés Backend et Frontend.

## 3. Maintenance Préventive Recommandée (Post-Soutenance / v2.x)
* Migrer les quelques anciens `class Config` Pydantic vers `ConfigDict` (`from_attributes=True`) et `datetime.utcnow()` vers `datetime.now(timezone.utc)`.
* Configurer le pipeline GitHub Actions (`.github/workflows/ci.yml`) pour exécuter automatiquement `pytest` et `tsc --noEmit` à chaque `push`.
* Activer la base **PostgreSQL** et le serveur **SMTP** réel pour les notifications e-mail prévues en `v2.0`.
