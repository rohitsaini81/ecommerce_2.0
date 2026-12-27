#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$SCRIPT_DIR"

if ! command -v bun >/dev/null 2>&1; then
  echo "Error: Bun is required to run the Drizzle migrations." >&2
  exit 1
fi

bun run db:migrate
