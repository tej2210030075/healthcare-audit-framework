@echo off
echo Setting up AI Engine...
cd ai-engine
echo Installing Python dependencies...
pip install fastapi uvicorn pandas numpy scikit-learn tensorflow
echo AI Engine setup complete!
pause