# Cahier des Charges Fonctionnel et Technique (Version Consolidée v2.2)
## Système Universitaire de Gestion des PFE et de Planification Automatique des Soutenances — SmartPFE

* **Version :** 2.2 (Mise à jour finale incluant toutes les évolutions validées)
* **Équipe :** Kawtar Mekhfioui · Afaf Amghar · Imane Hassani
* **Cadre :** Projet fil rouge SDLC — Cycle de 12 semaines
* **Document source précédent :** `docs/CAHIER_DES_CHARGES_v2.2.md`

---

## 1. Contexte et Objectif
**SmartPFE** remplace les échanges d'emails dispersés, fichiers Excel de planning et feuilles d'émargement papier par une plateforme web unifiée couvrant tout le cycle PFE : inscription, constitution de groupes, choix de sujet avec contrôle de similarité, suivi collaboratif, Quitus, planification zéro-conflit des soutenances, visite 3D et édition PDF des convocations et procès-verbaux.

Le principe clé reste inchangé : **l'humain décide, le système sécurise et optimise**.

---

## 2. Évolutions & Fonctionnalités Ajoutées dans la Version Finale
Par rapport à la version initiale du cahier des charges, les ajouts suivants ont été intégrés et implémentés dans le code :
1. **Option filière dynamique `'Autre'` :** Lors de l'inscription étudiante (`RegisterPage.tsx`), sélection d'une filière prédéfinie ou saisie libre si `Autre` est choisi.
2. **Portail Public enrichi :** Charte sobre Navy/Royal/Azure/Cream/Coral, logo SVG et favicon dédiés, **double scène 3D Three.js** (`Hero3DVisual` + `Workflow3DVisual`), sections *À quoi sert SmartPFE*, *Guide d'utilisation*, *À propos*, *Contact* et bannière de consentement **Cookies CNDP**.
3. **Espace Groupe Encadrant Consolidé :** Vue à 4 onglets (`SupervisorGroupWorkspacePage.tsx` + `/api/projects/supervisor/group-workspace/{group_id}`) réunissant messagerie liée aux versions de code, % d'avancement Kanban, journal hebdomadaire, livrables, Quitus et notation/assiduité.
4. **Grille d'Évaluation PFE Filtrable :** Filtrage multi-critères (`StudentEvaluationPage.tsx`) par Nom/CNE, Filière, Code Projet et Titre pour la saisie de la note continue sur 20.
5. **Amphithéâtre 3D Conditionné au Jour J :** La page `Room3DPage.tsx` reste verrouillée tant qu'aucune soutenance n'est planifiée ; dès confirmation, elle affiche la date, l'heure, la salle, le jury et l'amphithéâtre interactif Three.js.
6. **Jeu de Données & Jira Scrum Complet :** Script `seed_data.py` initialisant 6 groupes complets (dont 2 encadrés par Pr. Alami) et dossier `docs/Jira/` structuré en 4 Sprints (12 semaines), 16 Epics, Versions `v1.0`/`v2.0` et dépendances.

---

## 3. Acteurs et Matrice RBAC
| Acteur | Périmètre principal |
|---|---|
| **Visiteur** | Portail public, démos 3D, inscription Étudiant/Enseignant, connexion. |
| **Étudiant** | Accès isolé à son groupe (R5), sujet, Kanban, versions Git, 3 livrables PDF, journal, chat, absences (R13), convocation et Amphi 3D. |
| **Encadrant** | Suivi de ses groupes (plafond R4), propositions/décision sujets (R2/R6), revue livrables, Quitus (R7), pointage/justificatifs (R13), notation continue, demandes de salles. |
| **Membre du Jury** | Sessions affectées, délibération pondérée (25% Présentation, 45% Travail, 30% Rapport), consultation PV. |
| **Administrateur** | Validation des comptes en attente, groupes & affectations, salles, solveur Zéro-Conflit, alertes R8/R10, statistiques KPIs et registre Audit Trail (R12). |

---

## 4. Les 13 Règles de Gestion Métier (R1 à R13)
* **R1 :** 1 étudiant = 1 seul groupe actif et 1 seul projet actif (contrainte unique DB).
* **R2 :** L'encadrant valide souverainement le sujet après échanges privés.
* **R3 :** Encadrement transverse possible entre filières ; signalement de conflit pris en charge.
* **R4 :** Plafond de charge d'encadrement (`max_groups = 5` par défaut).
* **R5 :** Isolation stricte des données de groupe (HTTP 403 si accès tiers).
* **R6 :** Motif obligatoire pour tout refus (sujet, livrable, demande de salle).
* **R7 :** Verrou obligatoire du Quitus avant toute planification de soutenance.
* **R8 :** Zéro double réservation de salle et zéro enseignant dans deux jurys au même créneau.
* **R9 :** Plafond journalier de soutenances par enseignant (`max_defenses_per_day`).
* **R10 :** Contrôle anti-doublon lexical (alerte >= 50%, blocage >= 85% sauf `difference_note`).
* **R11 :** Jury tripartite de 3 enseignants distincts (Président, Rapporteur, Encadrant).
* **R12 :** Journalisation immuable de toutes les actions critiques (`AuditLog`).
* **R13 :** Confidentialité stricte des données d'assiduité et justificatifs médicaux.

---

## 5. Architecture & Critères de Recette (DoD)
* **Backend :** Python 3.12, FastAPI, SQLAlchemy 2, Bcrypt, PyJWT, ReportLab, Pytest.
* **Frontend :** React 18, TypeScript strict (`tsc --noEmit`), Vite, Tailwind CSS, Three.js, Recharts, Axios.
* **DoD :** 0 erreur TypeScript, tests Pytest réussis, 0 conflit de planning prouvé, isolation RBAC prouvée, réponse API < 2 s.
