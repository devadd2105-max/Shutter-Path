#!/usr/bin/env bash
# Applies the migrations to a throwaway PostgreSQL 15+ server and runs the permission tests.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; bin="$(ls -d /usr/lib/postgresql/*/bin | tail -1)"
work="$(mktemp -d)"; trap '"$bin/pg_ctl" -D "$work/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$work"' EXIT
"$bin/initdb" -D "$work/data" -A trust -U postgres >/dev/null
"$bin/pg_ctl" -D "$work/data" -o "-k $work -c listen_addresses=''" -l "$work/log" -w start >/dev/null
run() { psql -h "$work" -U postgres -d postgres -q -X -v ON_ERROR_STOP=1 "$@"; }
run -f "$here/supabase-stub.sql"
for f in "$here"/../migrations/*.sql; do run -f "$f"; done
out="$(run -t -A -F ' ' -f "$here/rls.test.sql")"; echo "$out" | grep -E '^(ok|FAIL)|^[0-9]+ [0-9]+$'
echo "$out" | tail -1 | grep -qE '^[0-9]+ 0$'
