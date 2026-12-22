#!/usr/bin/env bash
# Checks the schema and access rules on a throwaway Postgres (needs version 15+
# on this machine). The auth schema is a small stand-in for Supabase's own.
set -euo pipefail
cd "$(dirname "$0")/.."
BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true); [ -n "$BIN" ] || BIN=$(dirname "$(command -v initdb)")
DIR=$(mktemp -d)
RUN=(); if [ "$(id -u)" = 0 ]; then chown nobody "$DIR"; RUN=(runuser -u nobody --); fi
stop() { "${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap stop EXIT
"${RUN[@]}" "$BIN/initdb" -D "$DIR/db" -U postgres -A trust >/dev/null
"${RUN[@]}" "$BIN/pg_ctl" -D "$DIR/db" -o "-k $DIR -c listen_addresses=''" -w start >/dev/null
P=(psql -h "$DIR" -U postgres -q -v ON_ERROR_STOP=1)
"${P[@]}" -f tests/auth-stub.sql
for file in migrations/*.sql; do "${P[@]}" -f "$file"; done
"${P[@]}" -f seed.sql
"${P[@]}" -f seed.sql   # seeding twice must be safe
"${P[@]}" -f tests/checks.sql
echo "Database checks passed"
