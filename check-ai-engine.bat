@echo off
title AI Engine Health Check
echo.
echo   █████╗ ██╗    ███████╗███╗   ██╗ ██████╗ ██╗███╗   ██╗███████╗
echo  ██╔══██╗██║    ██╔════╝████╗  ██║██╔════╝ ██║████╗  ██║██╔════╝
echo  ███████║██║    █████╗  ██╔██╗ ██║██║  ███╗██║██╔██╗ ██║█████╗  
echo  ██╔══██║██║    ██╔══╝  ██║╚██╗██║██║   ██║██║██║╚██╗██║██╔══╝  
echo  ██║  ██║██║    ███████╗██║ ╚████║╚██████╔╝██║██║ ╚████║███████╗
echo  ╚═╝  ╚═╝╚═╝    ╚══════╝╚═╝  ╚═══╝ ╚═════╝ ╚═╝╚═╝  ╚═══╝╚══════╝
echo.
echo                    SHAP-based Explainable AI Engine
echo ========================================================================
echo.

REM Check if AI Engine is running on port 8000
echo [1/8] Checking if AI Engine is running...
netstat -ano | findstr :8000 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ AI Engine is running on port 8000
    
    REM Get process details
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000') do (
        for /f "tokens=1" %%b in ('tasklist /fi "PID eq %%a" /fo csv /nh') do (
            echo    Process: %%b (PID: %%a)
        )
    )
) else (
    echo ❌ AI Engine is not running on port 8000
    echo.
    echo 💡 To start AI Engine:
    echo    cd ai-engine
    echo    venv\Scripts\activate.bat
    echo    python main.py
    echo.
)

REM Check Python installation
echo.
echo [2/8] Checking Python installation...
python --version >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('python --version') do echo ✅ Python: %%i
) else (
    echo ❌ Python not found
    echo Please install Python from https://python.org/
)

REM Check virtual environment
echo.
echo [3/8] Checking Python virtual environment...
if exist "ai-engine\venv" (
    echo ✅ Virtual environment exists
    if exist "ai-engine\venv\Scripts\python.exe" (
        echo ✅ Virtual environment is properly configured
    ) else (
        echo ⚠️  Virtual environment may be corrupted
    )
) else (
    echo ❌ Virtual environment not found
    echo Creating virtual environment...
    cd ai-engine
    python -m venv venv
    if %errorlevel% equ 0 (
        echo ✅ Virtual environment created
    ) else (
        echo ❌ Failed to create virtual environment
    )
    cd ..
)

REM Check Python dependencies
echo.
echo [4/8] Checking Python dependencies...
cd ai-engine
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
    
    echo Checking core dependencies...
    python -c "import fastapi; print('✅ FastAPI:', fastapi.__version__)" 2>nul || echo ❌ FastAPI not installed
    python -c "import pandas; print('✅ Pandas:', pandas.__version__)" 2>nul || echo ❌ Pandas not installed
    python -c "import numpy; print('✅ NumPy:', numpy.__version__)" 2>nul || echo ❌ NumPy not installed
    python -c "import sklearn; print('✅ Scikit-learn:', sklearn.__version__)" 2>nul || echo ❌ Scikit-learn not installed
    
    echo Checking SHAP and XAI dependencies...
    python -c "import shap; print('✅ SHAP:', shap.__version__)" 2>nul || echo ❌ SHAP not installed
    python -c "import xgboost; print('✅ XGBoost:', xgboost.__version__)" 2>nul || echo ❌ XGBoost not installed
    python -c "import lightgbm; print('✅ LightGBM:', lightgbm.__version__)" 2>nul || echo ❌ LightGBM not installed
    python -c "import lime; print('✅ LIME:', lime.__version__)" 2>nul || echo ❌ LIME not installed
    
    echo Checking visualization dependencies...
    python -c "import matplotlib; print('✅ Matplotlib:', matplotlib.__version__)" 2>nul || echo ❌ Matplotlib not installed
    python -c "import plotly; print('✅ Plotly:', plotly.__version__)" 2>nul || echo ❌ Plotly not installed
) else (
    echo ❌ Cannot activate virtual environment
)
cd ..

REM Check AI Engine files
echo.
echo [5/8] Checking AI Engine files...
if exist "ai-engine\main.py" (
    echo ✅ main.py found
) else (
    echo ❌ main.py not found
)

if exist "ai-engine\anomaly_detector.py" (
    echo ✅ anomaly_detector.py found
) else (
    echo ❌ anomaly_detector.py not found
)

if exist "ai-engine\explainable_ai.py" (
    echo ✅ explainable_ai.py found
) else (
    echo ❌ explainable_ai.py not found
)

if exist "ai-engine\shap_explainer.py" (
    echo ✅ shap_explainer.py found (SHAP XAI)
) else (
    echo ❌ shap_explainer.py not found
)

if exist "ai-engine\requirements.txt" (
    echo ✅ requirements.txt found
) else (
    echo ❌ requirements.txt not found
)

REM Test AI Engine API endpoints
echo.
echo [6/8] Testing AI Engine API endpoints...
curl -s http://localhost:8000/health >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Health endpoint responding
    
    REM Test other endpoints
    curl -s http://localhost:8000/docs >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✅ API documentation available at http://localhost:8000/docs
    ) else (
        echo ⚠️  API documentation not accessible
    )
    
    curl -s http://localhost:8000/metrics >nul 2>&1
    if %errorlevel% equ 0 (
        echo ✅ Metrics endpoint responding
    ) else (
        echo ⚠️  Metrics endpoint not responding (may need authentication)
    )
    
) else (
    echo ❌ AI Engine API not responding
    echo    The service may be starting up or having issues
)

REM Check AI Engine logs
echo.
echo [7/8] Checking AI Engine logs...
if exist "logs\ai-service.log" (
    echo ✅ AI service log file found
    echo Recent log entries:
    powershell "Get-Content logs\ai-service.log -Tail 5" 2>nul || echo    [Cannot read log file]
) else (
    echo ⚠️  AI service log file not found
)

REM Run comprehensive AI Engine test
echo.
echo [8/8] Running comprehensive AI Engine test...
if exist node_modules (
    node scripts\test-ai-engine.js 2>nul || echo ⚠️  AI Engine test script not available
) else (
    echo ⚠️  Node modules not found, skipping comprehensive test
)

echo.
echo ========================================================================
echo                           AI ENGINE STATUS
echo ========================================================================
echo.

REM Summary
netstat -ano | findstr :8000 >nul 2>&1
if %errorlevel% equ 0 (
    echo 🎉 AI Engine Status: RUNNING
    echo.
    echo 🤖 Available AI Features:
    echo    • SHAP-based Explainable AI
    echo    • Anomaly Detection (Isolation Forest, XGBoost, LightGBM)
    echo    • Feature Importance Analysis
    echo    • Risk Level Assessment
    echo    • Behavioral Pattern Recognition
    echo    • Model Retraining Capabilities
    echo.
    echo 🌐 API Endpoints:
    echo    • Health Check:     http://localhost:8000/health
    echo    • API Docs:         http://localhost:8000/docs
    echo    • Analyze:          POST http://localhost:8000/analyze
    echo    • Explain:          POST http://localhost:8000/explain
    echo    • Global Explain:   GET http://localhost:8000/global-explanations
    echo    • SHAP Plots:       POST http://localhost:8000/shap-plots
    echo    • Retrain:          POST http://localhost:8000/retrain
    echo.
) else (
    echo ❌ AI Engine Status: NOT RUNNING
    echo.
    echo 🔧 To start AI Engine:
    echo    1. cd ai-engine
    echo    2. venv\Scripts\activate.bat
    echo    3. python main.py
    echo.
    echo 🛠️  If dependencies are missing:
    echo    1. cd ai-engine
    echo    2. venv\Scripts\activate.bat
    echo    3. pip install -r requirements.txt
    echo.
)

echo 💡 AI Engine Features:
echo    • Real-time anomaly detection for EHR access patterns
echo    • SHAP explanations for transparent AI decisions
echo    • Multiple ML algorithms for robust detection
echo    • Continuous learning from new audit data
echo    • Risk scoring and classification
echo    • Behavioral baseline establishment
echo.
echo 📊 Model Performance:
echo    • Isolation Forest: Unsupervised anomaly detection
echo    • XGBoost: Gradient boosting with high accuracy
echo    • LightGBM: Fast and efficient gradient boosting
echo    • SHAP Values: Feature importance and explanations
echo    • LIME: Local interpretable model explanations
echo.

pause