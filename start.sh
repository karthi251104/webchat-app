#!/bin/bash

# Define colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Ensure we are in the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo -e "${BLUE}Starting WebChat Application...${NC}"

# Start Backend
echo -e "${GREEN}Starting Backend Server...${NC}"
cd backend
npm run dev &
BACKEND_PID=$!

# Wait a moment for backend to initialize (optional specific check could be added)
sleep 2

# Start Frontend
echo -e "${GREEN}Starting Frontend...${NC}"
cd ../frontend
npm run dev

# Cleanup: Kill backend when the script exits (e.g. via Ctrl+C)
trap "kill $BACKEND_PID" EXIT
