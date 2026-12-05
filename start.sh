#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
MODE="${1:-dev}"

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo ""
  echo "Stopping Devs & Bugs services..."
  if [[ -n "$FRONTEND_PID" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [[ -n "$BACKEND_PID" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
  echo "Stopped."
}

trap cleanup EXIT INT TERM

# Load nvm if installed so we use the updated Node.js version
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh"
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js and npm are required."
  exit 1
fi

# Warn if Node is older than 20.19 (required by Vite 8 in frontend/)
NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
NODE_MINOR="$(node -p "process.versions.node.split('.')[1]")"
if (( NODE_MAJOR < 20 || (NODE_MAJOR == 20 && NODE_MINOR < 19) )); then
  echo "Warning: Detected Node.js v$(node -v). Frontend (Vite 8) requires Node >=20.19.0 or >=22.12.0."
fi

# Ensure .env files exist from .env.example
if [[ ! -f "$BACKEND_DIR/.env" && -f "$BACKEND_DIR/.env.example" ]]; then
  cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
  echo "Created backend/.env from backend/.env.example"
fi

if [[ ! -f "$FRONTEND_DIR/.env" && -f "$FRONTEND_DIR/.env.example" ]]; then
  cp "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env"
  echo "Created frontend/.env from frontend/.env.example"
fi

# Install dependencies if missing
if [[ ! -d "$BACKEND_DIR/node_modules" ]]; then
  echo "Installing backend dependencies..."
  npm --prefix "$BACKEND_DIR" install
fi

if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
  echo "Installing frontend dependencies..."
  npm --prefix "$FRONTEND_DIR" install
fi

echo "Starting backend API on http://localhost:3000 ..."
npm --prefix "$BACKEND_DIR" start &
BACKEND_PID=$!

# Give backend a moment to bind
sleep 1
if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
  echo "Error: Backend failed to start."
  exit 1
fi

if [[ "$MODE" == "--prod" ]]; then
  echo "Building frontend for production..."
  npm --prefix "$FRONTEND_DIR" run build
  echo "Starting frontend preview on http://localhost:5173 ..."
  npm --prefix "$FRONTEND_DIR" run preview -- --port 5173 --host 0.0.0.0 &
  FRONTEND_PID=$!
else
  echo "Starting frontend dev server on http://localhost:5173 ..."
  npm --prefix "$FRONTEND_DIR" run dev -- --host 0.0.0.0 &
  FRONTEND_PID=$!
fi

echo ""
echo "Devs & Bugs is running:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:3000/api/health"
echo "Press Ctrl+C to stop both servers."

wait "$BACKEND_PID" "$FRONTEND_PID"
