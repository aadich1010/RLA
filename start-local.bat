@echo off
setlocal EnableExtensions EnableDelayedExpansion

title Rehmat Law Associates - Local Setup & Server
cd /d "%~dp0"

echo ============================================================================
echo   REHMAT LAW ASSOCIATES - LOCAL INSTALLATION ^& STARTUP
echo ============================================================================
echo.

REM 1. Verify Node.js and npm are installed
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in your system PATH.
    echo         Please install Node.js 20 LTS or newer from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm was not found in your system PATH.
    echo.
    pause
    exit /b 1
)

for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
for /f "delims=" %%v in ('npm -v') do set "NPM_VER=%%v"
echo [OK] Node.js %NODE_VER% / npm %NPM_VER% detected.

REM 2. Create .env.local from template if missing
if not exist ".env.local" (
    if exist ".env.local.example" (
        copy /Y ".env.local.example" ".env.local" >nul
        echo [OK] Created .env.local from .env.local.example.
        echo      Note: Edit .env.local with your Supabase URL and keys to enable
        echo      database persistence, PDF uploads, and Admin CMS login.
    ) else (
        echo [WARN] .env.local.example not found. Proceeding without .env.local.
    )
) else (
    echo [OK] Existing .env.local found.
)

REM 3. Install dependencies if node_modules is missing or --install flag passed
set "FORCE_INSTALL=0"
if /I "%~1"=="--install" set "FORCE_INSTALL=1"

if not exist "node_modules\next" set "FORCE_INSTALL=1"

if "%FORCE_INSTALL%"=="1" (
    echo.
    echo [STEP] Installing project dependencies ^(this may take a few minutes^)...
    call npm install
    if errorlevel 1 (
        echo.
        echo [ERROR] npm install failed. Please check your internet connection and retry.
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed successfully.
) else (
    echo [OK] Dependencies already installed ^(run "start-local.bat --install" to reinstall^).
)

REM 4. Choose an available local port (defaults to 3000, falls back to 3001)
set "PORT=3000"
netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo [INFO] Port 3000 is already in use. Switching to port 3001...
    set "PORT=3001"
)

echo.
echo ============================================================================
echo   Starting Rehmat Law Associates at http://localhost:%PORT%
echo   Admin CMS Login:                http://localhost:%PORT%/admin/login
echo   Press Ctrl+C inside this window to stop the server.
echo ============================================================================
echo.

REM 5. Open browser automatically once the local server responds
start "" /B powershell -NoProfile -WindowStyle Hidden -Command "for ($i=0; $i -lt 60; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:%PORT%' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200) { Start-Process 'http://localhost:%PORT%'; break } } catch { Start-Sleep -Milliseconds 1000 } }"

REM 6. Launch Next.js development server
call npm run dev -- -p %PORT%

if errorlevel 1 (
    echo.
    echo [ERROR] The development server exited with an error.
    pause
    exit /b 1
)

endlocal
