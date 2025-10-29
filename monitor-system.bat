@echo off
title EHR Audit Framework - System Monitor

:monitor
cls
echo ========================================================================
echo                        SYSTEM HEALTH MONITOR
echo ========================================================================
echo.

echo [%time%] Checking system health...
echo.

REM Check Backend
echo Backend API (Port 3000):
netstat -an | findstr :3000 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Backend: RUNNING
    curl -s http://localhost:3000/health >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✅ Backend Health: OK
    ) else (
        echo ❌ Backend Health: FAILED
    )
) else (
    echo ❌ Backend: NOT RUNNING
    echo 🔄 Attempting to restart backend...
    start "Backend" /min cmd /c "npm run dev"
)

echo.

REM Check Frontend
echo Frontend (Port 3001):
netstat -an | findstr :3001 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Frontend: RUNNING
) else (
    echo ❌ Frontend: NOT RUNNING
)

echo.

REM Check AI Engine
echo AI Engine (Port 8000):
netstat -an | findstr :8000 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ AI Engine: RUNNING
) else (
    echo ❌ AI Engine: NOT RUNNING
)

echo.
echo ========================================================================
echo Press 'q' to quit, 'r' to restart all services, or wait 30 seconds...
echo ========================================================================

choice /c qr /n /t 30 /d r >nul
if errorlevel 2 goto restart
if errorlevel 1 goto end
goto monitor

:restart
echo Restarting all services...
taskkill /IM node.exe /F >nul 2>&1
taskkill /IM python.exe /F >nul 2>&1
timeout /t 3 /nobreak >nul
start "Backend" /min cmd /c "npm run dev"
start "AI Engine" /min cmd /c "cd ai-engine && venv\Scripts\activate.bat && python main.py"
start "Frontend" /min cmd /c "cd frontend && npm start"
goto monitor

:end
echo Monitoring stopped.
pause