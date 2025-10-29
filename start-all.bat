@echo off
echo ========================================
echo EHR Audit Framework - Complete Startup
echo ========================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python from https://python.org/
    pause
    exit /b 1
)

REM Check if MongoDB is running
echo Checking MongoDB connection...
netstat -an | findstr :27017 >nul 2>&1
if %errorlevel% neq 0 (
    echo WARNING: MongoDB doesn't appear to be running on port 27017
    echo Please start MongoDB service or check connection
    echo Continuing anyway...
    echo.
)

REM Kill any existing Node.js processes
echo Cleaning up existing processes...
taskkill /IM node.exe /F >nul 2>&1
taskkill /IM python.exe /F >nul 2>&1

REM Install dependencies if needed
if not exist node_modules (
    echo Installing Node.js dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install Node.js dependencies
        pause
        exit /b 1
    )
)

if not exist frontend\node_modules (
    echo Installing Frontend dependencies...
    cd frontend
    call npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install frontend dependencies
        pause
        exit /b 1
    )
    cd ..
)

REM Setup Python AI Engine
echo Setting up AI Engine...
cd ai-engine
if not exist venv (
    echo Creating Python virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Installing Python dependencies...
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ERROR: Failed to install Python dependencies
    pause
    exit /b 1
)

cd ..

REM Setup environment file
if not exist .env (
    echo Creating environment file...
    copy .env.example .env
)

REM Seed sample data
echo Setting up sample patient data...
node scripts\seed-sample-patients.js

REM Create logs directory
if not exist logs mkdir logs

echo.
echo ========================================
echo Starting All Services
echo ========================================
echo.

REM Start AI Engine in background
echo Starting AI Engine on port 8000...
start "AI Engine" cmd /c "cd ai-engine && venv\Scripts\activate.bat && python main.py"

REM Wait a moment for AI engine to start
timeout /t 3 /nobreak >nul

REM Start Backend in background
echo Starting Backend API on port 3000...
start "Backend API" cmd /c "npm run dev"

REM Wait a moment for backend to start
timeout /t 5 /nobreak >nul

REM Start Frontend in background
echo Starting Frontend on port 3001...
start "Frontend" cmd /c "cd frontend && npm start"

echo.
echo ========================================
echo All Services Started!
echo ========================================
echo.
echo Services running:
echo - AI Engine: http://localhost:8000
echo - Backend API: http://localhost:3000
echo - Frontend: http://localhost:3001
echo.
echo Default login credentials:
echo Username: admin
echo Password: secret123
echo.
echo Press any key to open the application in your browser...
pause >nul

REM Open browser
start http://localhost:3001

echo.
echo Application opened in browser!
echo.
echo To stop all services, close this window or press Ctrl+C
echo Then run: taskkill /IM node.exe /F && taskkill /IM python.exe /F
echo.

REM Keep the script running
:loop
timeout /t 30 /nobreak >nul
goto loop