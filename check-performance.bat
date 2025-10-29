@echo off
echo ========================================================================
echo                    SYSTEM PERFORMANCE ANALYSIS
echo ========================================================================
echo.

echo 🔍 Checking running processes...
echo.
powershell -Command "Get-Process | Where-Object {$_.ProcessName -match 'node|python|mongod'} | Select-Object ProcessName, CPU, @{Name='Memory(MB)';Expression={[math]::Round($_.WorkingSet/1MB,2)}}, Id | Format-Table -AutoSize"

echo.
echo 🌐 Checking port usage...
netstat -an | findstr ":3000 :3001 :5000 :8000"

echo.
echo 💾 Memory usage:
powershell -Command "Get-WmiObject -Class Win32_OperatingSystem | Select-Object @{Name='Total RAM (GB)';Expression={[math]::Round($_.TotalVisibleMemorySize/1MB,2)}}, @{Name='Free RAM (GB)';Expression={[math]::Round($_.FreePhysicalMemory/1MB,2)}}"

echo.
echo 🔧 Performance recommendations:
echo.
echo ✅ If you see multiple Python processes, run: optimize-performance.bat
echo ✅ If memory usage is high, restart the system
echo ✅ For production, consider using Supabase for database
echo ✅ Enable React production build for faster loading
echo.
pause