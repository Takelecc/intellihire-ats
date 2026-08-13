# Start backend and frontend together (Windows PowerShell)
$root = $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"

if (-not (Test-Path (Join-Path $backend "venv\Scripts\Activate.ps1"))) {
    Write-Host "Setting up backend virtual environment..."
    Set-Location $backend
    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    if (-not (Test-Path ".env")) { Copy-Item .env.example .env }
    Set-Location $root
}

Write-Host "Starting backend on http://localhost:8000 ..."
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "Set-Location '$backend'; .\venv\Scripts\Activate.ps1; uvicorn app.main:app --reload --port 8000"
)

Start-Sleep -Seconds 2

Write-Host "Starting frontend on http://localhost:5174 ..."
Set-Location $frontend
if (-not (Test-Path "node_modules")) { npm install }
npm run dev
