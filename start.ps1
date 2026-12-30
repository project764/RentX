# RentX Quick Start Script for Windows

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  RentX Setup and Start Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
Write-Host "Checking Docker..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "✓ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker is not running. Please start Docker Desktop first." -ForegroundColor Red
    exit 1
}

# Start Docker containers
Write-Host "`nStarting MongoDB and Redis containers..." -ForegroundColor Yellow
docker-compose up -d
Start-Sleep -Seconds 3

# Check if containers are running
$containers = docker ps --format "{{.Names}}"
if ($containers -match "mongodb" -and $containers -match "redis") {
    Write-Host "✓ Database services started successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to start database services" -ForegroundColor Red
    exit 1
}

# Install dependencies if node_modules doesn't exist
if (-Not (Test-Path "node_modules")) {
    Write-Host "`nInstalling root dependencies..." -ForegroundColor Yellow
    npm install
}

if (-Not (Test-Path "server\node_modules")) {
    Write-Host "`nInstalling server dependencies..." -ForegroundColor Yellow
    Set-Location server
    npm install
    Set-Location ..
}

if (-Not (Test-Path "client\node_modules")) {
    Write-Host "`nInstalling client dependencies..." -ForegroundColor Yellow
    Set-Location client
    npm install
    Set-Location ..
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Configure environment variables (see SETUP.md)"
Write-Host "2. Run 'npm run dev' to start development servers"
Write-Host ""
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "Backend:  http://localhost:5000" -ForegroundColor Cyan
Write-Host ""
