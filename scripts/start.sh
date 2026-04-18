#!/bin/bash

# Start the autonomous email-driven agent

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$PROJECT_ROOT/.env"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo "Autonomous Email-Driven Agent"
echo "=============================="
echo ""

# Check if .env exists
if [ ! -f "$ENV_FILE" ]; then
  echo -e "${RED}✗ .env file not found${NC}"
  echo "Run: npm run setup"
  exit 1
fi

# Check if built
if [ ! -d "$PROJECT_ROOT/dist" ]; then
  echo "Building TypeScript..."
  npm run build
fi

# Check dependencies
if [ ! -d "$PROJECT_ROOT/node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

echo -e "${GREEN}✓ Starting agent...${NC}"
echo "Press Ctrl+C to stop"
echo ""

node "$PROJECT_ROOT/dist/index.js"
