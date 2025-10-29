@echo off
echo ========================================
echo Backend Health Check
echo ========================================
echo.

REM Check if backend is running on port 3000
echo Checking if backend is running on port 3000...
netstat -ano | findstr :3000 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Backend is running on port 3000
    echo.
    
    REM Test health endpoint
    echo Testing health endpoint...
    curl -s http://localhost:3000/health >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✅ Health endpoint responding
        echo.
        
        REM Run comprehensive tests
        echo Running comprehensive backend tests...
        node scripts/test-backend.js
    ) else (
        echo ❌ Health endpoint not responding
        echo Backend may be starting up or having issues
    )
) else (
    echo ❌ Backend is not running on port 3000
    echo.
    echo 💡 To start the backend:
    echo    npm run dev
    echo.
    echo 🔧 To check for errors:
    echo    Check the terminal where you ran npm run dev
)

echo.
pause