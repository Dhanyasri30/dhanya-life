# 365 MODE — Local Development One-Click Launcher (Windows PowerShell)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$javaHome = "C:\Program Files\Java\jdk-21.0.11"
$mvn = "$env:USERPROFILE\.m2\wrapper\365mode\apache-maven-3.9.9\bin\mvn.cmd"

if (-not (Test-Path $javaHome)) {
  Write-Warning "JDK 21 not found at $javaHome; using system JAVA_HOME / PATH."
} else {
  $env:JAVA_HOME = $javaHome
}

$backendPort = if ($env:SERVER_PORT) { $env:SERVER_PORT } else { "8081" }
$frontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "3000" }

Write-Host "Starting 365 MODE Backend on http://127.0.0.1:$backendPort ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; `$env:JAVA_HOME='$env:JAVA_HOME'; `$env:SERVER_PORT='$backendPort'; & '$mvn' -o spring-boot:run"

Write-Host "Starting 365 MODE Frontend on http://localhost:$frontendPort ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; `$env:API_PORT='$backendPort'; `$env:FRONTEND_PORT='$frontendPort'; node server.js"

Write-Host ""
Write-Host "365 MODE is launching!" -ForegroundColor Yellow
Write-Host "Open http://localhost:$frontendPort once the backend finishes starting (~20-30s)."
