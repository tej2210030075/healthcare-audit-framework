@echo off
title MongoDB Connection Checker
echo.
echo  ███╗   ███╗ ██████╗ ███╗   ██╗ ██████╗  ██████╗ ██████╗ ██████╗ 
echo  ████╗ ████║██╔═══██╗████╗  ██║██╔════╝ ██╔═══██╗██╔══██╗██╔══██╗
echo  ██╔████╔██║██║   ██║██╔██╗ ██║██║  ███╗██║   ██║██║  ██║██████╔╝
echo  ██║╚██╔╝██║██║   ██║██║╚██╗██║██║   ██║██║   ██║██║  ██║██╔══██╗
echo  ██║ ╚═╝ ██║╚██████╔╝██║ ╚████║╚██████╔╝╚██████╔╝██████╔╝██████╔╝
echo  ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝  ╚═════╝ ╚═════╝ ╚═════╝ 
echo.
echo                    Connection Test Suite
echo ========================================================================
echo.

REM Check if MongoDB service is installed
echo [1/5] Checking if MongoDB service is installed...
sc query MongoDB >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ MongoDB service is installed
    
    REM Check if MongoDB service is running
    echo [2/5] Checking if MongoDB service is running...
    sc query MongoDB | findstr "RUNNING" >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✅ MongoDB service is running
    ) else (
        echo ❌ MongoDB service is not running
        echo.
        echo 🔧 Starting MongoDB service...
        net start MongoDB >nul 2>&1
        if %errorlevel% equ 0 (
            echo ✅ MongoDB service started successfully
        ) else (
            echo ❌ Failed to start MongoDB service
            echo    You may need to run this as Administrator
            echo    Or start MongoDB manually
        )
    )
) else (
    echo ❌ MongoDB service is not installed
    echo.
    echo 💡 MongoDB Installation Options:
    echo    1. Download MongoDB Community Server from https://www.mongodb.com/download-center/community
    echo    2. Install MongoDB Compass (GUI tool)
    echo    3. Use MongoDB Atlas (cloud database)
    echo.
    pause
    exit /b 1
)

REM Check if MongoDB is listening on port 27017
echo [3/5] Checking if MongoDB is listening on port 27017...
netstat -ano | findstr :27017 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ MongoDB is listening on port 27017
) else (
    echo ❌ MongoDB is not listening on port 27017
    echo    MongoDB may be starting up or configured on a different port
)

REM Test MongoDB connection using Node.js
echo [4/5] Testing MongoDB connection...
if exist node_modules (
    node scripts\mongodb-connection-test.js
) else (
    echo ⚠️  Node modules not found. Installing dependencies...
    npm install --silent
    if %errorlevel% equ 0 (
        node scripts\mongodb-connection-test.js
    ) else (
        echo ❌ Failed to install dependencies
    )
)

REM Check MongoDB logs (if accessible)
echo [5/5] Checking MongoDB status...
if exist "C:\Program Files\MongoDB\Server\*\log\mongod.log" (
    echo 📄 Recent MongoDB log entries:
    for /f %%i in ('dir "C:\Program Files\MongoDB\Server\*\log\mongod.log" /s /b 2^>nul') do (
        echo    Log file: %%i
        tail -n 5 "%%i" 2>nul || echo    [Log file exists but cannot read last entries]
    )
) else (
    echo ℹ️  MongoDB log files not found in default location
)

echo.
echo ========================================================================
echo                           QUICK ACTIONS
echo ========================================================================
echo.
echo 🔧 MongoDB Service Commands:
echo    Start:   net start MongoDB
echo    Stop:    net stop MongoDB  
echo    Status:  sc query MongoDB
echo.
echo 🌐 MongoDB Connection URLs:
echo    Local:   mongodb://localhost:27017
echo    App DB:  mongodb://localhost:27017/ehr-audit
echo.
echo 📱 MongoDB Tools:
echo    Compass: MongoDB GUI client
echo    Shell:   mongo (command line)
echo.
echo 💡 Troubleshooting:
echo    1. Restart MongoDB service
echo    2. Check Windows Services (services.msc)
echo    3. Verify MongoDB installation
echo    4. Check firewall settings
echo    5. Try MongoDB Compass connection
echo.

pause