#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/home/edder/Documents/isoFocus"
LOCK_FILE="/tmp/isofocus-widget.lock"
export PATH="/home/edder/.nvm/versions/node/v20.20.0/bin:/home/edder/.cargo/bin:$PATH"

exec 9>"$LOCK_FILE"
flock -n 9 || exit 0

cd "$PROJECT_DIR"

RELEASE_BIN="$PROJECT_DIR/src-tauri/target/release/isofocus"

if [[ ! -x "$RELEASE_BIN" ]]; then
  if command -v corepack >/dev/null 2>&1; then
    corepack pnpm tauri build --no-bundle
  else
    pnpm tauri build --no-bundle
  fi
fi

exec "$RELEASE_BIN"
