#!/usr/bin/env bash
# Run the API and the Vite storefront together for local development.
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not on PATH. Install Node 22.13+ or add it to PATH first." >&2
  exit 1
fi

if [ ! -d server/node_modules ] || [ ! -d client/node_modules ]; then
  echo "Installing dependencies…"
  npm run setup
fi

api_pid=""
web_pid=""

cleanup() {
  trap - EXIT INT TERM
  [ -n "$api_pid" ] && kill "$api_pid" 2>/dev/null || true
  [ -n "$web_pid" ] && kill "$web_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

npm --prefix server run dev &
api_pid=$!

npm --prefix client run dev &
web_pid=$!

echo ""
echo "  Storefront  http://localhost:5173"
echo "  Studio      http://localhost:5173/admin"
echo "  API         http://localhost:4000"
echo ""

wait
