#!/bin/sh
# Builds the test version PROTOCOL α (alpha/index.html) from the working index.html:
# 1) iso20.py — own storage keys (alpha20:), no cloud, own title; 2) push20.py — no server reminders;
# 3) ui20.py — design 2.0 (css20.css, js20.js) and the «Щоденник» screen.
# alpha/sw.js, alpha/manifest.json and the icons are kept as files. Run from anywhere: sh tools/alpha20/build.sh
set -e
cd "$(dirname "$0")/../.."
cp index.html alpha/index.html
python3 tools/alpha20/iso20.py >/dev/null
python3 tools/alpha20/push20.py
python3 tools/alpha20/ui20.py >/dev/null
echo "alpha/index.html built"
