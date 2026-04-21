#!/usr/bin/env bash
set -e

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║         SmritiYantra — Setup Script                  ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js 18+ required. Install from https://nodejs.org"; exit 1; }
command -v psql >/dev/null 2>&1 || { echo "❌ PostgreSQL required. Install from https://postgresql.org"; exit 1; }

NODE_VER=$(node -e "process.stdout.write(process.versions.node.split('.')[0])")
if [ "$NODE_VER" -lt 18 ]; then echo "❌ Node.js 18+ required (found $NODE_VER)"; exit 1; fi

echo "✅ Node.js $(node --version) detected"
echo "✅ PostgreSQL detected"

# Create database
echo ""
echo "Creating database 'smritiyantra'..."
psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname='smritiyantra'" | grep -q 1 || \
  psql -U postgres -c "CREATE DATABASE smritiyantra;" && echo "✅ Database ready"

# Backend setup
echo ""
echo "Installing backend dependencies..."
cd backend && npm install --silent && echo "✅ Backend dependencies installed"

# Copy .env if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "⚠️  Created backend/.env from template — please fill in your values"
fi
cd ..

# Frontend setup
echo ""
echo "Installing frontend dependencies..."
cd frontend && npm install --silent && echo "✅ Frontend dependencies installed"
cd ..

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  Setup complete! Run the following to start:         ║"
echo "║                                                      ║"
echo "║  Terminal 1:  cd backend && npm start                ║"
echo "║  Terminal 2:  cd frontend && npm run dev             ║"
echo "║                                                      ║"
echo "║  App:     http://localhost:5173                      ║"
echo "║  API:     http://localhost:5000/api/health           ║"
echo "╚══════════════════════════════════════════════════════╝"
