# Procédure Jira Complète de A à Z — Projet SmartPFE

Ce guide détaille l'organisation complète du projet **SmartPFE** sous **Jira Software (Scrum)** sur le cycle de **12 semaines (6 Sprints de 2 semaines)**, ainsi que **3 méthodes pour pousser tous les tickets en une seule fois** sans les saisir manuellement un par un.

---

## Partie 1 : Oui, comment tout pousser sans écrire ticket par ticket ?

Il existe **3 méthodes officielles** dans Jira pour importer tout le backlog automatiquement :

### Méthode A (La plus rapide — 100 % native sans code) : Import CSV en masse
Un fichier prêt à importer est déjà généré dans ce projet : [jira_import_smartpfe.csv](file:///c:/Users/mekhf/OneDrive/Desktop/Projet_PFE/docs/jira_import_smartpfe.csv) (**7 Epics + 24 User Stories = 31 tickets**).

1. Connectez-vous à votre espace **Jira Cloud** (`https://votre-nom.atlassian.net`).
2. Créez d'abord un projet Scrum nommé **SmartPFE** (Clé recommandée : `SPFE`, modèle **Scrum — Team-managed** ou **Company-managed**).
3. Dans le menu de gauche du projet : **Issues (Tickets)** ➔ cliquez sur **`...` (en haut à droite)** ➔ **Import issues from CSV** *(ou en tant qu'Admin : **Paramètres ⚙️ ➔ Système ➔ Importation de système externe ➔ CSV**)*.
4. Importez le fichier `docs/jira_import_smartpfe.csv` (encodage `UTF-8`, séparateur `,`).
5. Associez les colonnes lors du *Field Mapping* :
   * `Issue Id` ➔ **Issue ID**
   * `Parent Id` ➔ **Parent ID** *(permet à Jira de lier automatiquement chaque Story à son Epic)*
   * `Issue Type` ➔ **Issue Type**
   * `Epic Name` ➔ **Epic Name** *(si projet Company-managed)*
   * `Summary` ➔ **Summary**
   * `Description` ➔ **Description**
   * `Priority` ➔ **Priority**
   * `Story Points` ➔ **Story point estimate / Story Points**
   * `Sprint` ➔ **Sprint**
   * `Labels` ➔ **Labels**
   * `Status` ➔ **Status**
6. Cliquez sur **Begin Import** : tous les Epics, User Stories, Sprints et priorités sont créés en **une seule opération** !

---

### Méthode B (Automatique par script REST API) : Script Python prêt à l'emploi
Si vous voulez automatiser l'envoi depuis votre terminal, utilisez [jira_bulk_push.py](file:///c:/Users/mekhf/OneDrive/Desktop/Projet_PFE/docs/jira_bulk_push.py).

1. Générez un Token API Atlassian sur : `https://id.atlassian.com/manage-profile/security/api-tokens`.
2. Exécutez dans PowerShell :
```powershell
$env:JIRA_URL = "https://votre-domaine.atlassian.net"
$env:JIRA_EMAIL = "votre.email@domaine.com"
$env:JIRA_API_TOKEN = "VOTRE_TOKEN_API"
$env:JIRA_PROJECT_KEY = "SPFE"

# Vérifier à blanc d'abord :
C:\Users\mekhf\AppData\Local\Programs\Python\Python312\python.exe docs\jira_bulk_push.py --dry-run

# Pusher réellement tous les tickets vers Jira :
C:\Users\mekhf\AppData\Local\Programs\Python\Python312\python.exe docs\jira_bulk_push.py
```

---

### Méthode C (Liaison automatique GitHub ↔ Jira via Smart Commits)
Pour que vos commits Git fassent avancer automatiquement les tickets Jira :
1. Dans Jira : **Apps ➔ Explore more apps ➔ GitHub for Jira** (gratuit, officiel Atlassian).
2. Connectez votre dépôt GitHub `SmartPFE`.
3. Nommez vos commits et branches avec la clé Jira :
   * Branche : `feature/SPFE-15-espace-groupe-encadrant`
   * Commit : `SPFE-15 #comment Ajout messagerie et versions code #time 3h #done`
   Jira attache automatiquement le commit, la Pull Request et passe le ticket en **Done** !

---

## Partie 2 : Procédure Jira de A à Z pour SmartPFE

### Étape A — Configuration Initiale du Projet Jira
1. **Création du Projet :**
   * Nom : `SmartPFE — Gestion des PFE & Soutenances`
   * Clé : `SPFE`
   * Type : **Scrum** (avec gestion des Sprints, Epics, Backlog et Vélocité).
2. **Colonnes du Tableau (Workflow) :**
   * `À FAIRE (To Do)` ➔ `EN COURS (In Progress)` ➔ `EN REVUE / TEST (In Review)` ➔ `TERMINÉ (Done)`.
3. **Règles d'Estimation :**
   * Activez les **Story Points** (suite de Fibonacci : 1, 2, 3, 5, 8, 13) dans *Board Settings ➔ Estimation*.

---

### Étape B — Structure Complète du Backlog (7 Epics & 6 Sprints — 12 Semaines)

| Sprint (2 sem.) | Epic Associé | Tickets / User Stories Clés | Points |
|---|---|---|---|
| **Sprint 1 (Sem. 1–2)** | **EPIC-1 : Auth, Profils & RBAC** | User/AccountStatus & JWT Bcrypt, Inscription Étudiant (+ filière `'Autre'`), Inscription Prof & validation Admin, Isolation stricte RBAC (R5) | 18 |
| **Sprint 2 (Sem. 3–4)** | **EPIC-2 : Groupes & Similarité (R10)** | Constitution des binômes (R1), Affectation encadrant & plafond 5 groupes (R4), Moteur NLP anti-doublon (50% / 85% R10), Propositions & Sujets partagés (R6) | 23 |
| **Sprint 3 (Sem. 5–6)** | **EPIC-3 : Suivi Projet & 3 Jalons** | Tableau Kanban collaboratif, Dépôt Git & Journal de bord, 3 Livrables PDF + revue R6, Espace Groupe Encadrant (Messages liés aux versions & avancement), Verrou Quitus (R7) | 29 |
| **Sprint 4 (Sem. 7–8)** | **EPIC-4 : Assiduité & Notation PFE** | Justificatifs confidentiels étudiant (R13), Pointage & validation justificatifs encadrant + alerte ≥ 3 absences, Grille de notation PFE filtrable (Nom, Filière, Code Projet) | 18 |
| **Sprint 5 (Sem. 9–10)** | **EPIC-5 : Scheduler Zéro-Conflit & PDF** + **EPIC-6 : Portail & 3D WebGL** | Gestion Salles & Demandes, Solveur Zéro-Conflit (R8, R9, R11), Délibération & PV ReportLab, Portail Public (2 scènes 3D, Cookies, About, Contact), Salle 3D conditionnée | 42 |
| **Sprint 6 (Sem. 11–12)** | **EPIC-7 : Audit, QA & Livraison** | Dashboard Admin & Audit Trail légal (R12), Tests Pytest & `tsc --noEmit`, Seed 6 groupes (2 pour Pr. Alami), Diagrammes PlantUML, Cahier des Charges & Scripts 1-Clic | 13 |

---

### Étape C — Rituels Scrum sur chaque Sprint
1. **Sprint Planning (Début de Sprint) :**
   * Déplacez les Stories de l'Epic ciblé depuis le *Backlog* vers le Sprint actif.
   * Découpez si nécessaire chaque Story en **Sub-tasks** (`[Back]`, `[Front]`, `[Test]`).
   * Cliquez sur **Start Sprint** (durée : *2 semaines*, objectif clair).
2. **Suivi Quotidien & Burndown Chart :**
   * Déplacez les cartes entre *To Do ➔ In Progress ➔ In Review ➔ Done*.
   * Consultez **Reports ➔ Burndown Chart** pour vérifier l'avancement par rapport aux Story Points.
3. **Sprint Review & Rétrospective (Fin de Sprint) :**
   * Démontrez les fonctionnalités livrées (ex: démo du moteur zéro-conflit ou de la scène 3D).
   * Cliquez sur **Complete Sprint** : Jira archive les tickets *Done* et calcule la **Vélocité**.

---

### Étape D — Définition of Done (DoD) du Projet SmartPFE
Un ticket Jira passe en **Done** uniquement si :
1. Code commité sur GitHub avec la clé `[SPFE-XX]`.
2. Contrôle TypeScript (`tsc --noEmit`) et build Vite sans erreur côté Frontend.
3. Règles métier associées vérifiées (`R1` à `R13`) et journalisation Audit Trail (`R12`) active côté Backend.
4. Test fonctionnel validé avec le jeu d'essai universitaire.
