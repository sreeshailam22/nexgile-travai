@echo off
setlocal
title Nexgile-TravAI Launcher
echo ======================================================
echo   Nexgile-TravAI - AI Travel ^& Hospitality Portal
echo ======================================================

set "ROOT_DIR=%~dp0"

cd /d "%ROOT_DIR%backend"
if not exist ".venv\Scripts\python.exe" (
    echo [1/4] Creating Python virtual environment...
    where py >nul 2>nul
    if %ERRORLEVEL%==0 (
        py -3 -m venv .venv
    ) else (
        python -m venv .venv
    )
    if errorlevel 1 (
        echo ERROR: Python 3 not found. Please install Python 3.10+ from python.org.
        pause
        exit /b 1
    )
)

echo [2/4] Installing backend dependencies...
.venv\Scripts\python.exe -m pip install -q --upgrade pip
.venv\Scripts\pip.exe install -q -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install backend dependencies.
    pause
    exit /b 1
)

echo [3/4] Installing frontend dependencies...
cd /d "%ROOT_DIR%frontend"
if not exist "node_modules" (
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install frontend dependencies. Check Node.js installation.
        pause
        exit /b 1
    )
)

echo [4/4] Starting Backend (8000) and Frontend (5173)...
start "Nexgile-TravAI Backend (8000)" cmd /k "cd /d ""%ROOT_DIR%backend"" && .venv\Scripts\uvicorn.exe main:app --reload --port 8000"
timeout /t 2 /nobreak >nul
start "Nexgile-TravAI Frontend (5173)" cmd /k "cd /d ""%ROOT_DIR%frontend"" && npm run dev"

echo.
echo ======================================================
echo   Nexgile-TravAI is launching!
echo   Frontend : http://localhost:5173
echo   Backend  : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo   Demo Password (all 9 roles): demo123
echo ======================================================
echo.
start "" http://localhost:5173
pause
