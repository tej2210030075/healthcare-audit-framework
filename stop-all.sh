#!/bin/bash

echo "========================================"
echo "EHR Audit Framework - Stopping Services"
echo "========================================"
echo

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

# Stop services by PID if available
if [ -d "logs" ]; then
    for pidfile in logs/*.pid; do
        if [ -f "$pidfile" ]; then
            pid=$(cat "$pidfile")
            service_name=$(basename "$pidfile" .pid)
            print_status "Stopping $service_name (PID: $pid)..."
            kill "$pid" 2>/dev/null || true
            rm "$pidfile"
        fi
    done
fi

# Kill processes by name
print_status "Stopping Node.js processes..."
pkill -f "node.*server.js" 2>/dev/null || true
pkill -f "npm.*start" 2>/dev/null || true

print_status "Stopping Python processes..."
pkill -f "python.*main.py" 2>/dev/null || true

# Kill processes by port
print_status "Stopping processes on ports 3000, 3001, 8000..."
for port in 3000 3001 8000; do
    pid=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$pid" ]; then
        kill -9 $pid 2>/dev/null || true
    fi
done

echo
echo "All services stopped!"
echo