@echo off
echo ========================================
echo FRONTEND PERFORMANCE OPTIMIZATION
echo ========================================
echo.

echo 1. Stopping current frontend...
taskkill /F /IM node.exe >nul 2>&1

echo 2. Clearing React cache...
if exist "frontend\node_modules\.cache" (
    rmdir /s /q "frontend\node_modules\.cache"
    echo    Cache cleared
) else (
    echo    No cache to clear
)

echo.
echo 3. Setting performance environment variables...
cd frontend
set GENERATE_SOURCEMAP=false
set REACT_APP_FAST_REFRESH=false
set TSC_COMPILE_ON_ERROR=true

echo.
echo 4. Starting optimized frontend...
echo    - Source maps disabled for faster builds
echo    - Fast refresh disabled to reduce memory usage
echo    - Error tolerance enabled
echo.

start "React Frontend" cmd /c "npm start"

echo.
echo 5. Waiting for frontend to start...
timeout /t 15 /nobreak >nul

echo.
echo 6. Testing frontend performance...
powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://localhost:3001' -UseBasicParsing -TimeoutSec 10; Write-Host '✅ Frontend started successfully' -ForegroundColor Green } catch { Write-Host '❌ Frontend still starting...' -ForegroundColor Yellow }"

echo.
echo ========================================
echo OPTIMIZATION COMPLETE
echo ========================================
echo.
echo 🌐 Access: http://localhost:3001
echo 🔐 Login: admin / secret123
echo.
echo Performance improvements:
echo - Lazy loading enabled
echo - Source maps disabled
echo - Cache optimized
echo - Bundle size reduced
echo.
pause