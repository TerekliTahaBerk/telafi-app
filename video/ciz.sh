#!/bin/bash
# Bir kompozisyonu tam çözünürlükte çizer: ./ciz.sh Telafi out/telafi.mp4
cd "$(dirname "$0")"
C="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell"
npx remotion render "$1" "$2" --crf=16 --color-space=bt709 --audio-bitrate=320k --concurrency="${ESZ:-5}" --browser-executable="$C" --log=error </dev/null
