#!/bin/bash
# app/ を GitHub Pages（gh-pages ブランチ）に公開する。ダブルクリックで実行
cd "$(dirname "$0")/.." || exit 1
git push origin main && git push origin "$(git subtree split --prefix app main)":refs/heads/gh-pages --force
echo "公開しました: https://toshikazusasage-hub.github.io/manabi-app/"
