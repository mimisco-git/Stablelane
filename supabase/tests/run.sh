#!/usr/bin/env bash
# Row-level security checks for Stablelane.
# Needs a throwaway local Postgres (never point this at your real Supabase project):
#   PGURL=postgres://postgres@127.0.0.1:5432 ./supabase/tests/run.sh
# Builds two scratch databases:
#   t_upgrade - schema as of before 2026-11-30, then the security migration (twice)
#   t_fresh   - current schema.sql (twice)
# and runs checks.sql against each as anon, a signed-in user, and the service role.
set -euo pipefail
cd "$(dirname "$0")"
PGURL="${PGURL:-postgres://postgres@127.0.0.1:5432}"
P=(psql "$PGURL" -q -v ON_ERROR_STOP=1)
db() { "${P[@]}" -c "drop database if exists $1" -c "create database $1" >/dev/null; }
run() { psql "$PGURL/$1" -q -v ON_ERROR_STOP=1 "${@:2}"; }

if git -C .. rev-parse >/dev/null 2>&1 && git -C .. cat-file -e 355be5a:supabase/schema.sql 2>/dev/null; then
  echo "== upgrade path"
  db t_upgrade
  git -C .. show 355be5a:supabase/schema.sql > /tmp/stablelane_schema_before.sql
  run t_upgrade -f supabase_stub.sql -f /tmp/stablelane_schema_before.sql -f seed.sql >/dev/null
  run t_upgrade -f ../migrations/20261130_security_fixes.sql >/dev/null
  run t_upgrade -f ../migrations/20261130_security_fixes.sql >/dev/null
  run t_upgrade -f ../migrations/20261201_milestone_concerns.sql >/dev/null
  run t_upgrade -f ../migrations/20261201_milestone_concerns.sql >/dev/null
  run t_upgrade -f checks.sql 2>&1 | grep -E "ok:|FAIL"
fi

echo "== fresh install"
db t_fresh
run t_fresh -f supabase_stub.sql -f ../schema.sql >/dev/null
run t_fresh -f ../schema.sql >/dev/null
run t_fresh -f seed.sql >/dev/null
# A fresh install has no pre-existing clients to backfill; assign the unambiguous ones like the migration would.
run t_fresh -c "update public.clients c set owner_id = w.user_id from public.workspace_profiles w
                where w.workspace_name = c.workspace_name and c.workspace_name <> 'Twin Co'" >/dev/null
run t_fresh -f checks.sql 2>&1 | grep -E "ok:|FAIL"
