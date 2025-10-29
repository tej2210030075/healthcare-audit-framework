@echo off
echo.
echo ========================================================================
echo                        COMPLETE SYSTEM STATUS CHECK
echo ========================================================================
echo.

echo [1/4] Checking MongoDB...
echo.
call .\check-mongodb.bat
echo.

echo [2/4] Checking Backend API...
echo.
call .\check-backend.bat
echo.

echo [3/4] Checking AI Engine...
echo.
call .\check-ai-engine.bat
echo.

echo [4/4] Checking Blockchain Service...
echo.
call .\check-blockchain.bat
echo.

echo ========================================================================
echo                           SYSTEM SUMMARY
echo ========================================================================
echo.
echo Services Status:
curl -s http://localhost:3000/health >nul 2>&1 && echo ✅ Backend API (Port 3000) - RUNNING || echo ❌ Backend API (Port 3000) - NOT RUNNING
curl -s http://localhost:8000/health >nul 2>&1 && echo ✅ AI Engine (Port 8000) - RUNNING || echo ❌ AI Engine (Port 8000) - NOT RUNNING
echo.
echo Database Status:
mongo --eval "db.adminCommand('ismaster')" >nul 2>&1 && echo ✅ MongoDB - RUNNING || echo ❌ MongoDB - NOT RUNNING
echo.
echo ========================================================================
echo                    EXPLAINABLE AI EHR AUDIT SYSTEM
echo ========================================================================
echo.
echo 🔗 Access Points:
echo    • Backend API:     http://localhost:3000
echo    • AI Engine:       http://localhost:8000
echo    • API Docs:        http://localhost:8000/docs
echo    • Frontend:        http://localhost:3001 (if running)
echo.
echo 🧠 AI Features Available:
echo    • SHAP-based Explainable AI
echo    • Real-time Anomaly Detection
echo    • Feature Importance Analysis
echo    • Risk Assessment & Classification
echo    • Behavioral Pattern Recognition
echo    • Interactive Visualizations
echo.
echo 🔒 Security Features:
echo    • Blockchain Audit Logging
echo    • Role-based Access Control
echo    • HIPAA Compliance
echo    • Immutable Audit Trail
echo.
pause