#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$SCRIPT_DIR"

if [ ! -f .env ]; then
  echo "Error: .env was not found in $SCRIPT_DIR" >&2
  exit 1
fi

if ! command -v bun >/dev/null 2>&1; then
  echo "Error: Bun is required to run the database seed." >&2
  exit 1
fi

bun run db:seed
