# Phase 5 — Livrable 3 : Manuel Utilisateur

---

## 1. Comptes de Démonstration Pré-configurés (`seed_data.py`)
* **Administrateur :** `admin@smartpfe.ma` / `Admin123!`
* **Encadrant :** `prof.alami@smartpfe.ma` / `Password123!`
* **Étudiantes (Groupe G1) :** `kawtar.mekhfioui@smartpfe.ma`, `afaf.amghar@smartpfe.ma`, `imane.hassani@smartpfe.ma` / `Password123!`

---

## 2. Parcours par Rôle

### A. Visiteur & Étudiant
1. Consultez la page d'accueil (`/`) et les 2 démos 3D ; cliquez sur **S'inscrire** (`/register`) pour créer un compte (choisissez votre filière ou `Autre`).
2. Après validation par l'admin, connectez-vous (`/login`) pour accéder à `/student`.
3. Dans **Mon Groupe** et **Mon Projet**, proposez un sujet, échangez avec votre encadrant, gérez vos tâches **Kanban**, publiez vos versions GitHub, remplissez votre journal hebdomadaire et déposez vos **3 livrables PDF** (`Cadrage`, `Intermédiaire`, `Final`).
4. Suivez vos absences/justificatifs dans **Assiduité** et, dès que votre Quitus (R7) est accordé et votre soutenance planifiée, téléchargez votre **convocation PDF** et visitez l'**Amphithéâtre 3D**.

### B. Encadrant & Membre du Jury
1. Accédez à `/supervisor/groups` et ouvrez un groupe dans **Espace Groupe** (4 onglets : Messagerie liée aux versions, Avancement Kanban, Livrables/Quitus, Notation/Assiduité).
2. Validez ou refusez (avec motif obligatoire R6) les sujets et livrables, accordez le **Quitus**, pointez les présences et notez chaque étudiant dans **Évaluations** (filtres Nom, Filière, Code).
3. Demandez une salle dans `/supervisor/room-requests` et saisissez la note finale du jury (25/45/30) dans `/supervisor/defenses`.

### C. Administrateur
1. Validez les inscriptions dans `/admin/pending`, formez les groupes et affectez les encadrants dans `/admin/groups`.
2. Configurez les salles (`/admin/rooms`), lancez le **Solveur Zéro-Conflit** (`/admin/planner`), arbitrez les alertes et consultez le journal d'audit (`/admin/alerts`).
