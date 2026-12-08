# Muscles Hub - Runner for All Verifications
$ErrorActionPreference = "Continue"

Write-Host "========================================================="
Write-Host " Starting Muscles Hub Backend and Frontend for Verification"
Write-Host "========================================================="

# 1. Start Backend API
Write-Host "[1/3] Starting .NET 10 Web API on http://localhost:5137..."
$backendProcess = Start-Process -FilePath "dotnet" -ArgumentList "run --project IMPLEMENTATION/Muscles_Hub/Muscles_Hub/Muscles_Hub.csproj --launch-profile http" -PassThru -NoNewWindow

# Wait for backend health
$backendReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        $res = Invoke-RestMethod -Uri "http://localhost:5137/api/health" -Method Get -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($res.status -eq "Healthy") {
            $backendReady = $true
            break
        }
    } catch {}
}

if (-not $backendReady) {
    Write-Host "[-] Backend failed to start on http://localhost:5137."
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    exit 1
}
Write-Host "[+] Backend is running and healthy."

# 2. Start Next.js Frontend
Write-Host "[2/3] Starting Next.js Production Server on http://localhost:3000..."
$frontendProcess = Start-Process -FilePath "npm" -ArgumentList "--prefix muscles-hub-web run start" -PassThru -NoNewWindow

$frontendReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        $res = Invoke-WebRequest -Uri "http://localhost:3000/login" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($res.StatusCode -eq 200) {
            $frontendReady = $true
            break
        }
    } catch {}
}

if (-not $frontendReady) {
    Write-Host "[-] Frontend failed to start on http://localhost:3000."
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue
    exit 1
}
Write-Host "[+] Frontend is running and serving pages."

# 3. Execute Browser E2E Verification
Write-Host "[3/3] Running Comprehensive Browser Verification Suite..."
try {
    node muscles-hub-web/tests/verify-all-fixes-e2e.mjs
} finally {
    Write-Host "`nStopping servers..."
    Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    Get-Process -Name "*Muscles_Hub*", "*node*", "*msedge*" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq "" } | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Host "Servers stopped cleanly."
}
