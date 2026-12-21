#!/bin/sh
# Günde bir yedek alır, her yedeği ayrı ve geçici bir Postgres'e geri yükleyip dener. 14 gün saklar.
# "yedek.sh bir-kez" tek tur çalışır. Bağlantı PG* ortam değişkenlerinden gelir.
set -eu
export LC_ALL=C

dene() {
  tmp=$(mktemp -d)
  initdb -D "$tmp/pg" -U postgres --auth=trust >/dev/null
  pg_ctl -D "$tmp/pg" -w -o "-p 5599 -c listen_addresses='' -c unix_socket_directories='$tmp'" -l "$tmp/log" start >/dev/null
  ok=1
  (
    unset PGPASSWORD PGDATABASE PGUSER
    export PGHOST="$tmp" PGPORT=5599 PGUSER=postgres
    psql -qc 'create database deneme' postgres
    pg_restore --exit-on-error --no-owner --no-privileges -d deneme "$1"
    psql -tAc "select 'users=' || (select count(*) from users) || ' questions=' || (select count(*) from questions) || ' migrations=' || (select count(*) from migrations)" deneme
  ) || ok=0
  pg_ctl -D "$tmp/pg" -m immediate stop >/dev/null || true
  rm -rf "$tmp"
  [ "$ok" = 1 ]
}

tur() {
  f="/yedek/telafi-$(date -u +%Y%m%d-%H%M%S).dump"
  pg_dump -Fc -f "$f.yarim" && mv "$f.yarim" "$f"
  echo "yedek alındı: $(basename "$f") $(wc -c < "$f") bayt"
  if sonuc=$(dene "$f"); then echo "geri yükleme denendi: $sonuc"; else echo "HATA: geri yükleme denemesi başarısız: $(basename "$f")" >&2; return 1; fi
  find /yedek -name 'telafi-*.dump' -mtime +14 -delete
}

if [ "${1:-}" = bir-kez ]; then tur; exit; fi
sleep 60
while true; do
  tur || echo "HATA: yedek turu başarısız" >&2
  sleep 86400
done
