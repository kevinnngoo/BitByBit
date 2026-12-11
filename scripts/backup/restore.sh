#!/usr/bin/env bash
# Usage: restore.sh <dump-dir> <target-db-url>
# Restores into a fresh Supabase database in one transaction: all or nothing.
set -euo pipefail
dir="$1"; target="$2"
psql "$target" -X -q --single-transaction -v ON_ERROR_STOP=1 \
  -f "$dir/roles.sql" \
  -f "$dir/schema.sql" \
  -c 'SET session_replication_role = replica' \
  -f "$dir/data.sql"
echo "restore finished"
