# Guide Complet Scrum & Jira — SmartPFE (Checklist 15/15)

Ce document complète l'import automatique effectué par [`docs/jira_bulk_push.py`](jira_bulk_push.py) à partir de [`docs/jira_smartpfe_spec.json`](jira_smartpfe_spec.json).

---

## 1. Ce qui est automatisé par `python docs/jira_bulk_push.py --reset-all`
- **4 Sprints (12 semaines)** avec Sprint Goals :
  - `Sprint 0 (S5-S6)` : Infrastructure FastAPI, React, Git, DB, CI de base, Spikes 3D & Solveur, socle Comptes.
  - `Sprint 1 (S7-S8)` : Comptes/RBAC, Groupes, Affectation encadrants, Notifications in-app, Bug RBAC.
  - `Sprint 2 (S9-S10)` : Propositions de sujets, Similarité R10 & arbitrage, Suivi (Kanban, code, 3 jalons, revue, messagerie, calendrier), Quitus R7, Pipeline CI.
  - `Sprint 3 (S11-S12)` : Planification zéro-conflit, Demandes de salles, Amphithéâtre 3D, PV & Notes, Dossier académique (lecture seule), Accueil public, Admin & Audit, Recette, Risques & Manuels.
- **Product Backlog (v2.0)** : Notifications e-mail SMTP et rappels automatiques d'échéances placés dans le Backlog hors sprints.
- **16 Epics** complets conformes au cahier des charges.
- **User Stories** au format `En tant que … je veux … afin de …`, avec **Critères d'acceptation**, **Story Points Fibonacci** (1 à 8), **Priorités**, **Sous-tâches**, **Tasks**, **Spikes**, **Bugs**, **Risques** et **Liens `Blocks` / `Relates`**.
- **Versions** : `v1.0 (MVP)` et `v2.0 (Ameliorations)`.
- **Labels** : `MVP`, `bug-critique`, `dette-technique`, `documentation`, `risque`, `spike` + labels composants (`Frontend`, `Backend`, `Base-de-donnees`, `DevOps`, `3D`, `Securite`).

---

## 2. Les 5 réglages rapides dans l'interface Jira (5 minutes)

### A. Activer les types `Bug` et `Spike` + Composants (avant ou après import)
1. Menu gauche sur `Smart_PFE` → **Paramètres du projet** → **Types de tickets**.
2. Cliquez sur **`+ Ajouter un type de ticket`** : ajoutez **Bug** et **Spike** *(icône loupe/recherche)* si absents.  
   *(Si vous les ajoutez AVANT de lancer `--reset-all`, le script créera nativement les tickets avec les types `Bug` et `Spike` !)*
3. Dans **Paramètres du projet → Détails**, renseignez dans la description le **Product Goal** :  
   > *Centraliser et automatiser le cycle de vie complet des PFE universitaires (binômes, propositions et similarité R10, suivi collaboratif, quitus R7, planification zéro-conflit R8/R9/R11, PV PDF et amphithéâtre 3D) avec qualité DevOps et traçabilité totale.*

### B. Inviter les membres & attribuer les rôles
1. Dans **Paramètres du projet → Accès**, invitez **Afaf Amghar** (Product Owner) et **Imane Hassani** (QA / DevOps), avec **Kawtar Mekhfioui** (Scrum Master / Administrateur).
2. Si vous les invitez AVANT de lancer `--reset-all`, le script assigne automatiquement chaque ticket selon son rôle (`Scrum Master` → Kawtar, `Product Owner` → Afaf, `QA / DevOps` → Imane).

### C. Configurer le Board Scrum (5 colonnes + limites WIP + Filtres)
1. Ouvrez l'onglet **Tableau** → cliquez sur **`...` (en haut à droite)** → **Configurer le tableau** → **Colonnes et statuts**.
2. Créez exactement ces **5 colonnes** avec limites **WIP (Work In Progress)** :
   - **À faire** (WIP : sans limite)
   - **En cours** (WIP max : **4**)
   - **En revue (code review)** (WIP max : **3**)
   - **En test (QA)** (WIP max : **3**)
   - **Terminé**
3. Activez les **Filtres rapides** : *Assigné (Personne)*, *Epic*, *Étiquettes/Composants*.
4. Pour tout ticket bloqué : clic droit / menu **`...` → Ajouter un indicateur (Flag)** et liez le ticket bloquant via **Lier un ticket → est bloqué par**.

### D. Lier GitHub (`Kawtarmekh/SmartPFE`)
1. **Apps → Explorer plus d'apps → `GitHub for Jira`** → connectez **`Kawtarmekh/SmartPFE`**.
2. Utilisez toujours les clés Jira dans vos branches et commits :
   - Branche : `feature/SPFE-12-login`
   - Commit : `SPFE-12 Ajout authentification JWT et redirection RBAC`
   - Relecture obligatoire par un coéquipier avant de fusionner la Pull Request.

### E. Rapports à capturer pour le compte rendu
Ouvrez **Rapports** (barre latérale gauche — activez la fonctionnalité *Rapports* dans **Paramètres du projet → Fonctionnalités** si masquée) :
- **Burndown Chart** (reste à faire dans chaque sprint)
- **Velocity Chart** (vélocité suivie par Imane QA)
- **Sprint Report** & **Diagramme de flux cumulé (CFD)**
- **Chronologie / Timeline** (les 16 Epics alignés sur les 12 semaines avec Gantt/PERT)

---

## 3. Règles d'équipe : DoD, DoR & Cérémonies Scrum

### Definition of Ready (DoR)
Une User Story n'entre dans un Sprint que si :
- Elle suit le format *« En tant que… je veux… afin de… »*.
- Elle contient des **critères d'acceptation** vérifiables.
- Elle est estimée en **Story Points** (Fibonacci ≤ 8 pts) et **priorisée**.
- Elle est rattachée à un **Epic** et ne possède aucun blocage non résolu.

### Definition of Done (DoD)
Un ticket passe en **Terminé** uniquement si :
- Code poussé sur une branche `feature/SPFE-XX-...` et **Pull Request relue** par au moins 1 coéquipier.
- **0 erreur TypeScript** (`npm run typecheck`) et **build Vite** réussi.
- **Tests Pytest verts** (`python -m pytest backend/tests/test_smartpfe.py -v`), **0 conflit de planning**.
- Temps de réponse API **< 2 s**, code fusionné sur `main` et ticket clos dans Jira.

### Cérémonies Scrum (modèle de compte rendu)
- **Sprint Planning (début de sprint, 1 h) :** validation du *Sprint Goal*, sélection des Stories depuis le Backlog priorisé, vérification de la capacité d'équipe (Kawtar, Afaf, Imane).
- **Daily Scrum (15 min) :** tour du Board de droite à gauche (En test → En revue → En cours → À faire), identification des blocages (Flags).
- **Sprint Review (fin de sprint, 45 min) :** démonstration en direct de l'application qui tourne (`:3000` + `:8000/docs`), validation ou retours du Product Owner (Afaf).
- **Sprint Retrospective (30 min) :** *Ce qui a bien fonctionné* / *Ce qu'on améliore* / *Actions concrètes pour le sprint suivant*.
