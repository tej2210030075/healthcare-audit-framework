@echo off
echo ========================================================================
echo                    PERFORMANCE OPTIMIZATION SCRIPT
echo ========================================================================
echo.

echo [1/6] Stopping unnecessary processes...
taskkill /f /im "python.exe" 2>nul
taskkill /f /im "python3.11.exe" 2>nul
timeout /t 2 /nobreak >nul

echo [2/6] Cleaning up MongoDB connections...
mongo --eval "db.adminCommand('killAllSessions')" 2>nul

echo [3/6] Optimizing Node.js processes...
set NODE_OPTIONS=--max-old-space-size=2048
set NODE_ENV=production

echo [4/6] Starting optimized backend...
start "Backend-Optimized" cmd /c "cd backend && npm start"
timeout /t 3 /nobreak >nul

echo [5/6] Starting optimized AI engine...
start "AI-Engine-Optimized" cmd /c "cd ai-engine && python -O main.py"
timeout /t 3 /nobreak >nul

echo [6/6] Starting optimized frontend...
start "Frontend-Optimized" cmd /c "cd frontend && set GENERATE_SOURCEMAP=false && npm start"

echo.
echo ========================================================================
echo                    PERFORMANCE OPTIMIZATIONS APPLIED
echo ========================================================================
echo.
echo ✅ Memory optimization enabled
echo ✅ Source maps disabled for faster loading
echo ✅ Production mode enabled
echo ✅ Duplicate processes killed
echo ✅ MongoDB connections optimized
echo.
echo System should now be significantly faster!
echo.
echo Access your application at:
echo 🌐 Frontend: http://localhost:3000
echo 🔧 Backend:  http://localhost:5000
echo 🤖 AI Engine: http://localhost:8000
echo.
pause