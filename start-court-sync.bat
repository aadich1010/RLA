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

echo ============================================================================
echo   REHMAT LAW ASSOCIATES - PAKISTAN CHAMBERS COURT SYNC WORKER
echo   Keep this window open (or minimized) to bridge live Lahore High Court
echo   and Supreme Court lookups from your Pakistan internet connection.
echo ============================================================================
echo.

:restart_loop
node scripts/court-sync-worker.mjs
if errorlevel 1 (
    echo.
    echo [WARN] Worker stopped. Fix .env.worker if prompted, or retrying in 10s...
    timeout /t 10 /nobreak >nul
)
goto :restart_loop
