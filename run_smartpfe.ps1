# SmartPFE - Script de lancement tout-en-un
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   SmartPFE - Plateforme d'Excellence Universitaire" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Configurer l'environnement PATH
$env:PATH = "C:\Program Files\nodejs;C:\Users\mekhf\AppData\Local\Programs\Python\Python312;C:\Users\mekhf\AppData\Local\Programs\Python\Python312\Scripts;" + $env:PATH
$pythonExe = "C:\Users\mekhf\AppData\Local\Programs\Python\Python312\python.exe"

# 2. Initialiser / Vérifier la base de données
Write-Host "`n[1/3] Verification et initialisation de la base de donnees..." -ForegroundColor Yellow
& $pythonExe backend/seed_data.py

# 3. Lancer le backend FastAPI
Write-Host "`n[2/3] Demarrage du Backend FastAPI (Port 8000)..." -ForegroundColor Yellow
$backendJob = Start-Process -FilePath $pythonExe -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend" -PassThru -NoNewWindow

# 4. Lancer le frontend Vite
Write-Host "`n[3/3] Demarrage du Frontend React Vite (Port 3000)..." -ForegroundColor Yellow
Set-Location frontend
$npmCmd = "C:\Program Files\nodejs\npm.cmd"
$frontendJob = Start-Process -FilePath $npmCmd -ArgumentList "run dev -- --port 3000 --host" -PassThru -NoNewWindow

Start-Sleep -Seconds 3
$targetUrl = "http://localhost:3000"
try {
    $null = [System.Net.Dns]::GetHostAddresses("smartpfe.ma")
    $targetUrl = "http://smartpfe.ma:3000"
} catch {}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "  SmartPFE est en cours d'execution !" -ForegroundColor Green
Write-Host "  - Portail Web  :  $targetUrl" -ForegroundColor White
Write-Host "  - API REST     :  http://127.0.0.1:8000" -ForegroundColor White
Write-Host "  - Docs Swagger :  http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Appuyez sur Ctrl+C ou fermez cette console pour arreter.`n"

# Ouvrir le navigateur
Start-Process $targetUrl

try {
    Wait-Process -Id $backendJob.Id
} finally {
    Stop-Process -Id $backendJob.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $frontendJob.Id -ErrorAction SilentlyContinue
}
