# Phase 6 — Livrable 1 : Suivi des Tickets Jira, Bugs, Risques & Dépendances

Tous les fichiers d'automatisation et de suivi Jira Scrum se trouvent dans [`docs/Jira/`](../Jira/) :
* [`docs/Jira/jira_smartpfe_spec.json`](../Jira/jira_smartpfe_spec.json) : Spécification complète (4 Sprints S5-S12, 16 Epics, 63 Stories/Tasks/Spikes/Bugs, 20 Sous-tâches, 7 Dépendances `Blocks`).
* [`docs/Jira/jira_bulk_push.py`](../Jira/jira_bulk_push.py) : Script Python de synchronisation vers Jira Cloud.
* [`docs/Jira/JIRA_SCRUM_GUIDE_COMPLET.md`](../Jira/JIRA_SCRUM_GUIDE_COMPLET.md) : DoD, DoR, colonnes WIP du Board, cérémonies et checklist 15/15.

---

## Règles de Suivi en Maintenance
1. Chaque anomalie signalée est créée en type **Bug** avec étapes de reproduction, sévérité (`bug-critique` le cas échéant) et lien vers la User Story concernée.
2. Les risques projet (ex. indisponibilité de salle/jury, retard sur un jalon) portent le label **`risque`** avec probabilité, impact et plan de mitigation.
3. Les blocages techniques sont matérialisés par des liens **`bloque / est bloqué par`** (`Blocks`).
4. Chaque correction est développée sur une branche `feature/SPFE-<ID>-fix` ou `fix/SPFE-<ID>-...` et citée dans le commit.
