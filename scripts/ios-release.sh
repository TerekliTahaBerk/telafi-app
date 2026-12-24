#!/usr/bin/env bash
# App Store derlemesini hazırlar ve App Store Connect'e yükler. İncelemeye GÖNDERMEZ.
#
#   bash scripts/ios-release.sh          arşivle, imzala, yükle (.env.local içinde ASC_* gerekir)
#   bash scripts/ios-release.sh --arsiv  yalnızca imzasız arşiv; anahtar gerekmez, hiçbir yere bir şey gitmez
#   bash scripts/ios-release.sh --yukle  var olan arşivi yeniden derlemeden imzala ve yükle
#   AZ_YER=1 bash scripts/ios-release.sh  disk doluysa: paketleri buradan yer kaplamadan kopyalar (önce `npm ci`),
#                                         hata ayıklama bilgisini satır numarasıyla sınırlar
#
# Son commit'in temiz bir kopyasından derler; çalışma klasöründeki apps/mobile/ios'a dokunmaz.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
OUT=$ROOT/tmp/ios-release
SRC=$OUT/src
ARCHIVE=$OUT/Telafi.xcarchive
TEAM=G2FJ8944LT
BUNDLE=com.digiones.telafi
API_URL=https://telafi.digiones.com
ONLY_ARCHIVE=0
ONLY_UPLOAD=0
case "${1:-}" in
  "") ;;
  --arsiv) ONLY_ARCHIVE=1 ;;
  --yukle) ONLY_UPLOAD=1 ;;
  *) echo "Bilinmeyen seçenek: $1" >&2; exit 1 ;;
esac

fail() { echo "HATA: $*" >&2; exit 1; }

# .env.local'dan tek bir değeri okur, ekrana yazmaz.
env_value() { sed -n "s/^$1=//p" "$ROOT/.env.local" 2>/dev/null | head -1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"; }

if [ $ONLY_ARCHIVE -eq 0 ]; then
  KEY_ID=$(env_value ASC_KEY_ID); ISSUER=$(env_value ASC_ISSUER_ID); KEY_PATH=$(env_value ASC_KEY_PATH)
  KEY_PATH=${KEY_PATH/#\~/$HOME}
  [ -n "$KEY_ID" ] && [ -n "$ISSUER" ] && [ -n "$KEY_PATH" ] || fail ".env.local içinde ASC_KEY_ID, ASC_ISSUER_ID ve ASC_KEY_PATH dolu olmalı."
  [ -f "$KEY_PATH" ] || fail "ASC_KEY_PATH bir dosyayı göstermiyor."
  curl -fsS --max-time 15 "$API_URL/health" >/dev/null || fail "$API_URL yanıt vermiyor; yüklemeden önce API çalışmalı."
fi

APP=$ARCHIVE/Products/Applications/Telafi.app

if [ $ONLY_UPLOAD -eq 1 ]; then
[ -d "$APP" ] || fail "yüklenecek arşiv yok: $ARCHIVE"
BUILD=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' "$APP/Info.plist")
echo "Var olan arşiv kullanılıyor, derleme numarası $BUILD"
else

if [ -n "$(git status --porcelain -- apps/mobile packages package.json package-lock.json)" ]; then
  echo "Uyarı: commit edilmemiş değişiklikler bu derlemeye girmez."
fi

COMMIT=$(git rev-parse --short HEAD)
BUILD=$(date -u +%Y%m%d%H%M)
echo "Commit $COMMIT, derleme numarası $BUILD"

rm -rf "$SRC" "$ARCHIVE" "$OUT/export"
# Panelin Hatalar sekmesindeki kod satırını kaynağa çevirir: npx metro-symbolicate tmp/ios-release/harita/<derleme>.map 1 <sayı>
MAPS=$OUT/harita
mkdir -p "$SRC" "$MAPS"
git archive HEAD | tar -x -C "$SRC"

echo "1/4 Paketler kuruluyor"
SMALL=()
if [ -n "${AZ_YER:-}" ]; then
  cmp -s package-lock.json "$SRC/package-lock.json" || fail "package-lock.json commit'tekinden farklı; AZ_YER ile derlenemez."
  # APFS kopyası: dosyalar değişene kadar diskte yer kaplamaz.
  for m in node_modules apps/*/node_modules packages/*/node_modules; do [ ! -d "$m" ] || cp -cR "$m" "$SRC/$m"; done
  SMALL=(CLANG_DEBUG_INFORMATION_LEVEL=line-tables-only COMPILER_INDEX_STORE_ENABLE=NO)
else
  (cd "$SRC" && npm ci --no-audit --no-fund --loglevel=error) >"$OUT/1-npm.log" 2>&1 || fail "npm ci başarısız: $OUT/1-npm.log"
fi

echo "2/4 iOS projesi üretiliyor"
export EXPO_PUBLIC_API_URL=$API_URL EXPO_NO_TELEMETRY=1 CI=1 LANG=en_US.UTF-8
(cd "$SRC/apps/mobile" && npx expo prebuild --platform ios --clean) >"$OUT/2-prebuild.log" 2>&1 || fail "prebuild başarısız: $OUT/2-prebuild.log"

echo "3/4 Arşivleniyor (uzun sürer)"
# Uygulamanın entitlement'ı yok; imza dışa aktarırken atılıyor.
[ "$(/usr/libexec/PlistBuddy -c 'Print' "$SRC/apps/mobile/ios/Telafi/Telafi.entitlements" | grep -c '=')" -eq 0 ] \
  || fail "Telafi.entitlements artık boş değil. İmzasız arşiv yetkileri kaybeder; betiği güncelle."
xcodebuild archive \
  -workspace "$SRC/apps/mobile/ios/Telafi.xcworkspace" -scheme Telafi -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath "$OUT/derived" -archivePath "$ARCHIVE" \
  -jobs "${JOBS:-6}" -quiet \
  CURRENT_PROJECT_VERSION="$BUILD" DEVELOPMENT_TEAM="$TEAM" CODE_SIGNING_ALLOWED=NO SOURCEMAP_FILE="$MAPS/$BUILD.map" ${SMALL[@]+"${SMALL[@]}"} \
  >"$OUT/3-archive.log" 2>&1 || fail "arşiv başarısız: $OUT/3-archive.log"

/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $BUILD" "$APP/Info.plist"
/usr/libexec/PlistBuddy -c "Set :ApplicationProperties:CFBundleVersion $BUILD" "$ARCHIVE/Info.plist"
fi

# Yüklemeden önce son bakış: doğru kimlik, doğru sunucu, geliştirme adresi yok.
[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist")" = "$BUNDLE" ] || fail "bundle kimliği yanlış"
[ -f "$APP/main.jsbundle" ] || fail "JavaScript paketi arşivde yok"
grep -qa "$API_URL" "$APP/main.jsbundle" || fail "paket $API_URL adresini içermiyor"
if grep -qa 'http://localhost:8080' "$APP/main.jsbundle"; then fail "pakette yerel API adresi var"; fi
echo "Arşiv hazır: $ARCHIVE ($(du -sh "$APP" | cut -f1))"

if [ $ONLY_ARCHIVE -eq 1 ]; then echo "İmzalanmadı, yüklenmedi."; exit 0; fi

echo "4/4 İmzalanıp App Store Connect'e yükleniyor"
# Anahtarın yetkisi App Manager; bulutta imzalayamaz. Telafi'nin kendi anahtarlığındaki sertifikayla imzalanır.
SIGNING=$(ASC_KEY_ID=$KEY_ID ASC_ISSUER_ID=$ISSUER ASC_KEY_PATH=$KEY_PATH node "$ROOT/scripts/asc-profile.mjs") || fail "imza sertifikası ya da profil hazırlanamadı"
CERT=${SIGNING%%$'\t'*}; PROFILE=${SIGNING#*$'\t'}

# codesign sertifikayı yalnızca arama listesindeki anahtarlıklarda bulur. Listeye eklenir, çıkarken geri alınır.
KEYCHAIN=$HOME/.config/telafi/telafi-build.keychain-db
set_keychains() { # $1: ekle | cikar
  local list=() k
  while IFS= read -r k; do [ -n "$k" ] && [ "$k" != "$KEYCHAIN" ] && list+=("$k"); done \
    < <(security list-keychains -d user | sed -e 's/^ *"//' -e 's/"$//')
  [ "$1" = ekle ] && list+=("$KEYCHAIN")
  security list-keychains -d user -s "${list[@]}"
}
trap 'set_keychains cikar' EXIT
set_keychains ekle
cat >"$OUT/export.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>$TEAM</string>
  <key>signingStyle</key><string>manual</string>
  <key>signingCertificate</key><string>$CERT</string>
  <key>provisioningProfiles</key><dict><key>$BUNDLE</key><string>$PROFILE</string></dict>
  <key>manageAppVersionAndBuildNumber</key><false/>
  <key>uploadSymbols</key><true/>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportPath "$OUT/export" -exportOptionsPlist "$OUT/export.plist" \
  -authenticationKeyPath "$KEY_PATH" -authenticationKeyID "$KEY_ID" -authenticationKeyIssuerID "$ISSUER" \
  >"$OUT/4-upload.log" 2>&1 || fail "imza ya da yükleme başarısız: $OUT/4-upload.log"

echo "Yüklendi: $(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$APP/Info.plist") ($BUILD). App Store Connect işlemeyi bitirince sürüm sayfasında Build bölümünden seç."
echo "Bu betik incelemeye göndermez."
