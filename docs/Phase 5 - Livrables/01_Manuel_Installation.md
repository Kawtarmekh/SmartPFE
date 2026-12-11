# Phase 5 — Livrable 1 : Manuel d'Installation

---

## 1. Prérequis Logiciels
* **Python 3.12+** (testé avec Python 3.12.10)
* **Node.js 18+ / npm** (pour le frontend React + Vite)
* **Git** (pour cloner le dépôt `https://github.com/Kawtarmekh/SmartPFE.git`)

## 2. Installation depuis Zéro
```powershell
# 1. Cloner le projet
git clone https://github.com/Kawtarmekh/SmartPFE.git
cd SmartPFE

# 2. Installer les dépendances Backend Python
python -m pip install -r backend/requirements.txt

# 3. Initialiser la base SQLite avec les données de démo
python backend/seed_data.py

# 4. Installer les dépendances Frontend
cd frontend
npm install
cd ..
```

## 3. Lancement en 1 Clic (Windows)
* Double-cliquez sur **`run_smartpfe.bat`** à la racine du projet (ou exécutez `.\run_smartpfe.ps1` dans PowerShell / `Ctrl + Shift + B` dans VS Code).
* Les services démarrent automatiquement :
  * **Interface Web :** `http://localhost:3000`
  * **API REST Backend :** `http://127.0.0.1:8000`
  * **Documentation interactive Swagger :** `http://127.0.0.1:8000/docs`
