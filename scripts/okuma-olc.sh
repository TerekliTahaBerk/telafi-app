#!/usr/bin/env bash
# Okuma ölçümü: anahtarı .env.local dosyasından alır, yerel veritabanını kullanır. Seçenekler: --gorsel, --tavan=5, --model=...
# SAHTE=1 ile modele gitmeden betiğin kendisi denenir.
set -euo pipefail
cd "$(dirname "$0")/../apps/api"
export APP_SECRET=yalnizca-yerel-gelistirme-sirri-0123456789 DATABASE_URL="${DATABASE_URL:-postgres://postgres@127.0.0.1:5544/telafi}"
export CHROMIUM_PATH="${CHROMIUM_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -n "${SAHTE:-}" ] && export AI_FAKE=1
exec node --env-file=../../.env.local scripts/okuma-olc.ts "$@"
