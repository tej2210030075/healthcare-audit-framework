@echo off
title EHR Audit Framework - Complete Setup & Launch
color 0A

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
echo                        COMPLETE SYSTEM SETUP
echo ========================================================================
echo.

REM Step 1: System Requirements Check
echo [STEP 1/10] Checking System Requirements...
echo ----------------------------------------
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js not found
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do echo ✅ Node.js: %%i
)

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python not found
    echo Please install Python from https://python.org/
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('python --version') do echo ✅ Python: %%i
)

echo ✅ System requirements met
echo.

REM Step 2: Clean Previous Processes
echo [STEP 2/10] Cleaning Previous Processes...
echo ------------------------------------------
taskkill /IM node.exe /F >nul 2>&1
taskkill /IM python.exe /F >nul 2>&1
echo ✅ Previous processes cleaned
echo.

REM Step 3: Install Dependencies
echo [STEP 3/10] Installing Dependencies...
echo -------------------------------------
if not exist node_modules (
    echo Installing Node.js dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install Node.js dependencies
        pause
        exit /b 1
    )
) else (
    echo ✅ Node.js dependencies already installed
)

if not exist frontend\node_modules (
    echo Installing Frontend dependencies...
    cd frontend
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install frontend dependencies
        pause
        exit /b 1
    )
    cd ..
) else (
    echo ✅ Frontend dependencies already installed
)

echo Installing Python AI dependencies...
cd ai-engine
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet
cd ..
echo ✅ All dependencies installed
echo.

REM Step 4: Environment Setup
echo [STEP 4/10] Setting Up Environment...
echo ------------------------------------
if not exist .env (
    copy .env.example .env >nul
    echo ✅ Environment file created
) else (
    echo ✅ Environment file exists
)

if not exist logs mkdir logs
echo ✅ Logs directory ready
echo.

REM Step 5: MongoDB Check
echo [STEP 5/10] Checking MongoDB...
echo ------------------------------
call check-mongodb.bat
echo.

REM Step 6: Sample Data Setup
echo [STEP 6/10] Setting Up Sample Data...
echo ------------------------------------
node scripts\seed-sample-patients.js
echo ✅ Sample patient data loaded
echo.

REM Step 7: Blockchain Check
echo [STEP 7/10] Checking Blockchain Integration...
echo ---------------------------------------------
call check-blockchain.bat
echo.

REM Step 8: Start Services
echo [STEP 8/10] Starting All Services...
echo -----------------------------------
echo 🚀 Starting AI Engine (SHAP-based XAI)...
start "AI Engine" /min cmd /c "cd ai-engine && venv\Scripts\activate.bat && python main.py"

timeout /t 3 /nobreak >nul

echo 🚀 Starting Backend API...
start "Backend API" /min cmd /c "npm run dev"

timeout /t 5 /nobreak >nul

echo 🚀 Starting Frontend...
start "Frontend" /min cmd /c "cd frontend && npm start"

echo ✅ All services starting...
echo.

REM Step 9: Health Check
echo [STEP 9/10] Running System Health Check...
echo -----------------------------------------
timeout /t 10 /nobreak >nul
node scripts\system-health-check.js
echo.

REM Step 10: Launch Application
echo [STEP 10/10] Launching Application...
echo ------------------------------------
echo 🌐 Opening application in browser...
timeout /t 5 /nobreak >nul
start http://localhost:3001

echo.
echo ========================================================================
echo                            🎉 SETUP COMPLETE! 🎉
echo ========================================================================
echo.
echo 🌐 Application URL: http://localhost:3001
echo 🔐 Default Login:   admin / secret123
echo.
echo 📊 Service Status:
netstat -ano | findstr :3000 >nul 2>&1 && echo    ✅ Backend API (Port 3000) || echo    ❌ Backend API (Port 3000)
netstat -ano | findstr :3001 >nul 2>&1 && echo    ✅ Frontend (Port 3001) || echo    ❌ Frontend (Port 3001)
netstat -ano | findstr :8000 >nul 2>&1 && echo    ✅ AI Engine (Port 8000) || echo    ❌ AI Engine (Port 8000)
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
echo    • Immutable Audit Logs (Mock Mode)
echo    • Smart Contract Integration
echo    • Integrity Verification
echo.
echo 📋 Quick Actions:
echo    • Test Backend:    check-backend.bat
echo    • Test MongoDB:    check-mongodb.bat
echo    • Test Blockchain: check-blockchain.bat
echo    • Stop All:        stop-all.bat
echo.
echo 🛑 To stop all services: run stop-all.bat
echo 📋 For help: check README.md or COMPLETE-SYSTEM-STRUCTURE.md
echo.

REM Monitor services
echo Press any key to start monitoring services...
pause >nul

:monitor
cls
echo ========================================================================
echo                        SERVICE MONITORING DASHBOARD
echo ========================================================================
echo.
echo 📊 Real-time Service Status:
netstat -ano | findstr :3000 >nul 2>&1 && (
    echo ✅ Backend API (Port 3000) - RUNNING
) || (
    echo ❌ Backend API (Port 3000) - STOPPED
)

netstat -ano | findstr :3001 >nul 2>&1 && (
    echo ✅ Frontend (Port 3001) - RUNNING
) || (
    echo ❌ Frontend (Port 3001) - STOPPED
)

netstat -ano | findstr :8000 >nul 2>&1 && (
    echo ✅ AI Engine (Port 8000) - RUNNING
) || (
    echo ❌ AI Engine (Port 8000) - STOPPED
)

Get-Service -Name "*mongo*" -ErrorAction SilentlyContinue | findstr "Running" >nul 2>&1 && (
    echo ✅ MongoDB Service - RUNNING
) || (
    echo ❌ MongoDB Service - STOPPED
)

echo.
echo 🌐 Application Links:
echo    • Main App:     http://localhost:3001
echo    • Backend API:  http://localhost:3000/health
echo    • AI Engine:    http://localhost:8000/health
echo.
echo 📊 Quick Tests:
echo    [1] Test Backend Health
echo    [2] Test MongoDB Connection  
echo    [3] Test Blockchain Integration
echo    [4] Run Full System Health Check
echo    [5] Open Application in Browser
echo    [6] View System Logs
echo    [R] Restart All Services
echo    [Q] Quit Monitoring
echo.
set /p choice="Select option (1-6, R, Q): "

if /i "%choice%"=="1" (
    echo.
    echo Running backend health check...
    call check-backend.bat
    pause
    goto monitor
)

if /i "%choice%"=="2" (
    echo.
    echo Running MongoDB connection test...
    node scripts\mongodb-connection-test.js
    pause
    goto monitor
)

if /i "%choice%"=="3" (
    echo.
    echo Running blockchain integration test...
    node scripts\blockchain-test.js
    pause
    goto monitor
)

if /i "%choice%"=="4" (
    echo.
    echo Running full system health check...
    node scripts\system-health-check.js
    pause
    goto monitor
)

if /i "%choice%"=="5" (
    echo.
    echo Opening application in browser...
    start http://localhost:3001
    goto monitor
)

if /i "%choice%"=="6" (
    echo.
    echo Recent log entries:
    if exist logs\combined.log (
        echo === Backend Logs ===
        powershell "Get-Content logs\combined.log -Tail 10"
    )
    if exist logs\ai-service.log (
        echo === AI Engine Logs ===
        powershell "Get-Content logs\ai-service.log -Tail 5"
    )
    pause
    goto monitor
)

if /i "%choice%"=="R" (
    echo.
    echo Restarting all services...
    call stop-all.bat
    timeout /t 3 /nobreak >nul
    
    echo Starting services...
    start "AI Engine" /min cmd /c "cd ai-engine && venv\Scripts\activate.bat && python main.py"
    timeout /t 3 /nobreak >nul
    start "Backend API" /min cmd /c "npm run dev"
    timeout /t 5 /nobreak >nul
    start "Frontend" /min cmd /c "cd frontend && npm start"
    
    echo Services restarted!
    timeout /t 3 /nobreak >nul
    goto monitor
)

if /i "%choice%"=="Q" (
    echo.
    echo Monitoring stopped. Services are still running.
    echo Use stop-all.bat to stop all services.
    pause
    exit /b 0
)

timeout /t 30 /nobreak >nul
goto monitor