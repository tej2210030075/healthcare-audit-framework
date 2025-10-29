@echo off
echo ========================================================================
echo                    FAST STARTUP - OPTIMIZED PERFORMANCE
echo ========================================================================
echo.

echo 🚀 Starting system in FAST mode...
echo.

REM Kill any existing processes to prevent conflicts
taskkill /f /im "node.exe" 2>nul
taskkill /f /im "python.exe" 2>nul
taskkill /f /im "python3.11.exe" 2>nul
timeout /t 2 /nobreak >nul

REM Set performance environment variables
set NODE_ENV=production
set NODE_OPTIONS=--max-old-space-size=1024
set GENERATE_SOURCEMAP=false
set REACT_APP_FAST_REFRESH=false

echo [1/3] Starting Backend (Optimized)...
start "Backend-Fast" cmd /c "cd backend && node server.js"
timeout /t 2 /nobreak >nul

echo [2/3] Starting AI Engine (Lightweight)...
start "AI-Fast" cmd /c "cd ai-engine && python -O main.py"
timeout /t 2 /nobreak >nul

echo [3/3] Starting Frontend (Production Mode)...
start "Frontend-Fast" cmd /c "cd frontend && npm run build && serve -s build -l 3000"

echo.
echo ========================================================================
echo                    FAST MODE ACTIVATED! 🚀
echo ========================================================================
echo.
echo ✅ Production optimizations enabled
echo ✅ Memory usage minimized
echo ✅ Source maps disabled
echo ✅ Fast refresh disabled
echo ✅ Single process per service
echo.
echo 🌐 Access your application at: http://localhost:3000
echo.
echo This should be MUCH faster now!
echo.
pause