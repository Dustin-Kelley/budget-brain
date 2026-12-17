#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="${PG_VERIFY_DB:-household_users_rls_verify}"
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
run_psql -f "$ROOT/scripts/pg_household_users_rls_fixture.sql"

echo "== migrations (filename order) =="
shopt -s nullglob
MIGRATIONS=( "$ROOT"/supabase/migrations/*.sql )
IFS=$'\n' MIGRATIONS=( $(printf '%s\n' "${MIGRATIONS[@]}" | sort) )
unset IFS
users_has_avatar_url() {
  run_psql -q -t -A -c \
    "select 1 from information_schema.columns where table_schema = 'public' and table_name = 'users' and column_name = 'avatar_url';" \
    | grep -q 1
}

for migration in "${MIGRATIONS[@]}"; do
  echo "-- $(basename "$migration")"
  run_psql -f "$migration"
  if [[ "$(basename "$migration")" == "20261203123000_budget_realtime_publication.sql" ]]; then
    if users_has_avatar_url; then
      echo "FAIL users.avatar_url should be absent before profile migrations (prod-like)" >&2
      exit 1
    fi
    echo "OK prod-like schema: no users.avatar_url yet"
  fi
done

if run_psql -q -t -A -c \
  "select 1 from information_schema.columns where table_schema = 'public' and table_name = 'users' and column_name = 'avatar_url';" \
  | grep -q 1; then
  echo "OK users.avatar_url present after migrations"
else
  echo "FAIL users.avatar_url missing after migrations" >&2
  exit 1
fi

session_one() {
  run_psql -q -t -A <<SQL | tail -1 | tr -d '\r'
begin;
select set_config('request.jwt.claim.sub', '$1', true);
set local role authenticated;
$2
commit;
SQL
}

UID_A='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
UID_B='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
UID_C='cccccccc-cccc-cccc-cccc-cccccccccccc'
UID_D='dddddddd-dddd-dddd-dddd-dddddddddddd'

pg_one() {
  run_psql -q -t -A -c "$1" | head -1 | tr -d '\r'
}

HID_A=$(pg_one "insert into public.household (name) values ('House A') returning id")
HID_B=$(pg_one "insert into public.household (name) values ('House B') returning id")

run_psql -c "insert into auth.users (id) values
  ('$UID_A'::uuid),
  ('$UID_B'::uuid);
insert into public.users (id, email, household_id) values
  ('$UID_A'::uuid, 'a@test.local', '$HID_A'::uuid),
  ('$UID_B'::uuid, 'b@test.local', '$HID_B'::uuid);"

expect_fail() {
  local label="$1"
  shift
  set +e
  "$@" >/tmp/rls_verify.out 2>/tmp/rls_verify.err
  local code=$?
  set -e
  if [[ $code -eq 0 ]]; then
    echo "FAIL $label: expected error" >&2
    cat /tmp/rls_verify.out /tmp/rls_verify.err >&2
    exit 1
  fi
  echo "OK $label denied"
}

expect_ok() {
  local label="$1"
  shift
  set +e
  "$@" >/tmp/rls_verify.out 2>/tmp/rls_verify.err
  local code=$?
  set -e
  if [[ $code -ne 0 ]]; then
    echo "FAIL $label: unexpected error" >&2
    cat /tmp/rls_verify.out /tmp/rls_verify.err >&2
    exit 1
  fi
  echo "OK $label"
}

echo "== anon cannot read users =="
expect_fail "anon select users" \
  run_psql -c "set role anon; select count(*) from public.users;"

echo "== authenticated cannot change household_id =="
expect_fail "household_id column update" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
set local role authenticated;
update public.users set household_id = '$HID_B'::uuid where id = '$UID_A'::uuid;
rollback;
SQL

echo "== cannot read another household row =="
COUNT_OTHER=$(session_one "$UID_A" "select count(*)::text from public.household where id = '$HID_B'::uuid;")
if [[ "$COUNT_OTHER" != "0" ]]; then
  echo "FAIL cross-household household read: $COUNT_OTHER" >&2
  exit 1
fi
echo "OK household hidden across households"

COUNT_USER_B=$(session_one "$UID_A" "select count(*)::text from public.users where id = '$UID_B'::uuid;")
if [[ "$COUNT_USER_B" != "0" ]]; then
  echo "FAIL cross-household user read: $COUNT_USER_B" >&2
  exit 1
fi
echo "OK users hidden across households"

echo "== cannot delete household =="
expect_fail "delete household" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
set local role authenticated;
delete from public.household where id = '$HID_A'::uuid;
rollback;
SQL

echo "== register RPC signup =="
run_psql -c "insert into auth.users (id) values ('$UID_C'::uuid);"
NEW_HID=$(run_psql -q -t -A <<SQL | tail -1 | tr -d '\r'
begin;
select set_config('request.jwt.claim.sub', '$UID_C', true);
select set_config('request.jwt.claims', '{"email":"c@test.local"}', true);
set local role authenticated;
select public.register_current_user_with_household('C Home')::text;
commit;
SQL
)
if [[ -z "$NEW_HID" ]]; then
  echo "FAIL register RPC returned empty" >&2
  exit 1
fi
echo "OK register RPC hid=$NEW_HID"

echo "== add member RPC =="
run_psql -c "insert into auth.users (id) values ('$UID_D'::uuid);
insert into public.users (id, email, household_id) values ('$UID_D'::uuid, 'd@test.local', null);"
MEMBER=$(run_psql -q -t -A <<SQL | tail -1 | tr -d '\r'
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
select set_config('request.jwt.claims', '{"email":"a@test.local"}', true);
set local role authenticated;
select public.add_household_member_by_email('d@test.local')::text;
commit;
SQL
)
if [[ "$MEMBER" != "$UID_D" ]]; then
  echo "FAIL add member: $MEMBER" >&2
  exit 1
fi
JOINED=$(pg_one "select household_id::text from public.users where id = '$UID_D'::uuid;")
if [[ "$JOINED" != "$HID_A" ]]; then
  echo "FAIL member household: $JOINED" >&2
  exit 1
fi
echo "OK add_household_member_by_email"

echo "== add member RPC hides account enumeration =="
set +e
ERR_FILE=/tmp/member_add_fail.err
run_psql -q -t -A <<SQL > /tmp/member_add_fail.out 2>"$ERR_FILE"
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
select set_config('request.jwt.claims', '{"email":"a@test.local"}', true);
set local role authenticated;
select public.add_household_member_by_email('nobody@test.local')::text;
commit;
SQL
code=$?
set -e
if [[ $code -eq 0 ]]; then
  echo "FAIL add member should fail for unknown email" >&2
  exit 1
fi
if ! grep -q 'member_add_failed' "$ERR_FILE"; then
  echo "FAIL expected member_add_failed got: $(tr '\n' ' ' <"$ERR_FILE")" >&2
  exit 1
fi
echo "OK generic member_add_failed"

echo "== household_id trigger blocks without bypass (new session) =="
expect_fail "household_id trigger" \
  run_psql -c "update public.users set household_id = '$HID_B'::uuid where id = '$UID_A'::uuid;"

echo "== household management RPCs =="
INVITE_ID=$(pg_one "insert into public.household_invitations (household_id, invited_by, email, status)
  values ('$HID_A'::uuid, '$UID_A'::uuid, 'invitee@test.local', 'accepted')
  returning id::text")
run_psql -c "insert into auth.users (id) values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'::uuid);
insert into public.users (id, email, household_id) values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'::uuid, 'invitee@test.local', null);"
UID_E='eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'
expect_ok "accept_household_invitation" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_E', true);
select set_config('request.jwt.claims', '{"email":"invitee@test.local"}', true);
set local role authenticated;
select public.accept_household_invitation('$INVITE_ID'::uuid);
commit;
SQL
JOINED_E=$(pg_one "select household_id::text from public.users where id = '$UID_E'::uuid;")
if [[ "$JOINED_E" != "$HID_A" ]]; then
  echo "FAIL accept invite household: $JOINED_E" >&2
  exit 1
fi
expect_ok "update_current_household_name" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
set local role authenticated;
select public.update_current_household_name('  House A Renamed  ');
commit;
SQL
RENAMED=$(pg_one "select name from public.household where id = '$HID_A'::uuid;")
if [[ "$RENAMED" != "House A Renamed" ]]; then
  echo "FAIL rename household: $RENAMED" >&2
  exit 1
fi
expect_ok "remove_household_member" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
set local role authenticated;
select public.remove_household_member('$UID_E'::uuid);
commit;
SQL
REMOVED=$(pg_one "select household_id is null from public.users where id = '$UID_E'::uuid;")
if [[ "$REMOVED" != "t" ]]; then
  echo "FAIL remove member: household_id still set" >&2
  exit 1
fi
expect_fail "cannot_remove_self" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
set local role authenticated;
select public.remove_household_member('$UID_A'::uuid);
rollback;
SQL
expect_fail "reaccept_after_remove" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_E', true);
select set_config('request.jwt.claims', '{"email":"invitee@test.local"}', true);
set local role authenticated;
select public.accept_household_invitation('$INVITE_ID'::uuid);
rollback;
SQL
expect_fail "reopen_declined_invite_status" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_E', true);
select set_config('request.jwt.claims', '{"email":"invitee@test.local"}', true);
set local role authenticated;
update public.household_invitations set status = 'pending' where id = '$INVITE_ID'::uuid;
rollback;
SQL
expect_fail "cross_household_invite_insert" \
  run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_B', true);
select set_config('request.jwt.claims', '{"email":"b@test.local"}', true);
set local role authenticated;
insert into public.household_invitations (household_id, invited_by, email)
  values ('$HID_A'::uuid, '$UID_B'::uuid, 'attacker@test.local');
rollback;
SQL
echo "OK household management RPCs"

echo "== avatars storage SELECT allows owner delete =="
OBJ_PATH="$UID_A/old-photo.webp"
run_psql -c "insert into storage.objects (bucket_id, name) values ('avatars', '$OBJ_PATH');"
BEFORE=$(pg_one "select count(*)::text from storage.objects where bucket_id = 'avatars' and name = '$OBJ_PATH';")
run_psql <<SQL
begin;
select set_config('request.jwt.claim.sub', '$UID_A', true);
set local role authenticated;
delete from storage.objects where bucket_id = 'avatars' and name = '$OBJ_PATH';
commit;
SQL
AFTER=$(pg_one "select count(*)::text from storage.objects where bucket_id = 'avatars' and name = '$OBJ_PATH';")
if [[ "$BEFORE" != "1" || "$AFTER" != "0" ]]; then
  echo "FAIL storage delete: before=$BEFORE after=$AFTER" >&2
  exit 1
fi
echo "OK avatars storage owner delete"

echo "== all checks passed =="