# Builds and starts Prelegal in Docker.
# Docker writes progress to stderr, so failures are detected via $LASTEXITCODE rather than
# $ErrorActionPreference = "Stop", which would abort on that output in Windows PowerShell.
Set-Location (Join-Path $PSScriptRoot "..") -ErrorAction Stop

if (-not (Test-Path ".env")) {
    Write-Warning ".env not found; copy .env.example to .env to configure API keys."
}

docker compose up -d --build
if ($LASTEXITCODE -ne 0) { throw "docker compose up failed with exit code $LASTEXITCODE" }
Write-Host "Prelegal is running at http://localhost:8000"
