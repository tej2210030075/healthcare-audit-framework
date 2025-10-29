@echo off
echo ========================================
echo Healthcare Audit Framework - Demo Start
echo ========================================
echo.

echo 🚀 Starting all services...
echo ✅ Free version - no costs involved
echo.

echo 📊 Setting up demo data...
call node scripts/setup-free.js
if errorlevel 1 (
    echo ❌ Demo setup failed
    pause
    exit /b 1
)

echo 🖥️ Starting backend server...
start "Backend Server" cmd /k "npm start"

echo ⏳ Waiting for backend to start...
timeout /t 3 /nobreak > nul

echo 🤖 Starting AI engine...
start "AI Engine" cmd /k "cd ai-engine && python simple_main.py"

echo ⏳ Waiting for AI engine to start...
timeout /t 3 /nobreak > nul

echo 🌐 Starting frontend...
start "Frontend" cmd /k "cd frontend && npm start"

echo.
echo ✅ All services are starting!
echo.
echo 🌐 Dashboard will open at: http://localhost:3001
echo 🔐 Demo login: admin / admin123
echo.
echo 📊 Demo includes:
echo    - 3 sample patients
echo    - Medical records
echo    - Audit entries
echo    - AI analysis
echo    - Blockchain logging
echo.
echo 🛑 Press any key to stop all services
pause > nul

echo 🛑 Stopping all services...
taskkill /f /im node.exe 2>nul
taskkill /f /im python.exe 2>nul
echo ✅ All services stopped