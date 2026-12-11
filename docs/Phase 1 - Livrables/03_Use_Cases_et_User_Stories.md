# Phase 1 — Livrable 3 : Cas d'Utilisation & User Stories (Product Backlog v1)

* **Diagrammes associés dans `docs/diagrams/` :**
  * Vue globale : [use_cases.png](../diagrams/images/use_cases.png) ([use_cases.puml](../diagrams/use_cases.puml))
  * Espace Visiteur & Étudiant : [use_cases_etudiant.png](../diagrams/images/use_cases_etudiant.png)
  * Espace Encadrant & Jury : [use_cases_encadrant_jury.png](../diagrams/images/use_cases_encadrant_jury.png)
  * Espace Administrateur : [use_cases_admin.png](../diagrams/images/use_cases_admin.png)

---

## 1. Synthèse des 16 Epics Scrum
1. **EPIC-01 :** Comptes, inscription et connexion
2. **EPIC-02 :** Groupes et affectation des encadrants
3. **EPIC-03 :** Sujets : propositions et validation
4. **EPIC-04 :** Suivi du projet : tâches, versions du code, livrables, revue, messagerie
5. **EPIC-05 :** Quitus
6. **EPIC-06 :** Planification des soutenances (moteur sans conflit)
7. **EPIC-07 :** Demandes de salles
8. **EPIC-08 :** Amphithéâtre 3D
9. **EPIC-09 :** PV et notes
10. **EPIC-10 :** Similarité des sujets, alertes et charge des jurys
11. **EPIC-11 :** Notifications
12. **EPIC-12 :** Dossier académique de l'étudiant (lecture seule)
13. **EPIC-13 :** Accueil public
14. **EPIC-14 :** Espace administrateur et statistiques
15. **EPIC-15 :** Infrastructure : CI/CD, déploiement, hébergement
16. **EPIC-16 :** Qualité : tests et recette

---

## 2. User Stories Détaillées par Module (Format Scrum + Critères d'Acceptation)

### Comptes, Inscription & RBAC (EPIC-01)
* **US-ACC-1 (3 pts, Must) :** *En tant qu'étudiant, je veux m'inscrire avec mon email, CNE et ma filière (ou 'Autre') afin de demander l'accès à SmartPFE.*  
  Critères : consentement RGPD, champ dynamique si `Autre`, compte créé en statut `PENDING`.
* **US-ACC-2 (3 pts, Must) :** *En tant qu'enseignant, je veux m'inscrire sur SmartPFE afin de pouvoir encadrer des groupes et participer aux jurys.*  
  Critères : saisie département/grade/spécialités, mise en file d'attente admin.
* **US-ACC-3 (5 pts, Must) :** *En tant qu'utilisateur actif, je veux me connecter par email/mot de passe JWT afin d'accéder à mon espace.*  
  Critères : vérification Bcrypt, blocage si statut `PENDING`/`DISABLED`, génération JWT HS256.
* **US-ACC-4 (5 pts, Must) :** *En tant qu'administrateur, je veux approuver ou refuser les comptes en attente afin de sécuriser la plateforme.*
* **US-ACC-5 (2 pts, Must) :** *En tant qu'utilisateur connecté, je veux être redirigé automatiquement selon mon rôle afin d'arriver sur le bon dashboard.*
* **US-ACC-6 (1 pt, Should) :** *En tant qu'utilisateur connecté, je veux me déconnecter en un clic afin de protéger ma session.*
* **US-ACC-7 (3 pts, Should) :** *En tant qu'utilisateur, je veux pouvoir réinitialiser mon mot de passe oublié afin de récupérer l'accès à mon compte.*

### Groupes & Affectation (EPIC-02)
* **US-GRP-1 (5 pts, Must) :** *En tant qu'étudiant ou administrateur, je veux former un groupe unique (R1) afin d'associer chaque étudiant à un seul PFE.*
* **US-GRP-2 (5 pts, Must) :** *En tant qu'administrateur, je veux affecter un encadrant sous plafond R4 (`max_groups = 5`) afin d'équilibrer la charge.*
* **US-GRP-3 (2 pts, Must) :** *En tant qu'encadrant ou étudiant, je veux être notifié lors de l'affectation afin de démarrer rapidement.*
* **US-GRP-4 (3 pts, Should) :** *En tant qu'administrateur ou encadrant, je veux signaler un conflit et changer d'encadrant (R3) afin d'assurer la continuité.*

### Sujets, Similarité & Alertes (EPIC-03 & EPIC-10)
* **US-SUJ-1 (3 pts) / US-SUJ-2 (3 pts) :** *En tant qu'encadrant / groupe, je veux proposer un sujet de PFE afin de lancer le cadrage.*
* **US-SUJ-3 (3 pts) :** *En tant que groupe et encadrant, je veux discuter en privé sur une proposition (R2) afin de l'affiner.*
* **US-SUJ-4 (5 pts, Must) :** *En tant qu'encadrant, je veux valider, demander des modifications ou refuser un sujet avec motif obligatoire (R6).*
* **US-ALT-1 (8 pts, Must) :** *En tant que système, je veux détecter la similarité (R10) pour alerter (>= 50%) ou bloquer (>= 85%) les doublons.*
* **US-ALT-2 (3 pts) & US-ALT-3 (3 pts) :** *Justifier la différence d'un sujet proche (`difference_note`) et permettre l'arbitrage administrateur.*
* **US-ALT-4 (3 pts) :** *Recevoir une alerte si un jury dépasse son plafond journalier (R9).*

### Suivi du Projet & Quitus (EPIC-04 & EPIC-05)
* **US-SUV-1 (3 pts) & US-SUV-2 (5 pts) :** *Créer/approuver des tâches et piloter l'avancement sur un tableau Kanban.*
* **US-SUV-3 (3 pts) :** *Enregistrer les versions du code (tag + URL GitHub).*
* **US-SUV-4 (5 pts), US-SUV-5 (3 pts), US-SUV-6 (3 pts) :** *Déposer les 3 jalons PDF (≤ 20 Mo), annoter et valider/refuser avec motif obligatoire (R6).*
* **US-SUV-7 (5 pts) & US-SUV-8 (3 pts) :** *Messagerie liée aux versions de code et calendrier des jalons/journal hebdomadaire.*
* **US-QUI-1 (3 pts) & US-QUI-2 (2 pts) :** *Accorder/retirer le Quitus (R7) et afficher son statut côté étudiant.*

### Soutenances, Salles, 3D & PV (EPIC-06, EPIC-07, EPIC-08, EPIC-09)
* **US-SOU-1 (8 pts) à US-SOU-5 (3 pts) :** *Lancer la planification auto zéro-conflit (R8/R9/R11), modifier à la main, détecter les conflits, générer convocation PDF et reporter avec motif.*
* **US-SAL-1 (3 pts) à US-SAL-4 (2 pts) :** *Demander une salle, approuver/refuser, consulter le calendrier d'occupation et annuler une réservation.*
* **US-3D-1 (8 pts) :** *Visiter l'amphithéâtre en 3D (Three.js) uniquement lorsque la soutenance est confirmée.*
* **US-PV-1 (5 pts), US-PV-2 (3 pts), US-PV-3 (5 pts) :** *Saisir les notes (25/45/30), calculer moyenne & mention, imprimer le PV officiel en PDF.*

### Notifications, Dossier, Accueil & Admin (EPIC-11 à EPIC-14)
* **US-NOTIF-1 (3 pts) / v2.0 US-NOTIF-2 & 3 :** *Cloche in-app temps réel (MVP), notifications e-mail et rappels automatiques (v2.0).*
* **US-DOS-1 (5 pts) :** *Consulter le dossier académique étudiant en lecture seule (absences R13, notes, parcours).*
* **US-ACCUEIL-1 (5 pts) :** *Portail public avec présentation, guide, cookies CNDP et 2 scènes 3D.*
* **US-ADM-1 (5 pts), US-ADM-2 (3 pts), US-ADM-3 (3 pts) :** *Dashboard KPIs, Audit Trail R12 et vue filtrée des PFE (réalisés, rejetés, reportés).*

*(La liste JSON complète avec identifiants et dépendances se trouve dans [`docs/Jira/jira_smartpfe_spec.json`](../Jira/jira_smartpfe_spec.json).)*
