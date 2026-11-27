#!/bin/bash
# Mac で動作確認する：ダブルクリック → ブラウザで http://localhost:8000 が開く（終了は Ctrl+C）
cd "$(dirname "$0")/../app" || exit 1
( sleep 1; open "http://localhost:8000" ) &
python3 -m http.server 8000
