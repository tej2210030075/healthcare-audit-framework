@echo off
title EHR Audit System - Complete Startup
color 0A

echo.
echo ========================================================================
echo           EXPLAINABLE AI EHR AUDIT SYSTEM - COMPLETE STARTUP
echo ========================================================================
echo.
echo Starting all system components...
echo.

REM Step 1: Start MongoDB (if not running)
echo [1/5] Starting MongoDB...
net start MongoDB >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ MongoDB started successfully
) else (
    echo ⚠️ MongoDB may already be running or needs manual start
)

REM Step 2: Start Backend API
echo.
echo [2/5] Starting Backend API (Port 3000)...
start "Backend API" cmd /k "npm start"
timeout /t 3 /nobreak >nul

REM Step 3: Start AI Engine
echo.
echo [3/5] Starting AI Engine (Port 8000)...
start "AI Engine" cmd /k "ai-engine\venv\Scripts\activate.bat && python ai-engine\main.py"
timeout /t 5 /nobreak >nul

REM Step 4: Start Frontend
echo.
echo [4/5] Starting Frontend (Port 3001)...
start "Frontend" cmd /k "cd frontend && npm start"
timeout /t 3 /nobreak >nul

REM Step 5: Wait and check services
echo.
echo [5/5] Checking service status...
timeout /t 10 /nobreak >nul

echo.
echo ========================================================================
echo                           SYSTEM STATUS CHECK
echo ========================================================================

REM Check Backend
curl -s http://localhost:3000/health >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Backend API: Running on http://localhost:3000
) else (
    echo ❌ Backend API: Not responding
)

REM Check AI Engine
curl -s http://localhost:8000/health >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ AI Engine: Running on http://localhost:8000
) else (
    echo ❌ AI Engine: Not responding
)

REM Check Frontend (approximate)
netstat -an | find "3001" >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Frontend: Running on http://localhost:3001
) else (
    echo ⚠️ Frontend: May still be starting...
)

echo.
echo ========================================================================
echo                        SYSTEM ACCESS POINTS
echo ========================================================================
echo.
echo 🌐 Web Interfaces:
echo    • Frontend Dashboard:  http://localhost:3001
echo    • API Documentation:   http://localhost:8000/docs
echo    • Backend Health:      http://localhost:3000/health
echo    • AI Engine Health:    http://localhost:8000/health
echo.
echo 🧠 AI Features Available:
echo    • Real-time Anomaly Detection
echo    • SHAP-based Explainable AI
echo    • Risk Assessment & Classification
echo    • Feature Importance Analysis
echo    • Behavioral Pattern Recognition
echo.
echo 🔒 Security Features:
echo    • Blockchain Audit Logging
echo    • Role-based Access Control
echo    • HIPAA Compliance
echo    • Immutable Audit Trail
echo.
echo 📊 System Components:
echo    • MongoDB Database
echo    • Node.js Backend API
echo    • Python AI Engine with SHAP
echo    • React Frontend Dashboard
echo    • Blockchain Integration
echo.
echo ========================================================================
echo                           QUICK ACTIONS
echo ========================================================================
echo.
echo Press any key to open the system dashboard in your browser...
pause >nul

REM Open the main dashboard
start http://localhost:3001

echo.
echo System is now running! Check the opened browser window.
echo.
echo To stop all services, close the terminal windows or run: stop-all.bat
echo.
pause