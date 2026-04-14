#!/usr/bin/env bash
# build.sh — package Chrome and Firefox zips for store upload
# Usage: ./build.sh [clean]

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
DIST="$ROOT/dist"
VERSION="$(node -p "require('./manifest.json').version")"

INCLUDES=(
  manifest.json
  background.js
  content-early.js
  content.js
  popup.html
  popup.js
  options.html
  options.js
  picker.js
  icons
  rules
  surrogates
  LICENSE
  README.md
)

rm -rf "$DIST"
mkdir -p "$DIST/chrome" "$DIST/firefox"

# ─── Chrome build ──────────────────────────────────────────────────────────
echo "→ Building Chrome package (v$VERSION)"
for item in "${INCLUDES[@]}"; do
  cp -R "$ROOT/$item" "$DIST/chrome/"
done
( cd "$DIST/chrome" && zip -rq "../adblockkiller-chrome-$VERSION.zip" . )
echo "  ✓ dist/adblockkiller-chrome-$VERSION.zip"

# ─── Firefox build ─────────────────────────────────────────────────────────
echo "→ Building Firefox package (v$VERSION)"
for item in "${INCLUDES[@]}"; do
  cp -R "$ROOT/$item" "$DIST/firefox/"
done
# Swap in Firefox manifest
cp "$ROOT/manifest.firefox.json" "$DIST/firefox/manifest.json"
( cd "$DIST/firefox" && zip -rq "../adblockkiller-firefox-$VERSION.zip" . )
echo "  ✓ dist/adblockkiller-firefox-$VERSION.zip"

echo
echo "Done. Upload dist/*.zip to the respective stores."
