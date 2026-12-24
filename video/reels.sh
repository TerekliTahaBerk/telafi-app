#!/bin/bash
# Günlük reels'leri çizer: ./reels.sh h1            (bir hafta)
#                          ./reels.sh h2-pzt h2-sal (tek tek)   -> out/reels/<id>.mp4
#                          ./reels.sh h1 h2 h3 h4   (bütün ay)
#                          ./reels.sh acilis        (açılış filmi)
# CRF: sıkıştırma (15); tarayıcıdan yükleme sınırı 10 MB, açılış filmi CRF=18 ile çizilir.
# Paket bir kez kurulur. ES: aynı anda çizilen video (2), ESZ: video başına sekme (3).
set -e
cd "$(dirname "$0")"
C="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell"
[ -f public/ses/efekt/yatak.wav ] || python3 efekt.py
[ -f public/ses/soz/son-cagri.wav ] || python3 seslendir.py
[ -f public/ses/muzik-acilis.wav ] || python3 src/acilis/muzik.py
[ -f public/kare/icgoru.png ] || cp ../store/gorsel/ekran/icgoru.png public/kare/
P=$(mktemp -d)/paket
npx remotion bundle --out-dir="$P" --log=error </dev/null
mkdir -p out/reels
yap() {
  npx remotion render "$P" "$1" "$P/$1.mp4" --codec=h264 --crf="${CRF:-15}" --pixel-format=yuv420p --color-space=bt709 --audio-bitrate=320k --concurrency="${ESZ:-3}" --browser-executable="$C" --log=error </dev/null
  # Telefonda duyulsun: 3 dB yukarı, tepe -1,5 dB'de tutulur. Görüntü yeniden sıkıştırılmaz.
  ffmpeg -v error -y -i "$P/$1.mp4" -c:v copy -af "volume=3dB,alimiter=limit=0.84:level=false" -c:a aac -b:a 256k -ar 48000 -movflags +faststart "out/reels/$1.mp4" </dev/null
  mv "$P/$1.mp4" "$P/bitti.mp4"
}
export -f yap; export P C ESZ
python3 - "$@" <<'P' | xargs -P "${ES:-2}" -I{} bash -c 'yap {}'
import json, sys
if 'acilis' in sys.argv[1:]: print('acilis')
for r in json.load(open('../sosyal/takvim.json')):
    if any(r['id'] == a or r['id'].split('-')[0] == a for a in sys.argv[1:]):
        print(r['id'])
P
ls -la out/reels
