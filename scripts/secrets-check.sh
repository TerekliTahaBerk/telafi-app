#!/usr/bin/env bash
# Commit edilecek dosyalarda ve git geçmişinde anahtar arar. Bulduğu değeri yazmaz, yalnızca dosya adını yazar.
set -uo pipefail
cd "$(dirname "$0")/.."
PATTERN='sk-ant-[A-Za-z0-9_-]{20,}|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}'
bad=0
files=$(git ls-files -co --exclude-standard | grep -vxF 'scripts/secrets-check.sh')
hits=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -lIE -- "$PATTERN" 2>/dev/null || true)
[ -n "$hits" ] && { echo "Anahtar biçimi bulundu:"; echo "$hits"; bad=1; }
if git rev-parse -q --verify HEAD >/dev/null; then
  hist=$(git log --all --format='commit %h' --name-only -G"$PATTERN" --extended-regexp -- . ':!scripts/secrets-check.sh' 2>/dev/null)
  [ -n "$hist" ] && { echo "Git geçmişinde anahtar biçimi:"; echo "$hist"; bad=1; }
fi
# .env.local içindeki gerçek değerler başka bir dosyaya sızmış mı?
if [ -f .env.local ]; then
  while IFS='=' read -r k v; do
    case "$k" in *KEY|*TOKEN|*SECRET|*KEY_ID|*ISSUER_ID) ;; *) continue ;; esac
    [ "${#v}" -ge 8 ] || continue
    leak=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -lIF -- "$v" 2>/dev/null || true)
    [ -n "$leak" ] && { echo "$k değeri şu dosyalarda geçiyor:"; echo "$leak"; bad=1; }
  done < .env.local
fi
git ls-files | grep -E '(^|/)\.env(\.local)?$|\.p8$|\.p12$|\.mobileprovision$' && { echo "Gizli dosya takip ediliyor"; bad=1; }
[ $bad -eq 0 ] && echo "Anahtar bulunmadı."
exit $bad
