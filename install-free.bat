@echo off
echo ========================================
echo Healthcare Audit Framework - Free Setup
echo ========================================
echo.

echo 🔧 Installing Healthcare Audit Framework (Free Version)
echo ✅ No paid services required
echo ✅ Everything runs locally
echo.

echo 📦 Installing Node.js dependencies...
call npm install
if errorlevel 1 (
    echo ❌ Failed to install Node.js dependencies
    pause
    exit /b 1
)

echo 🐍 Installing Python dependencies...
cd ai-engine
call pip install -r requirements.txt
if errorlevel 1 (
    echo ❌ Failed to install Python dependencies
    echo 💡 Try: pip install flask pandas numpy scikit-learn
    cd ..
    pause
    exit /b 1
)
cd ..

echo 📁 Creating data directories...
if not exist "data\db" mkdir data\db
if not exist "logs" mkdir logs

echo 📋 Setting up environment...
if not exist ".env" copy ".env.example" ".env"

echo 🎉 Installation completed successfully!
echo.
echo 🚀 To start the system, run:
echo    npm run start-free
echo.
echo 🌐 Then visit: http://localhost:3001
echo 🔐 Login with: admin / admin123
echo.
pause