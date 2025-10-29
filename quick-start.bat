@echo off
title EHR Audit Framework - Quick Start

echo.
echo  ███████╗██╗  ██╗██████╗      █████╗ ██╗   ██╗██████╗ ██╗████████╗
echo  ██╔════╝██║  ██║██╔══██╗    ██╔══██╗██║   ██║██╔══██╗██║╚══██╔══╝
echo  █████╗  ███████║██████╔╝    ███████║██║   ██║██║  ██║██║   ██║   
echo  ██╔══╝  ██╔══██║██╔══██╗    ██╔══██║██║   ██║██║  ██║██║   ██║   
echo  ███████╗██║  ██║██║  ██║    ██║  ██║╚██████╔╝██████╔╝██║   ██║   
echo  ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝    ╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ╚═╝   ╚═╝   
echo.
echo            AI-Driven Blockchain Framework for EHR Auditing
echo                    with SHAP-based Explainable AI
echo.
echo ========================================================================
echo.

REM Check system requirements
echo [1/6] Checking system requirements...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js not found. Please install from https://nodejs.org/
    pause
    exit /b 1
)

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python not found. Please install from https://python.org/
    pause
    exit /b 1
)

echo ✅ System requirements met

REM Clean up any existing processes
echo [2/6] Cleaning up existing processes...
taskkill /IM node.exe /F >nul 2>&1
taskkill /IM python.exe /F >nul 2>&1
echo ✅ Cleanup completed

REM Install dependencies
echo [3/6] Installing dependencies...
if not exist node_modules (
    echo Installing Node.js dependencies...
    call npm install --silent
)

if not exist frontend\node_modules (
    echo Installing frontend dependencies...
    cd frontend
    call npm install --silent
    cd ..
)

echo Installing Python AI dependencies...
cd ai-engine
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet
cd ..

echo ✅ Dependencies installed

REM Setup configuration
echo [4/6] Setting up configuration...
if not exist .env (
    copy .env.example .env >nul
    echo ✅ Environment file created
) else (
    echo ✅ Environment file exists
)

if not exist logs mkdir logs
echo ✅ Configuration ready

REM Setup sample data
echo [5/6] Setting up sample data...
node scripts\seed-sample-patients.js >nul 2>&1
echo ✅ Sample data loaded

REM Start services
echo [6/6] Starting services...
echo.
echo 🚀 Starting AI Engine (SHAP-based XAI)...
start "AI Engine" /min cmd /c "cd ai-engine && venv\Scripts\activate.bat && python main.py"

timeout /t 3 /nobreak >nul

echo 🚀 Starting Backend API...
start "Backend API" /min cmd /c "npm run dev"

timeout /t 5 /nobreak >nul

echo 🚀 Starting Frontend...
start "Frontend" /min cmd /c "cd frontend && npm start"

echo.
echo ========================================================================
echo                            🎉 STARTUP COMPLETE! 🎉
echo ========================================================================
echo.
echo 🌐 Application URL: http://localhost:3001
echo 🔐 Default Login:   admin / secret123
echo.
echo 📊 Service Endpoints:
echo    • Frontend:    http://localhost:3001
echo    • Backend API: http://localhost:3000
echo    • AI Engine:   http://localhost:8000
echo.
echo 🤖 AI Features Available:
echo    • SHAP-based Explainable AI
echo    • Real-time Anomaly Detection  
echo    • Behavioral Pattern Analysis
echo    • Risk Assessment & Scoring
echo.
echo 🏥 EHR System Features:
echo    • Patient Search & Management
echo    • Medical Records Access
echo    • Audit Trail Logging
echo    • Compliance Reporting
echo.
echo ⛓️  Blockchain Features:
echo    • Immutable Audit Logs
echo    • Smart Contract Automation
echo    • Integrity Verification
echo.
echo ========================================================================
echo.

REM Wait for services to start
echo Waiting for services to initialize...
timeout /t 10 /nobreak >nul

REM Run health check
echo Running system health check...
node scripts\system-health-check.js

echo.
echo 🌐 Opening application in your browser...
start http://localhost:3001

echo.
echo ========================================================================
echo                              READY TO USE!
echo ========================================================================
echo.
echo 💡 Quick Start Guide:
echo    1. Login with admin/secret123
echo    2. Navigate to EHR System to search patients
echo    3. View Dashboard for real-time analytics
echo    4. Check Anomaly Detection for AI insights
echo    5. Explore Explainable AI for SHAP analysis
echo.
echo 🛑 To stop all services: run stop-all.bat
echo 📋 For help: check README.md or EHR-AUDIT-SYSTEM-OVERVIEW.md
echo.
echo Press any key to continue monitoring services...
pause >nul

REM Monitor services
:monitor
cls
echo ========================================================================
echo                        SERVICE MONITORING
echo ========================================================================
echo.
echo Services Status:
netstat -an | findstr :3000 >nul 2>&1 && echo ✅ Backend API (Port 3000) || echo ❌ Backend API (Port 3000)
netstat -an | findstr :3001 >nul 2>&1 && echo ✅ Frontend (Port 3001) || echo ❌ Frontend (Port 3001)
netstat -an | findstr :8000 >nul 2>&1 && echo ✅ AI Engine (Port 8000) || echo ❌ AI Engine (Port 8000)
echo.
echo Press 'q' to quit monitoring, 'r' to restart services, or any key to refresh...
choice /c qr /n /t 30 /d r >nul
if errorlevel 2 goto restart
if errorlevel 1 goto end
goto monitor

:restart
echo Restarting services...
call stop-all.bat
timeout /t 2 /nobreak >nul
call start-all.bat
goto monitor

:end
echo.
echo Monitoring stopped. Services are still running.
echo Use stop-all.bat to stop all services.
pause