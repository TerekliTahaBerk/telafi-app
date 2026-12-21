#!/usr/bin/env bash
# Yalnızca bu projeye ait yerel Postgres (port 5544). Makinedeki diğer Postgres'e dokunmaz.
# Kullanım: scripts/db-local.sh [start|stop|status]
set -euo pipefail
# macOS: locale tanımsızsa Postgres "multithreaded during startup" diyerek açılmıyor.
export LC_ALL=C
cd "$(dirname "$0")/.."
PG_BIN="${PG_BIN:-/opt/homebrew/opt/postgresql@17/bin}"
DATA="$PWD/tmp/pg"
PORT=5544
case "${1:-start}" in
  start)
    if [ ! -f "$DATA/PG_VERSION" ]; then
      mkdir -p "$DATA"
      "$PG_BIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 --locale=C >/dev/null
    fi
    if ! "$PG_BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
      "$PG_BIN/pg_ctl" -D "$DATA" -l "$DATA/server.log" -w -t 30 \
        -o "-p $PORT -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" start >/dev/null
    fi
    for db in telafi telafi_test; do
      "$PG_BIN/psql" -h 127.0.0.1 -p $PORT -U postgres -tAc "select 1 from pg_database where datname='$db'" | grep -q 1 ||
        "$PG_BIN/createdb" -h 127.0.0.1 -p $PORT -U postgres "$db"
    done
    echo "Postgres hazır: 127.0.0.1:$PORT (telafi, telafi_test)"
    ;;
  stop) "$PG_BIN/pg_ctl" -D "$DATA" -m fast stop ;;
  status) "$PG_BIN/pg_ctl" -D "$DATA" status ;;
  *) echo "Kullanım: $0 [start|stop|status]" >&2; exit 2 ;;
esac
