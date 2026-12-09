#!/bin/bash
# Double-click this file in Finder to start the Siham Textiles and Textiles site.
cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

echo ""
echo "  Siham Textiles and Textiles"
echo "  ------------------------"
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js was not found."
  echo "Install Node.js 22.13 or newer, then double-click this file again."
  read -r -p "Press Return to close this window. " _
  exit 1
fi

# If the site is already running, just open it.
if curl -s -o /dev/null http://127.0.0.1:5173/ 2>/dev/null; then
  echo "The site is already running. Opening it in your browser."
  open "http://localhost:5173"
  exit 0
fi

if [ ! -d server/node_modules ] || [ ! -d client/node_modules ]; then
  echo "Installing dependencies for the first run. This can take a minute."
  if ! npm run setup; then
    echo ""
    echo "Setup failed. Check the messages above, then try again."
    read -r -p "Press Return to close this window. " _
    exit 1
  fi
fi

# Open the browser once the storefront answers.
(
  for _ in $(seq 1 90); do
    if curl -s -o /dev/null http://127.0.0.1:5173/ 2>/dev/null; then
      open "http://localhost:5173"
      break
    fi
    sleep 1
  done
) &

echo "  Storefront  http://localhost:5173"
echo "  Studio      http://localhost:5173/admin"
echo ""
echo "  Keep this window open while you use the site."
echo "  Press Control+C to stop the site."
echo ""

npm run dev
