#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "======================================================"
echo "  Nexgile-TravAI - AI Travel & Hospitality Portal"
echo "======================================================"

echo "[1/4] Setting up Python backend environment..."
cd "$ROOT_DIR/backend"
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi
.venv/bin/pip install -q -r requirements.txt

echo "[2/4] Setting up React frontend dependencies..."
cd "$ROOT_DIR/frontend"
if [ ! -d "node_modules" ]; then
  npm install
fi

echo "[3/4] Starting FastAPI Backend on http://localhost:8000 ..."
cd "$ROOT_DIR/backend"
.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!

cleanup() {
  echo ""
  echo "Stopping servers..."
  kill $BACKEND_PID 2>/dev/null || true
}
trap cleanup EXIT

echo "[4/4] Starting React Vite Frontend on http://localhost:5173 ..."
cd "$ROOT_DIR/frontend"
echo ""
echo "Portal URLs:"
echo "  Frontend : http://localhost:5173"
echo "  Backend  : http://localhost:8000"
echo "  API Docs : http://localhost:8000/docs"
echo ""
npm run dev
