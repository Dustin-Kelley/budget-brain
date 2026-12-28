#!/usr/bin/env bash
# Load local Supabase keys into GitHub Actions env (or print for local use).
set -euo pipefail

if ! command -v supabase >/dev/null 2>&1; then
  echo "supabase CLI is required" >&2
  exit 1
fi

# shellcheck disable=SC2046
eval "$(supabase status -o env)"

: "${API_URL:?missing API_URL from supabase status}"
: "${ANON_KEY:?missing ANON_KEY}"
: "${SERVICE_ROLE_KEY:?missing SERVICE_ROLE_KEY}"

DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54322/postgres"
NEXT_PUBLIC_SUPABASE_URL="${API_URL}"
NEXT_PUBLIC_SUPABASE_ANON_KEY="${ANON_KEY}"
SUPABASE_SERVICE_ROLE_KEY="${SERVICE_ROLE_KEY}"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
if [[ -z "${MAILPIT_URL:-}" ]]; then
  MAILPIT_URL="http://127.0.0.1:54330"
fi

if [[ -n "${GITHUB_ENV:-}" ]]; then
  {
    echo "DATABASE_URL=${DATABASE_URL}"
    echo "NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}"
    echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}"
    echo "SUPABASE_SERVICE_ROLE_KEY=${SUPABASE_SERVICE_ROLE_KEY}"
    echo "NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}"
    echo "MAILPIT_URL=${MAILPIT_URL}"
  } >>"${GITHUB_ENV}"
else
  echo "export DATABASE_URL=${DATABASE_URL}"
  echo "export NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}"
  echo "export NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}"
  echo "export SUPABASE_SERVICE_ROLE_KEY=${SUPABASE_SERVICE_ROLE_KEY}"
  echo "export NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}"
  echo "export MAILPIT_URL=${MAILPIT_URL}"
fi