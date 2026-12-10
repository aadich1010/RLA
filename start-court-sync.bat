@echo off
setlocal EnableExtensions

title Rehmat Law Associates - Pakistan Chambers Court Sync Worker
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

echo Starting Rehmat Law Associates Pakistan Chambers Court Sync Worker...
echo Keep this window open (or minimized) so https://rla-eight.vercel.app
echo can fetch live Lahore High Court and Supreme Court data from Pakistan.
echo.

:restart_loop
node scripts/court-sync-worker.mjs
echo.
echo [WARN] Worker exited unexpectedly. Restarting in 5 seconds...
timeout /t 5 /nobreak >nul
goto :restart_loop
