#!/usr/bin/env bash
set -euo pipefail

# Teardown Note:
# When switching back to the remote environment:
# 1. Stop this script (Ctrl+C).
# 2. Run: mv .env.local.remote-backup .env.local
# 3. (Optional) Run: supabase stop

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

for cmd in supabase op npm jq lsof; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: required command '$cmd' is not installed or not on PATH." >&2
    exit 1
  fi
done

if ! op vault list >/dev/null 2>&1; then
  echo "Error: 1Password CLI cannot reach your vaults." >&2
  echo "Sign in with 'eval \$(op signin)', or enable desktop-app integration in 1Password > Developer settings." >&2
  exit 1
fi

if [ ! -f .env.local ]; then
  echo "Error: .env.local is required (it holds 1Password references for OAuth secrets)." >&2
  echo "Create one from .env.example and populate the op:// refs before re-running." >&2
  exit 1
fi

echo "Resetting Supabase local environment..."
supabase stop >/dev/null 2>&1 || true
if ! op run --env-file=.env.local -- supabase start >/dev/null; then
  echo "Error: 'supabase start' failed. Is Docker running?" >&2
  exit 1
fi

echo "Reading Supabase local credentials..."
STATUS_ENV=$(supabase status -o env 2>/dev/null || true)

URL=$(echo "$STATUS_ENV" | sed -n 's/^API_URL="\(.*\)"$/\1/p')
ANON_KEY=$(echo "$STATUS_ENV" | sed -n 's/^ANON_KEY="\(.*\)"$/\1/p')
SERVICE_ROLE_KEY=$(echo "$STATUS_ENV" | sed -n 's/^SERVICE_ROLE_KEY="\(.*\)"$/\1/p')

if [ -z "$URL" ] || [ -z "$ANON_KEY" ] || [ -z "$SERVICE_ROLE_KEY" ]; then
  echo "Error: Could not retrieve Supabase credentials from 'supabase status'." >&2
  echo "Run 'supabase status' manually to investigate. Output suppressed to avoid leaking keys." >&2
  exit 1
fi

if [ ! -f .env.local.remote-backup ]; then
  echo "Backing up .env.local to .env.local.remote-backup..."
  cp .env.local .env.local.remote-backup
fi

VITE_PORT=$(grep -oE 'port:[[:space:]]*[0-9]+' vite.config.ts 2>/dev/null | grep -oE '[0-9]+' | head -1)
VITE_PORT=${VITE_PORT:-5173}

echo "Refreshing local Supabase credentials in .env.local..."
TMP_ENV=$(mktemp)
trap 'rm -f "$TMP_ENV"' EXIT
grep -v -E '^(VITE_PUBLIC_SUPABASE_URL|VITE_PUBLIC_SUPABASE_ANON_KEY|VITE_PUBLIC_URL)=' .env.local > "$TMP_ENV" || true
{
  cat "$TMP_ENV"
  echo ""
  echo "# Local Supabase (managed by scripts/dev-local.sh; do not edit)"
  echo "VITE_PUBLIC_SUPABASE_URL=$URL"
  echo "VITE_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY"
  echo "VITE_PUBLIC_URL=http://localhost:$VITE_PORT"
} > .env.local

if jq -e '.scripts["db:seed"]' package.json >/dev/null 2>&1; then
  echo "Seeding local database..."
  SUPABASE_SEED_ALLOW_WRITES=true \
  SUPABASE_URL="$URL" \
  SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" \
  op run --env-file=.env.local -- npm run db:seed
else
  echo "Skipping seed step (no db:seed script in package.json yet)."
fi

if lsof -nP -iTCP:"$VITE_PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Error: port $VITE_PORT is already in use by another process." >&2
  echo "Find it with 'lsof -nP -iTCP:$VITE_PORT -sTCP:LISTEN' and stop it, or change the port in vite.config.ts." >&2
  exit 1
fi

echo "Starting development server..."
op run --env-file=.env.local -- npm run dev
