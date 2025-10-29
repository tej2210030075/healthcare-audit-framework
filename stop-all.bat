@echo off
echo ========================================
echo EHR Audit Framework - Stopping Services
echo ========================================
echo.

echo Stopping all Node.js processes...
taskkill /IM node.exe /F >nul 2>&1

echo Stopping all Python processes...
taskkill /IM python.exe /F >nul 2>&1

echo Stopping any remaining processes on ports 3000, 3001, 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3001') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000') do taskkill /PID %%a /F >nul 2>&1

echo.
echo All services stopped!
echo.
pause