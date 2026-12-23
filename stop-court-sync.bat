@echo off
setlocal EnableExtensions
title Stop RLA Background Court Sync Worker

powershell -NoProfile -Command ^
  "Stop-ScheduledTask -TaskName 'RLA-Court-Sync-Worker' -ErrorAction SilentlyContinue; " ^
  "$pidFile = Join-Path $env:TEMP 'rla-court-sync-worker.pid'; " ^
  "if (Test-Path $pidFile) { " ^
  "  $p = Get-Content $pidFile -ErrorAction SilentlyContinue; " ^
  "  if ($p) { Stop-Process -Id ([int]$p) -Force -ErrorAction SilentlyContinue; Write-Host 'Stopped Court Sync Worker PID:' $p } " ^
  "  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "} else { Write-Host 'No running Court Sync Worker PID file found.' }"

echo.
echo To permanently disable Windows auto-start, run in PowerShell:
echo   Unregister-ScheduledTask -TaskName 'RLA-Court-Sync-Worker' -Confirm:$false
echo.
pause
