#!/bin/sh
# Builds dist/ratrace-itch.zip for itch.io (HTML game, index.html at the top level).
set -eu
cd "$(dirname "$0")/.."
FILES="auth.js bot.js dialog.js controls.js core.js engine.js menu.js multi.js sectors.js solo.js favicon.svg rat.glb cheese.glb"
OUT=dist/itch
rm -rf "$OUT" dist/ratrace-itch.zip
mkdir -p "$OUT"
for f in $FILES; do cp "$f" "$OUT/"; done
cp playtogether.html "$OUT/index.html"
(cd "$OUT" && zip -qr ../ratrace-itch.zip .)
echo "Built dist/ratrace-itch.zip ($(du -h dist/ratrace-itch.zip | cut -f1))"
