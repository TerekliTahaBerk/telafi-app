#!/usr/bin/env bash
# Bütün denetimleri aynı anda koşar; biri kalırsa çıktısını yazar ve hata koduyla biter.
set -uo pipefail
cd "$(dirname "$0")/.."
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
names=()
run() { local n=$1 d=$2; shift 2; names+=("$n"); ( cd "$d" && "$@" >"$out/$n" 2>&1; echo $? >"$out/$n.kod" ) & }
run tip-ortak packages/shared npx tsc -p .
run tip-api apps/api npx tsc -p .
run tip-mobil apps/mobile npx tsc --noEmit
run test-ortak packages/shared npx vitest run
run test-api apps/api npx vitest run
[ -f apps/mobile/vitest.config.ts ] && run test-mobil apps/mobile npx vitest run
run gizli . scripts/secrets-check.sh
wait
bad=0
for n in "${names[@]}"; do
  if [ "$(cat "$out/$n.kod")" = 0 ]; then echo "✓ $n $(grep -oE '[0-9]+ passed \([0-9]+\)' "$out/$n" | tail -1)"; else bad=1; echo "✗ $n"; tail -n 60 "$out/$n"; fi
done
exit $bad
