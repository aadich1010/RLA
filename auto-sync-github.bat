@echo off
setlocal EnableExtensions EnableDelayedExpansion

title Rehmat Law Associates - GitHub Auto-Sync Watcher
cd /d "%~dp0"

REM ============================================================================
REM   CONFIGURATION (You can adjust these timings anytime)
REM ============================================================================
set "CHECK_INTERVAL=5"
set "DEBOUNCE_SECONDS=10"
set "COMMIT_PREFIX=Auto-sync"

REM ============================================================================
REM   PARSE OPTIONAL FLAGS (--once / --dry-run)
REM ============================================================================
set "RUN_ONCE=0"
set "DRY_RUN=0"
:parse_args
if "%~1"=="" goto :args_done
if /I "%~1"=="--once" set "RUN_ONCE=1"
if /I "%~1"=="--dry-run" set "DRY_RUN=1"
shift
goto :parse_args
:args_done

echo ============================================================================
echo   REHMAT LAW ASSOCIATES - GITHUB AUTO-SYNC WATCHER
echo ============================================================================
echo.

REM 1. Verify Git is installed
where git >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git is not installed or not in your system PATH.
    echo         Install Git from: https://git-scm.com/download/win
    echo.
    pause
    exit /b 1
)

REM 2. Verify this folder is a Git repository
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Current folder is not a Git repository: "%CD%"
    echo.
    pause
    exit /b 1
)

REM 3. Verify origin remote exists
set "REMOTE_URL="
for /f "delims=" %%r in ('git remote get-url origin 2^>nul') do set "REMOTE_URL=%%r"
if not defined REMOTE_URL (
    echo [ERROR] Git remote "origin" is not configured.
    echo         Run: git remote add origin ^<your-github-repo-url^>
    echo.
    pause
    exit /b 1
)

REM 4. Verify git author identity is configured
set "GIT_USER="
set "GIT_EMAIL="
for /f "delims=" %%u in ('git config user.name 2^>nul') do set "GIT_USER=%%u"
for /f "delims=" %%e in ('git config user.email 2^>nul') do set "GIT_EMAIL=%%e"
if not defined GIT_USER (
    echo [ERROR] Git user.name is not configured.
    echo         Run: git config --global user.name "Your Name"
    echo.
    pause
    exit /b 1
)
if not defined GIT_EMAIL (
    echo [ERROR] Git user.email is not configured.
    echo         Run: git config --global user.email "you@example.com"
    echo.
    pause
    exit /b 1
)

set "BRANCH="
for /f "delims=" %%b in ('git branch --show-current 2^>nul') do set "BRANCH=%%b"
if not defined BRANCH set "BRANCH=main"

echo [OK] Folder  : %CD%
echo [OK] Remote  : %REMOTE_URL%
echo [OK] Branch  : %BRANCH%
echo [OK] Author  : %GIT_USER% ^<%GIT_EMAIL%^>
if "%DRY_RUN%"=="1" echo [INFO] Mode  : DRY-RUN ^(no commits or pushes will be made^)
if "%RUN_ONCE%"=="1" (
    echo [INFO] Mode  : Single sync ^(--once^)
) else (
    echo [INFO] Mode  : Continuous auto-watch ^(poll: %CHECK_INTERVAL%s, debounce: %DEBOUNCE_SECONDS%s^)
)
echo.
echo Keep this window open ^(or minimized^) while coding in Antigravity.
echo Press Ctrl+C anytime to stop auto-syncing.
echo ============================================================================
echo.

:watch_loop
REM Skip cycle if another Git operation is currently running
if exist ".git\index.lock" goto :wait_next
if exist ".git\MERGE_HEAD" (
    call :log "[WARN] Git merge in progress. Resolve merge before auto-sync resumes."
    goto :wait_next
)
if exist ".git\REBASE_HEAD" (
    call :log "[WARN] Git rebase in progress. Resolve rebase before auto-sync resumes."
    goto :wait_next
)
if exist ".git\rebase-merge" goto :wait_next
if exist ".git\rebase-apply" goto :wait_next

REM Refresh active branch in case you switched branches while working
for /f "delims=" %%b in ('git branch --show-current 2^>nul') do set "BRANCH=%%b"
if not defined BRANCH (
    call :log "[WARN] Detached HEAD detected. Checkout a branch to resume auto-sync."
    goto :wait_next
)

REM Check if working tree has any local changes
set "HAS_CHANGES=0"
for /f "delims=" %%s in ('git status --porcelain 2^>nul') do (
    set "HAS_CHANGES=1"
    goto :changes_checked
)
:changes_checked

if "%HAS_CHANGES%"=="1" (
    call :sync_changes
) else (
    REM Even when working tree is clean, push any previously unpushed local commits
    call :push_ahead_commits
)

if "%RUN_ONCE%"=="1" goto :done

:wait_next
timeout /t %CHECK_INTERVAL% /nobreak >nul
goto :watch_loop

:done
echo.
call :log "[DONE] Single sync check finished."
endlocal
exit /b 0

REM ============================================================================
REM   SUBROUTINE: Debounce edits, stage safely, commit, and push to GitHub
REM ============================================================================
:sync_changes
if "%RUN_ONCE%"=="0" (
    call :log "[DETECTED] Local changes found. Waiting %DEBOUNCE_SECONDS%s for edits to settle..."
) else (
    call :log "[DETECTED] Local changes found."
)

:debounce_wait
call :get_fingerprint FP_BEFORE
if "%RUN_ONCE%"=="0" (
    timeout /t %DEBOUNCE_SECONDS% /nobreak >nul
    call :get_fingerprint FP_AFTER
    if not "!FP_BEFORE!"=="!FP_AFTER!" (
        call :log "[WAIT] More file edits detected; resetting %DEBOUNCE_SECONDS%s settle timer..."
        goto :debounce_wait
    )
)

REM Re-check lock before staging
if exist ".git\index.lock" (
    call :log "[SKIP] Git index is locked. Will retry next cycle."
    exit /b 0
)

REM Count changed files for a clear commit summary
set "FILE_COUNT=0"
for /f "delims=" %%c in ('git status --porcelain 2^>nul') do set /a FILE_COUNT+=1
if "%FILE_COUNT%"=="0" exit /b 0

if "%DRY_RUN%"=="1" (
    call :log "[DRY-RUN] Would stage, commit, and push !FILE_COUNT! file(s) to origin/%BRANCH%:"
    where node >nul 2>&1
    if not errorlevel 1 (
        if exist "scripts\sync-version.mjs" (
            for /f "delims=" %%v in ('node scripts\sync-version.mjs --check 2^>nul') do call :log "%%v"
        )
    )
    git status --short
    exit /b 0
)

REM Auto-update application version (1.0 -> 1.1 -> ... -> 2.0) when tracked source files changed
set "APP_VER="
where node >nul 2>&1
if not errorlevel 1 (
    if exist "scripts\sync-version.mjs" (
        for /f "delims=" %%v in ('node scripts\sync-version.mjs --quiet 2^>nul') do (
            call :log "[VERSION] %%v"
        )
        for /f "delims=" %%v in ('node scripts\sync-version.mjs --print 2^>nul') do set "APP_VER=%%v"
    )
)

REM Refresh changed file count after version sync
set "FILE_COUNT=0"
for /f "delims=" %%c in ('git status --porcelain 2^>nul') do set /a FILE_COUNT+=1

REM Stage all changes (respects .gitignore automatically)
git add -A
if errorlevel 1 (
    call :log "[ERROR] git add failed. Will retry next cycle."
    exit /b 1
)

REM Safety guard: never accidentally commit local .env secret files
for /f "delims=" %%f in ('git diff --cached --name-only 2^>nul') do (
    set "STAGED_FILE=%%f"
    if /I "!STAGED_FILE!"==".env" git reset -q HEAD -- "!STAGED_FILE!"
    if /I "!STAGED_FILE!"==".env.local" git reset -q HEAD -- "!STAGED_FILE!"
    if /I "!STAGED_FILE!"==".env.production" git reset -q HEAD -- "!STAGED_FILE!"
    if /I "!STAGED_FILE!"==".env.production.local" git reset -q HEAD -- "!STAGED_FILE!"
    if /I "!STAGED_FILE!"==".env.development.local" git reset -q HEAD -- "!STAGED_FILE!"
)

REM Ensure something remains staged after safety checks
git diff --cached --quiet
if not errorlevel 1 (
    call :log "[INFO] Nothing staged to commit."
    exit /b 0
)

call :get_timestamp NOW_TS
if defined APP_VER (
    set "COMMIT_MSG=%COMMIT_PREFIX% [v!APP_VER!] (!NOW_TS!): !FILE_COUNT! file(s) updated"
) else (
    set "COMMIT_MSG=%COMMIT_PREFIX% (!NOW_TS!): !FILE_COUNT! file(s) updated"
)

call :log "[COMMIT] !COMMIT_MSG!"
git commit -m "!COMMIT_MSG!" >nul
if errorlevel 1 (
    call :log "[ERROR] git commit failed."
    exit /b 1
)

call :push_to_origin
exit /b 0

REM ============================================================================
REM   SUBROUTINE: Retry pushing any unpushed local commits
REM ============================================================================
:push_ahead_commits
set "AHEAD_COUNT=0"
for /f "delims=" %%a in ('git rev-list --count origin/%BRANCH%..HEAD 2^>nul') do set "AHEAD_COUNT=%%a"
if not defined AHEAD_COUNT set "AHEAD_COUNT=0"
if %AHEAD_COUNT% GTR 0 (
    if "%DRY_RUN%"=="1" (
        call :log "[DRY-RUN] !AHEAD_COUNT! unpushed local commit(s) ready for origin/%BRANCH%."
        exit /b 0
    )
    call :log "[PUSH] Pushing !AHEAD_COUNT! pending local commit(s) to origin/%BRANCH%..."
    call :push_to_origin
)
exit /b 0

REM ============================================================================
REM   SUBROUTINE: Push to origin with safe rebase fallback if remote moved ahead
REM ============================================================================
:push_to_origin
call :log "[PUSH] Uploading to origin/%BRANCH%..."
git push origin %BRANCH% >nul 2>&1
if not errorlevel 1 (
    call :log "[SYNCED] GitHub repo updated successfully ^(origin/%BRANCH%^)."
    echo.
    exit /b 0
)

call :log "[WARN] Direct push rejected ^(remote may have newer commits or network issue^). Trying pull --rebase..."
git pull --rebase --autostash origin %BRANCH% >nul 2>&1
if errorlevel 1 (
    git rebase --abort >nul 2>&1
    call :log "[ERROR] Auto-rebase failed ^(possible conflict or offline^). Resolve manually or check internet."
    echo.
    exit /b 1
)

git push origin %BRANCH% >nul 2>&1
if errorlevel 1 (
    call :log "[ERROR] Push still failed. Check your internet connection or GitHub login."
    echo.
    exit /b 1
)

call :log "[SYNCED] Rebased and pushed to GitHub ^(origin/%BRANCH%^)."
echo.
exit /b 0

REM ============================================================================
REM   HELPERS
REM ============================================================================
:get_timestamp
set "%~1="
for /f "delims=" %%t in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm:ss'"') do set "%~1=%%t"
exit /b 0

:get_fingerprint
set "%~1="
for /f "delims=" %%h in ('powershell -NoProfile -Command "$lines = @(git status --porcelain); $parts = foreach ($line in $lines) { if ($line.Length -gt 3) { $p = $line.Substring(3).Trim([char]34); if (Test-Path -LiteralPath $p) { $it = Get-Item -LiteralPath $p; $line + ':' + $it.Length + ':' + $it.LastWriteTimeUtc.Ticks } else { $line } } }; ($parts -join ';').GetHashCode()"') do set "%~1=%%h"
exit /b 0

:log
set "LOG_TIME="
for /f "delims=" %%t in ('powershell -NoProfile -Command "Get-Date -Format 'HH:mm:ss'"') do set "LOG_TIME=%%t"
echo [!LOG_TIME!] %~1
exit /b 0
