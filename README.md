# SmartPFE — Système Universitaire de Gestion des PFE et Planification Automatique des Soutenances

> **Version :** 2.2 (Proposition de mise à jour du cahier des charges)  
> **Équipe de réalisation :** Kawtar Mekhfioui · Afaf Amghar · Imane Hassani  
> **Cadre :** Projet fil rouge SDLC — Cycle de 12 semaines  

---

## 🌟 Présentation du Projet

**SmartPFE** remplace définitivement les échanges d'emails dispersés, les fichiers Excel non synchronisés et les feuilles volantes par une **plateforme unifiée et collaborative** pour la gestion de l'intégralité du cycle de vie des Projets de Fin d'Études (PFE).

### 🎯 Les principes clés :
1. **L'humain au cœur de la décision :** L'application n'attribue pas les sujets automatiquement ; les étudiants et l'encadrant échangent et débattent dans un espace privé, puis l'encadrant tranche (**R2**).
2. **Cloisonnement strict (RBAC) :** Un étudiant n'accède qu'à son propre groupe et à son projet (**R1**). Aucun étudiant ne peut consulter l'espace d'un autre groupe.
3. **Contrôle de similarité anti-doublon :** Le système analyse lexicalement et sémantiquement les propositions pour alerter en cas de thématiques redondantes (**R10**).
4. **Verrou du Quitus :** Aucun projet ne peut être planifié en soutenance sans l'accord formel du Quitus par l'encadrant suite à la validation du mémoire final (**R7**).
5. **Moteur Zéro Conflit :** Résolution des contraintes d'affectation : zéro double réservation de salle (**R8**), zéro professeur programmé simultanément dans deux jurys (**R8**), respect du quota journalier par enseignant (**R9**), et composition d'un jury tripartite distinct (Président, Rapporteur, Encadrant - **R11**).
6. **Amphithéâtre 3D immersif :** Jumeau numérique WebGL (Three.js + OrbitControls) permettant aux candidats de visualiser leur salle, tester les angles de vue et prévisualiser leur écran de soutenance.
7. **Édition des documents officiels (PDF) :** Génération instantanée et conforme des **Convocations officielles** et des **Procès-Verbaux (PV)** avec calcul pondéré de la mention (Très Bien, Bien, Assez Bien, Passable, Ajourné).
8. **Traçabilité totale :** Registre d'horodatage légal (*Audit Trail*) consignant chaque décision critique (**R12**).

---

## 🏗️ Architecture & Technologies

| Couche | Technologie | Rôle |
|---|---|---|
| **Front-End** | **React 18 + Vite + TypeScript** | SPA monopage, typage strict, vitesse de chargement instantanée |
| | **Tailwind CSS** | Design responsive et moderne |
| | **Three.js (WebGL)** | Modélisation 3D de l'amphithéâtre, OrbitControls 360°, texture canvas dynamique |
| | **Lucide Icons & Recharts** | Iconographie ergonomique et graphiques de bord administrateur |
| **Back-End** | **Python 3.12 + FastAPI** | API REST asynchrone haute performance, documentation OpenAPI (/docs) |
| | **Pydantic v2** | Validation des données et contrats d'API |
| | **SQLAlchemy** | ORM relationnel robuste, transactions ACID |
| | **ReportLab** | Générateur de documents PDF officiels (Convocations et PV de soutenance) |
| | **Bcrypt & PyJWT** | Chiffrement sécurisé des mots de passe et sessions signées HS256 |
| | **Solveur Zéro Conflit** | Algorithme de satisfaction de contraintes combinatoires pour l'ordonnancement |
| **Base de Données**| **SQLite (local) / PostgreSQL (production)**| Persistance relationnelle avec contraintes d'intégrité et clés étrangères |

---

## 📋 Définition de « Terminé » (DoD) — 100% Conforme

- [x] **0 erreur TypeScript :** Validé via `tsc --noEmit`.
- [x] **100% de réussite de la suite pytest :** Tous les tests unitaires et d'intégration passent avec succès.
- [x] **Règle du zéro conflit prouvée :** Test automatisé vérifiant l'absence absolue de double attribution de salle et d'enseignant.
- [x] **Règle du zéro double réservation :** Garantie par contrainte en base et validation transactionnelle.
- [x] **Alerte de similarité des sujets :** Déclenchée et testée lors de propositions redondantes.
- [x] **Cloisonnement RBAC des étudiants :** Test prouvant l'interdiction d'accès à l'espace d'un groupe tiers.

---

## 🚀 Démarrage Rapide

### Option A : Lancement en un clic (Windows)
Double-cliquez sur `run_smartpfe.bat` ou exécutez dans PowerShell :
```powershell
.\run_smartpfe.ps1
```
Ce script initialise la base de données, lance le backend FastAPI (port 8000), le frontend Vite (port 3000) et ouvre automatiquement votre navigateur !

### Option B : Lancement manuel

#### 1. Backend (FastAPI)
```powershell
$env:PATH = "C:\Users\mekhf\AppData\Local\Programs\Python\Python312;" + $env:PATH
# Peupler la base avec les données de démonstration
python backend/seed_data.py
# Lancer le serveur uvicorn
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend --reload
```
- API REST : [http://127.0.0.1:8000](http://127.0.0.1:8000)
- Documentation Swagger : [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

#### 2. Frontend (React + Vite)
```powershell
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
cd frontend
npm.cmd run dev
```
- Application Web : [http://localhost:3000](http://localhost:3000)

#### 3. Exécuter les tests (Pytest & TypeScript)
```powershell
# Tests Python
python -m pytest backend/tests/test_smartpfe.py -v

# Vérification TypeScript
cd frontend
npm.cmd run typecheck
```

---

## 🔑 Comptes de Démonstration Pré-configurés

Tous les comptes ont pour mot de passe : `Password123!` (Admin : `Admin123!`)

| Rôle | Nom & Email | Fonctionnalités à tester |
|---|---|---|
| **Administrateur** | `admin@smartpfe.ma` | Tableau de bord KPIs, validation comptes en attente, affectation groupes, solveur de planification, registre d'audit |
| **Encadrant** | `prof.alami@smartpfe.ma` | Validation sujets (similarité R10), suivi 3 jalons, attribution du Quitus, demande de salle, délibération & notation |
| **Étudiante** | `kawtar.mekhfioui@smartpfe.ma` | Espace groupe G1, livrables (cadrage, mémoire), Kanban, convocation PDF, visite 3D de l'amphithéâtre, absences |
| **Étudiante** | `afaf.amghar@smartpfe.ma` | Binôme Groupe G1, consultation du projet et des tâches |
| **Étudiante** | `imane.hassani@smartpfe.ma` | Binôme Groupe G1, consultation du projet et des tâches |

---

## 👥 Équipe & Remerciements

Projet conçu et développé dans le respect strict des spécifications du guide **SmartPFE v2.2** par :
- **Kawtar Mekhfioui**
- **Afaf Amghar**
- **Imane Hassani**
