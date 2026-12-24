#!/bin/bash
# Seçilen anların karelerini tek levhada toplar: ./kareler.sh 0.5 1.9 4.2
cd "$(dirname "$0")"
C="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell"
liste=$(python3 -c "import sys;print(','.join(str(round(float(a)*${KARE:-60})) for a in sys.argv[1:]))" "$@")
D="out/kare-${AD:-levha}"
mkdir -p "$D"; find "$D" -name '*.jpeg' -delete
npx remotion render "${KOMP:-Telafi}" "$D" --sequence --frames="$liste" --image-format=jpeg --scale="${OLCEK:-0.35}" --concurrency="${ESZ:-3}" --browser-executable="$C" --log=error < /dev/null || exit 1
python3 - "$D" "${SUTUN:-6}" <<'P'
import sys,glob
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/*.jpeg')); c=min(int(sys.argv[2]),len(fs))
im=[Image.open(f) for f in fs]; w,h=im[0].size; r=-(-len(im)//c)
s=Image.new('RGB',(c*(w+8),r*(h+8)),'#888')
for i,x in enumerate(im): s.paste(x,((i%c)*(w+8),(i//c)*(h+8)))
s.save(sys.argv[1]+'.jpg',quality=88); print(sys.argv[1]+'.jpg',s.size,len(im))
P
