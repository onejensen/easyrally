#!/bin/bash
# Arranca la versión anterior del servidor, crea datos, y luego la versión nueva sobre la misma base.
set -e -m
cd "$(dirname "$0")/.."
D=$(mktemp -d); LOG="$D/wrangler.log"; P=
git show df7533d:server/worker.js > server/.old-worker.mjs
stop(){ [ -n "$P" ] && { kill -- -"$P" 2>/dev/null || true; wait "$P" 2>/dev/null || true; }; P=; }
trap 'stop; rm -f server/.old-worker.mjs' EXIT
up(){ : > "$LOG"; "$@" > "$LOG" 2>&1 & P=$!
 for i in $(seq 150); do grep -q "Ready on" "$LOG" && return 0; sleep 1; done; cat "$LOG"; exit 1; }
up npx wrangler@4.172.1 dev server/.old-worker.mjs --local --ip 127.0.0.1 --port 8795 --persist-to "$D"
node server/test-migrate.cjs old "$D"
stop
up npx wrangler@4.172.1 dev --local --ip 127.0.0.1 --port 8795 --persist-to "$D" --var DEV_TOOLS:1 --var ADMIN_KEY:test-admin
node server/test-migrate.cjs new "$D"
