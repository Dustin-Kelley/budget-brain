#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="${PG_VERIFY_DB:-household_sync_verify}"
export PGHOST="${PGHOST:-127.0.0.1}"

if [[ -z "${PGUSER:-}" ]] && ! psql -d postgres -c 'select 1' &>/dev/null; then
  PSQL=(sudo -u postgres psql)
  DROPDB=(sudo -u postgres dropdb)
  CREATEDB=(sudo -u postgres createdb)
else
  PSQL=(psql)
  DROPDB=(dropdb)
  CREATEDB=(createdb)
fi

run_psql() {
  "${PSQL[@]}" -v ON_ERROR_STOP=1 -d "$DB" "$@"
}

echo "== drop/create database $DB =="
"${DROPDB[@]}" --if-exists "$DB" 2>/dev/null || true
"${CREATEDB[@]}" "$DB"

echo "== fixture =="
run_psql -f "$ROOT/scripts/pg_household_sync_fixture.sql"

echo "== migration pass 1 =="
run_psql -f "$ROOT/supabase/migrations/20261203123000_budget_realtime_publication.sql"

echo "== migration pass 2 (idempotent) =="
run_psql -f "$ROOT/supabase/migrations/20261203123000_budget_realtime_publication.sql"

pg_one() {
  run_psql -q -t -A -c "$1" | head -1 | tr -d '\r'
}

HID_A=$(pg_one "insert into public.household (name) values ('A') returning id")
HID_B=$(pg_one "insert into public.household (name) values ('B') returning id")

assert_version() {
  local hid="$1"
  local expected="$2"
  local label="$3"
  local actual
  actual=$(pg_one "select coalesce((select version from public.household_sync where household_id = '$hid'::uuid), 0)")
  if [[ "$actual" != "$expected" ]]; then
    echo "FAIL $label: expected version $expected got $actual" >&2
    exit 1
  fi
  echo "OK $label: version=$actual"
}

CAT=$(pg_one "insert into public.categories (household_id, name, month, year) values ('$HID_A'::uuid, 'Food', 1, 2026) returning id")
assert_version "$HID_A" "1" "insert category"
assert_version "$HID_B" "0" "other household unchanged"

run_psql -c "update public.categories set name = 'Groceries' where id = '$CAT'::uuid"
assert_version "$HID_A" "2" "update category"

run_psql -c "delete from public.categories where id = '$CAT'::uuid"
assert_version "$HID_A" "3" "delete category"

CAT2=$(pg_one "insert into public.categories (household_id, name, month, year) values ('$HID_A'::uuid, 'Bulk', 1, 2026) returning id")
assert_version "$HID_A" "4" "insert category before bulk line_items"

run_psql <<SQL
insert into public.line_items (category_id, name, month, year, planned_amount)
select '$CAT2'::uuid, 'item ' || g, 1, 2026, 10
from generate_series(1, 5) g;
SQL
assert_version "$HID_A" "5" "bulk insert line_items (one bump)"

echo "== bump_household_sync not callable by authenticated =="
set +e
run_psql -c "set role authenticated; select public.bump_household_sync('$HID_A'::uuid);" 2>/tmp/bump_auth.err
code=$?
set -e
if [[ $code -eq 0 ]]; then
  echo "FAIL: authenticated could execute bump_household_sync" >&2
  exit 1
fi
if grep -qi "permission denied" /tmp/bump_auth.err; then
  echo "OK authenticated denied: $(tr '\n' ' ' </tmp/bump_auth.err)"
else
  echo "FAIL unexpected error: $(cat /tmp/bump_auth.err)" >&2
  exit 1
fi

echo "== all checks passed =="