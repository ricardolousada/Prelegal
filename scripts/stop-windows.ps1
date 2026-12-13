# Stops Prelegal. The database is temporary and is recreated on the next start.
# Docker writes progress to stderr, so failures are detected via $LASTEXITCODE rather than
# $ErrorActionPreference = "Stop", which would abort on that output in Windows PowerShell.
Set-Location (Join-Path $PSScriptRoot "..") -ErrorAction Stop

docker compose down
if ($LASTEXITCODE -ne 0) { throw "docker compose down failed with exit code $LASTEXITCODE" }
Write-Host "Prelegal stopped."
