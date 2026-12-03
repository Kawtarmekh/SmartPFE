# CAHIER DES CHARGES FONCTIONNEL ET TECHNIQUE
## Système Universitaire de Gestion des PFE et de Planification Automatique des Soutenances — SmartPFE

* **Version :** 2.2 (Proposition de mise à jour du cahier des charges)
* **Équipe de réalisation :** Kawtar Mekhfioui · Afaf Amghar · Imane Hassani
* **Cadre du projet :** Projet fil rouge SDLC — Cycle de 12 semaines
* **Date de référence :** Année Académique 2025 – 2026

---

## 1. Contexte et Problématique du Projet

### 1.1 Contexte Général
Dans la majorité des établissements universitaires et écoles d'ingénieurs (ENSA, FST, EST, Facultés des Sciences), la gestion des Projets de Fin d'Études (PFE) souffre d'un manque de centralisation criant :
- Les échanges entre étudiants et encadrants sont dispersés à travers des chaînes de courriels informelles et des messageries instantanées.
- Le suivi des versions des rapports et codes sources est désordonné.
- La planification des soutenances est historiquement gérée sur des classeurs Excel, menant inévitablement à des erreurs critiques : double réservation de salles, professeurs affectés simultanément à deux jurys différents, dépassement de la charge maximale journalière des enseignants.

### 1.2 Objectif de SmartPFE
**SmartPFE** a pour objectif de remplacer ces outils dispersés par une **plateforme web unifiée, collaborative et intelligente**.
Le principe fondamental de SmartPFE v2.2 est que **l'application n'attribue pas les sujets automatiquement** : les décisions humaines restent souveraines (l'encadrant et les étudiants échangent dans un espace privé, puis l'encadrant tranche), tandis que le système garantit l'intégrité, le suivi rigoureux en 3 jalons, le verrou obligatoire du **Quitus**, et l'optimisation mathématique sans conflit des soutenances.

---

## 2. Les Acteurs et la Matrice des Droits (RBAC)

L'accès à l'application repose sur un contrôle d'accès fondé sur les rôles (RBAC) validé côté serveur à chaque requête.

| Acteur | Rôle dans le cycle de vie | Périmètre de visibilité et d'action |
|---|---|---|
| **Visiteur (Public)** | Découvre la plateforme | Consultation du portail public (accueil, actualités, présentation, mentions légales, RGPD). Inscription en tant qu'étudiant ou enseignant. |
| **Étudiant** | Membre d'un groupe PFE | Accès strictement restreint à son propre groupe, son encadrant, son projet, ses livrables, son Kanban, sa messagerie, sa soutenance et la salle 3D. **Ne voit jamais les autres groupes**. |
| **Encadrant (Professeur)** | Dirige un ou plusieurs groupes | Espace de ses groupes, dépôt de propositions, validation souveraine des sujets, évaluation des livrables (Validé / Refusé avec motif / À corriger), attribution du Quitus, demande de salle, consultation du dossier étudiant en lecture seule. |
| **Membre du Jury** | Président ou Rapporteur | Consultation des mémoires des projets affectés, saisie des notes selon la grille commune (Présentation, Travail, Rapport) et délibération. |
| **Responsable d'affectation** | Professeur coordinateur | Permission `can_assign_groups` : constitution des binômes/trinômes et affectation des encadrants. |
| **Administrateur** | Supervise l'établissement | Accès global : validation des comptes en attente, configuration des filières et des salles, exécution du moteur de planification, gestion des alertes de similarité, consultation du registre d'audit légal et des procès-verbaux. |

---

## 3. Les 13 Règles de Gestion Métier (R1 à R13)

- **R1 (Unicité de groupe et de projet) :** Un étudiant appartient à un seul groupe actif et dispose d'un seul projet PFE actif (garanti par contrainte d'unicité en base de données).
- **R2 (Décision du sujet) :** Le sujet final est décidé et validé uniquement par le professeur encadrant.
- **R3 (Encadrement transverse) :** L'encadrant affecté à un groupe peut appartenir à n'importe quelle filière ou département de l'établissement.
- **R4 (Plafond de charge d'encadrement) :** Un encadrant dispose d'un nombre maximal de groupes sous sa direction (paramétrable, fixé par défaut à 5 groupes).
- **R5 (Confidentialité des échanges) :** Les messages, tâches internes et propositions de sujets ne sont visibles que par les membres du groupe, leur encadrant et l'administration.
- **R6 (Motif obligatoire de refus) :** Tout refus (d'une proposition de sujet, d'une version de livrable, ou d'une demande de réservation de salle) exige obligatoirement un motif explicite enregistré.
- **R7 (Verrou du Quitus) :** Sans l'accord formel du Quitus par l'encadrant (consécutif à la validation du mémoire final), aucune soutenance ne peut être planifiée.
- **R8 (Zéro conflit horaire) :** Aucun enseignant et aucune salle ne peuvent être assignés à deux soutenances simultanées (blocage absolu du système).
- **R9 (Plafond journalier de soutenance) :** Un enseignant ne peut pas dépasser un nombre $N$ de soutenances par jour (paramétrable, fixé par défaut à 6 soutenances/jour).
- **R10 (Contrôle anti-doublon et similarité) :** Deux projets ne peuvent pas porter sur un sujet identique sans justification formelle de différenciation validée par l'administration.
- **R11 (Jury tripartite distinct) :** Toute soutenance comporte obligatoirement un jury tripartite composé de 3 professeurs distincts : un Président, un Rapporteur et l'Encadrant.
- **R12 (Traçabilité légale / Audit Trail) :** Toute décision sensible (validation de sujet, attribution de Quitus, affectation, notation) est horodatée et consignée dans le journal d'activité.
- **R13 (Confidentialité de l'assiduité) :** Les données d'assiduité et justificatifs médicaux sont strictement confidentiels et réservés à l'étudiant concerné, à l'encadrant et à l'administration.

---

## 4. Cycle de Vie Complet du Projet (Phases 0 à 8)

```
[Phase 0: Préparation] ➔ [Phase 1: Accès & Comptes] ➔ [Phase 2: Constitution Groupes]
         │
         ▼
[Phase 3: Choix du Sujet] ➔ [Phase 4: Réalisation & Jalons] ➔ [Phase 5: Quitus]
         │
         ▼
[Phase 6: Planification Zéro Conflit] ➔ [Phase 7: Soutenance & 3D] ➔ [Phase 8: Archivage]
```

* **Phase 0 — Préparation de l'année (Admin) :** Configuration des filières, enregistrement des salles et de leurs équipements (projecteur, visio, audio), définition des dates limites et quotas.
* **Phase 1 — Entrée dans l'application :** Inscription en ligne par profil (Étudiant ou Enseignant), compte placé en attente de validation administrative, activation par l'administrateur, connexion JWT avec mot de passe masquable.
* **Phase 2 — Constitution des groupes & Affectation :** Sélection des étudiants sans groupe par le responsable, création du binôme/trinôme, affectation de l'encadrant en vérifiant son quota maximal (R4).
* **Phase 3 — Choix et validation du sujet :** Propositions soumises par l'encadrant ou les étudiants, cycle d'échanges, contrôle de similarité algorithmique (R10), décision souveraine de l'encadrant créant le projet verrouillé.
* **Phase 4 — Réalisation du projet :** Pilotage par tableau Kanban, dépôts de versions de code GitHub, soumission des 3 livrables obligatoires (Cadrage, Rapport intermédiaire, Mémoire final), journal de bord hebdomadaire.
* **Phase 5 — Quitus :** Une fois le mémoire final jugé satisfaisant, l'encadrant accorde le Quitus officiel.
* **Phase 6 — Demande de salle & Planification Zéro Conflit :** Demande de créneau par l'encadrant, résolution globale par le solveur de contraintes (respect strict de R7, R8, R9, R11).
* **Phase 7 — La Soutenance :** Consultation de la convocation officielle PDF, visite immersive de l'amphithéâtre en 3D (Three.js), délibération du jury selon la grille commune (Présentation 25%, Travail 45%, Rapport 30%), calcul automatique de la mention et édition du Procès-Verbal (PV).
* **Phase 8 — Clôture & Archivage :** Basculement du projet en statut archivé en lecture seule pour la conservation du patrimoine universitaire.

---

## 5. Spécifications Techniques et Architecturales

- **Architecture :** Modèle 3-tiers découplé (Front-end SPA $\leftrightarrow$ API REST $\leftrightarrow$ Base de Données Relationnelle).
- **Front-end :** React 18, TypeScript (mode strict, `tsc --noEmit`), Vite, Tailwind CSS, Three.js WebGL (OrbitControls, CanvasTexture dynamique), Recharts.
- **Back-end :** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, Passlib/Bcrypt, PyJWT, ReportLab (moteur PDF certifié).
- **Solveur de Planification :** Moteur d'optimisation sous contraintes pour l'élimination absolue des collisions de salles et d'enseignants.
- **Performance requise :** Temps de réponse des requêtes API $< 2$ secondes sous charge simultanée de 50 requêtes.
