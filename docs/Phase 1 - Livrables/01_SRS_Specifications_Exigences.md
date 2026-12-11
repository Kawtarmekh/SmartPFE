# Phase 1 — Livrable 1 : Spécification des Exigences Logicielles (SRS)

* **Projet :** SmartPFE v2.2 — Plateforme de Gestion des PFE & Planification Zéro-Conflit
* **Équipe :** Kawtar Mekhfioui (Scrum Master) · Afaf Amghar (Product Owner) · Imane Hassani (QA/DevOps)
* **Portée :** Cycle SDLC complet de 12 semaines (S1 à S12)

---

## 1. Objet et Vue d'Ensemble du Système
Le présent document (*Software Requirements Specification*) formalise l'ensemble des exigences fonctionnelles, règles métier (R1 à R13) et exigences non fonctionnelles de **SmartPFE**. L'objectif est d'unifier tout le cycle de vie des Projets de Fin d'Études — de l'inscription jusqu'à la délibération du jury, la visite 3D de la salle et la génération des procès-verbaux PDF — en garantissant l'absence absolue de conflit de planification.

---

## 2. Exigences Fonctionnelles par Module

### EF-1 : Comptes, Inscription & Contrôle d'Accès (RBAC)
* **EF-1.1** : Inscription étudiante avec choix de filière ou option dynamique **`Autre`** (champ texte libre) et consentement RGPD/CNDP.
* **EF-1.2** : Inscription enseignant (département, grade, spécialités).
* **EF-1.3** : Tout nouveau compte est créé au statut `PENDING` jusqu'à validation ou refus (`ACTIVE` / `DISABLED`) par l'administrateur.
* **EF-1.4** : Authentification par email + mot de passe haché Bcrypt générant un jeton JWT (HS256) et redirigeant selon le rôle (`STUDENT`, `SUPERVISOR`, `ADMIN`).
* **EF-1.5** : Cloisonnement strict (R5) : aucun étudiant ne peut lire ou modifier les données d'un autre groupe (`HTTP 403`).

### EF-2 : Constitution des Groupes & Affectation des Encadrants
* **EF-2.1** : Constitution des binômes/trinômes en garantissant l'unicité (R1 : 1 étudiant = 1 seul groupe actif).
* **EF-2.2** : Affectation d'un encadrant (éventuellement d'une autre filière — R3) tout en bloquant tout dépassement du quota maximal `max_groups = 5` (R4).
* **EF-2.3** : Possibilité pour un encadrant de signaler une indisponibilité ou un conflit d'encadrement afin de déclencher une réaffectation administrative.

### EF-3 : Propositions de Sujets & Détection de Similarité (R10)
* **EF-3.1** : Propositions soumises par l'encadrant ou par le groupe d'étudiants avec discussion privée préalable (R2).
* **EF-3.2** : Calcul automatique de similarité lexicale (titre 60% + mots-clés Jaccard 40%) avec alerte modérée dès 50% et blocage critique dès 85% sauf justification explicite (`difference_note` — R10).
* **EF-3.3** : Validation créant automatiquement l'espace Projet actif, ou refus avec motif obligatoire (R6).

### EF-4 : Suivi Collaboratif, Livrables 3 Jalons & Quitus (R7)
* **EF-4.1** : Tableau Kanban interactif (`À faire`, `En cours`, `Terminé`) avec validation encadrant des tâches proposées par les étudiants.
* **EF-4.2** : Suivi des versions de code (`CodeVersion` : tag + URL GitHub) et journal de bord hebdomadaire.
* **EF-4.3** : Dépôt PDF (≤ 20 Mo) versionné sur les 3 jalons obligatoires (`CADRAGE`, `INTERMEDIAIRE`, `FINAL`) et revue encadrant avec motif obligatoire en cas de refus/révision (R6).
* **EF-4.4** : Messagerie privée rattachée au projet ou à une version de code précise.
* **EF-4.5** : Délivrance ou révocation formelle du **Quitus** de soutenance (verrou obligatoire R7 avant toute planification).

### EF-5 : Assiduité Confidentielle (R13) & Évaluation Continue
* **EF-5.1** : Pointage présence/absence par l'encadrant avec notification critique automatique à partir de 3 absences non justifiées.
* **EF-5.2** : Dépôt confidentiel de justificatifs (PDF/JPG/PNG ≤ 5 Mo) par l'étudiant et validation/rejet par l'encadrant (R13).
* **EF-5.3** : Grille d'évaluation PFE filtrable par Nom/CNE, Filière, Code Projet et Titre permettant d'attribuer une note finale sur 20.

### EF-6 : Salles, Solveur Zéro-Conflit (R8-R11), 3D & PV PDF
* **EF-6.1** : Référentiel des salles (capacité, projecteur, visioconférence, sono) et traitement des demandes de créneaux.
* **EF-6.2** : Solveur automatique et ajustement manuel respectant R7 (Quitus), R8 (0 double salle/prof), R9 (plafond journalier/prof) et R11 (3 jurys distincts : Président, Rapporteur, Encadrant).
* **EF-6.3** : Amphithéâtre 3D Three.js conditionné : verrouillé avant planification, accessible avec salle/date/jury dès confirmation.
* **EF-6.4** : Délibération du jury selon la grille pondérée **Présentation 25% + Travail 45% + Rapport 30%**, mention officielle et génération PDF ReportLab (Convocation et PV).

### EF-7 : Portail Public, Administration & Audit Trail (R12)
* **EF-7.1** : Page d'accueil publique avec 2 scènes 3D WebGL, sections À propos, Contact, Utilisation et bannière Cookies CNDP.
* **EF-7.2** : Tableau de bord admin (KPIs, filières, mentions, taux de réussite), arbitrage des alertes et journal d'audit immuable (R12).

---

## 3. Exigences Non Fonctionnelles
* **Performance :** Temps de réponse API < 2 secondes sous charge nominale.
* **Sécurité :** Mots de passe Bcrypt (12 rounds), jetons JWT HS256, contrôle RBAC systématique côté backend.
* **Maintenabilité & Qualité :** Typage strict TypeScript (`tsc --noEmit`), tests automatisés Pytest, architecture modulaire routeurs/services.
* **Traçabilité :** Journalisation `AuditLog` de toutes les actions sensibles (R12) et intégration GitHub + Jira Scrum.
