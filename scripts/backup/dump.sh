#!/usr/bin/env bash
# Usage: dump.sh <db-url> <out-dir>
# Writes roles.sql, schema.sql, data.sql (Supabase's supported dump format) and counts.json.
# Prints only file names and sizes, never contents.
set -euo pipefail
db_url="$1"; out="$2"; here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$out"
supabase db dump --db-url "$db_url" --role-only -f "$out/roles.sql"
supabase db dump --db-url "$db_url" -f "$out/schema.sql"
# Supabase-managed vector tables refuse writes on restore; Supabase's guide excludes them.
# The guest feedback counters hold hashed network addresses meant to last a day, so backups skip them.
supabase db dump --db-url "$db_url" --data-only --use-copy \
  -x storage.buckets_vectors -x storage.vector_indexes \
  -x public.guest_feedback_days -x public.guest_feedback_senders -f "$out/data.sql"
psql "$db_url" -X -A -t -v ON_ERROR_STOP=1 -f "$here/counts.sql" > "$out/counts.json"
for f in schema.sql data.sql counts.json; do
  [ -s "$out/$f" ] || { echo "::error::$f is empty"; exit 1; }
done
grep -q 'CREATE TABLE "public"."user_state"\|CREATE TABLE IF NOT EXISTS "public"."user_state"' "$out/schema.sql" \
  || { echo "::error::schema.sql has no user_state table"; exit 1; }
ls -l "$out" | awk 'NR>1 {print $5, $9}'
