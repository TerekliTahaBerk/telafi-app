#!/usr/bin/env bash
# Yerel API ve işçi: sahte model, mailler apps/api/tmp/mail içine yazılır, hiçbir dış servise gitmez.
set -euo pipefail
cd "$(dirname "$0")/../apps/api"
export NODE_ENV=development PORT="${PORT:-8080}" PUBLIC_URL="${PUBLIC_URL:-http://localhost:${PORT:-8080}}" AI_FAKE=1
export APP_SECRET=yalnizca-yerel-gelistirme-sirri-0123456789 DATABASE_URL="${DATABASE_URL:-postgres://postgres@127.0.0.1:5544/telafi}"
export REVIEW_EMAIL=inceleme@telafi.test REVIEW_CODE=424242 ALLOW_XCODE_IAP=1
export CHROMIUM_PATH="${CHROMIUM_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
unset ANTHROPIC_API_KEY RESEND_API_KEY || true
trap 'kill 0' EXIT
node src/worker.ts &
node src/server.ts
