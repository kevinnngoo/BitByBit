#!/usr/bin/env bash
# Usage: verify.sh <dump-dir> <restored-db-url>
# Fails unless the restored row counts equal the counts taken at backup time,
# every public table still has row-level security on, and anon can't read user_state.
set -euo pipefail
dir="$1"; target="$2"; here="$(cd "$(dirname "$0")" && pwd)"
expected="$(tr -d '[:space:]' < "$dir/counts.json")"
actual="$(psql "$target" -X -A -t -v ON_ERROR_STOP=1 -f "$here/counts.sql" | tr -d '[:space:]')"
echo "expected $expected"
echo "restored $actual"
[ "$expected" = "$actual" ] || { echo "::error::row counts differ after restore"; exit 1; }
no_rls="$(psql "$target" -X -A -t -c "select string_agg(relname, ',') from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity")"
[ -z "$no_rls" ] || { echo "::error::tables without RLS after restore: $no_rls"; exit 1; }
anon_rows="$(psql "$target" -X -A -t -q -c "set role anon; select count(*) from public.user_state" 2>/dev/null || echo denied)"
case "$anon_rows" in 0|denied) ;; *) echo "::error::anon can read $anon_rows user_state rows"; exit 1;; esac
echo "restore verified"
