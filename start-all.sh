#!/bin/bash

echo "========================================"
echo "EHR Audit Framework - Complete Startup"
echo "========================================"
echo

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed or not in PATH"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null && ! command -v python &> /dev/null; then
    print_error "Python is not installed or not in PATH"
    echo "Please install Python from https://python.org/"
    exit 1
fi

# Use python3 if available, otherwise python
PYTHON_CMD="python3"
if ! command -v python3 &> /dev/null; then
    PYTHON_CMD="python"
fi

# Check if MongoDB is running
print_status "Checking MongoDB connection..."
if ! netstat -an 2>/dev/null | grep :27017 > /dev/null; then
    print_warning "MongoDB doesn't appear to be running on port 27017"
    print_warning "Please start MongoDB service or check connection"
    print_warning "Continuing anyway..."
    echo
fi

# Kill any existing processes
print_status "Cleaning up existing processes..."
pkill -f "node.*server.js" 2>/dev/null || true
pkill -f "python.*main.py" 2>/dev/null || true
pkill -f "npm.*start" 2>/dev/null || true

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    print_status "Installing Node.js dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        print_error "Failed to install Node.js dependencies"
        exit 1
    fi
fi

if [ ! -d "frontend/node_modules" ]; then
    print_status "Installing Frontend dependencies..."
    cd frontend
    npm install
    if [ $? -ne 0 ]; then
        print_error "Failed to install frontend dependencies"
        exit 1
    fi
    cd ..
fi

# Setup Python AI Engine
print_status "Setting up AI Engine..."
cd ai-engine

if [ ! -d "venv" ]; then
    print_status "Creating Python virtual environment..."
    $PYTHON_CMD -m venv venv
fi

print_status "Activating virtual environment..."
source venv/bin/activate

print_status "Installing Python dependencies..."
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    print_error "Failed to install Python dependencies"
    exit 1
fi

cd ..

# Setup environment file
if [ ! -f ".env" ]; then
    print_status "Creating environment file..."
    cp .env.example .env
fi

# Seed sample data
print_status "Setting up sample patient data..."
node scripts/seed-sample-patients.js

# Create logs directory
mkdir -p logs

echo
echo "========================================"
echo "Starting All Services"
echo "========================================"
echo

# Function to start service in background
start_service() {
    local name=$1
    local command=$2
    local port=$3
    
    print_status "Starting $name on port $port..."
    nohup bash -c "$command" > logs/${name,,}.log 2>&1 &
    echo $! > logs/${name,,}.pid
    sleep 2
}

# Start AI Engine
start_service "AI-Engine" "cd ai-engine && source venv/bin/activate && python main.py" "8000"

# Start Backend
start_service "Backend-API" "npm run dev" "3000"

# Start Frontend
start_service "Frontend" "cd frontend && npm start" "3001"

# Wait for services to start
print_status "Waiting for services to initialize..."
sleep 10

echo
echo "========================================"
echo "All Services Started!"
echo "========================================"
echo
echo "Services running:"
echo "- AI Engine: http://localhost:8000"
echo "- Backend API: http://localhost:3000"
echo "- Frontend: http://localhost:3001"
echo
echo "Default login credentials:"
echo "Username: admin"
echo "Password: secret123"
echo
echo "Logs are available in the 'logs' directory"
echo

# Check if services are running
check_service() {
    local port=$1
    local name=$2
    
    if netstat -an 2>/dev/null | grep ":$port " > /dev/null; then
        print_status "$name is running on port $port"
    else
        print_warning "$name may not be running on port $port"
    fi
}

echo "Service Status:"
check_service "8000" "AI Engine"
check_service "3000" "Backend API"
check_service "3001" "Frontend"

echo
echo "Opening application in browser..."
if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:3001
elif command -v open &> /dev/null; then
    open http://localhost:3001
else
    echo "Please open http://localhost:3001 in your browser"
fi

echo
echo "To stop all services, run: ./stop-all.sh"
echo "Or press Ctrl+C and run the stop script"
echo

# Keep script running and monitor services
trap 'echo; print_status "Shutting down services..."; ./stop-all.sh; exit 0' INT

while true; do
    sleep 30
    # Optional: Add service health checks here
done