#!/usr/bin/env bash
# ============================
# TrustSeal Quick Setup Script
# ============================
set -e

echo ""
echo "🛡️  TrustSeal Setup"
echo "==================="
echo ""

# --- Check Node ---
if ! command -v node &>/dev/null; then
  echo "❌ Node.js not found. Install from https://nodejs.org (v18+)"
  exit 1
fi

# --- Check Python ---
if ! command -v python3 &>/dev/null; then
  echo "❌ Python 3 not found. Install from https://python.org (3.10+)"
  exit 1
fi

# --- Copy env ---
if [ ! -f backend/.env ]; then
  cp .env.example backend/.env
  echo "✅ Created backend/.env from .env.example"
fi

if [ ! -f frontend/.env.local ]; then
  cp .env.example frontend/.env.local
  echo "✅ Created frontend/.env.local from .env.example"
fi

# --- Backend ---
echo ""
echo "📦 Installing backend dependencies..."
cd backend
python3 -m venv venv 2>/dev/null || true
source venv/bin/activate 2>/dev/null || true
pip install -r requirements.txt --quiet
echo "✅ Backend dependencies installed"
cd ..

# --- Frontend ---
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
npm install --silent
echo "✅ Frontend dependencies installed"
cd ..

echo ""
echo "🎉 Setup complete!"
echo ""
echo "▶  Start backend:   cd backend && python main.py"
echo "▶  Start frontend:  cd frontend && npm run dev"
echo ""
echo "Open http://localhost:3000 in your browser."
