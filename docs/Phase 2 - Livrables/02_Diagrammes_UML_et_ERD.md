# Phase 2 — Livrable 2 : Dossier des Diagrammes UML, ERD, Gantt & PERT

Tous les codes sources PlantUML (`.puml`) et leurs images haute définition (`.png`) sont rangés dans `docs/diagrams/` et regroupés dans le recueil imprimable :  
📄 **[`docs/SmartPFE_Tous_Les_Diagrammes_UML.pdf`](../SmartPFE_Tous_Les_Diagrammes_UML.pdf)**

---

## 1. Diagrammes Cas d'Utilisation
* **Vue Globale :** [`use_cases.puml`](../diagrams/use_cases.puml) · [Image](../diagrams/images/use_cases.png)
* **Espace Visiteur & Étudiant :** [`use_cases_etudiant.puml`](../diagrams/use_cases_etudiant.puml) · [Image](../diagrams/images/use_cases_etudiant.png)
* **Espace Encadrant & Membre du Jury :** [`use_cases_encadrant_jury.puml`](../diagrams/use_cases_encadrant_jury.puml) · [Image](../diagrams/images/use_cases_encadrant_jury.png)
* **Espace Administrateur :** [`use_cases_admin.puml`](../diagrams/use_cases_admin.puml) · [Image](../diagrams/images/use_cases_admin.png)

## 2. Conception Statique & Base de Données (Classes, ERD, Architecture, Déploiement)
* **Diagramme de Classes (19 entités & 13 énumérations) :** [`class_diagram.puml`](../diagrams/class_diagram.puml) · [Image](../diagrams/images/class_diagram.png)
* **Diagramme Entité-Association (ERD — 19 tables SQLite PK/FK) :** [`erd_diagram.puml`](../diagrams/erd_diagram.puml) · [Image](../diagrams/images/erd_diagram.png)
* **Diagramme de Paquetages & Composants :** [`package_architecture_diagram.puml`](../diagrams/package_architecture_diagram.puml) · [Image](../diagrams/images/package_architecture_diagram.png)
* **Diagramme de Déploiement Physique :** [`deployment_diagram.puml`](../diagrams/deployment_diagram.puml) · [Image](../diagrams/images/deployment_diagram.png)

## 3. Conception Dynamique (États, Activité & Séquences)
* **Diagramme d'États-Transitions :** [`state_diagram.puml`](../diagrams/state_diagram.puml) · [Image](../diagrams/images/state_diagram.png)
* **Diagramme d'Activité (Cycle de vie PFE) :** [`activity_lifecycle.puml`](../diagrams/activity_lifecycle.puml) · [Image](../diagrams/images/activity_lifecycle.png)
* **Séquence Auth, Validation Admin, JWT & RBAC :** [`sequence_auth.puml`](../diagrams/sequence_auth.puml) · [Image](../diagrams/images/sequence_auth.png)
* **Séquence Groupes (R1/R3/R4) & Absentéisme (R13) :** [`sequence_groups_attendance.puml`](../diagrams/sequence_groups_attendance.puml) · [Image](../diagrams/images/sequence_groups_attendance.png)
* **Séquence Propositions, Similarité R10 & Décision R6 :** [`sequence_proposal_similarity.puml`](../diagrams/sequence_proposal_similarity.puml) · [Image](../diagrams/images/sequence_proposal_similarity.png)
* **Séquence Livrables 3 Jalons & Quitus R7 :** [`sequence_deliverable_quitus.puml`](../diagrams/sequence_deliverable_quitus.puml) · [Image](../diagrams/images/sequence_deliverable_quitus.png)
* **Séquence Solveur Zéro-Conflit, Délibération & PV PDF :** [`sequence_scheduler_defense.puml`](../diagrams/sequence_scheduler_defense.puml) · [Image](../diagrams/images/sequence_scheduler_defense.png)

## 4. Planification Projet (Gantt & PERT sur 12 Semaines)
* **Diagramme de Gantt :** [`gantt_diagram.puml`](../diagrams/gantt_diagram.puml) · [Image](../diagrams/images/gantt_diagram.png)
* **Réseau PERT & Chemin Critique :** [`pert_diagram.puml`](../diagrams/pert_diagram.puml) · [Image](../diagrams/images/pert_diagram.png)
