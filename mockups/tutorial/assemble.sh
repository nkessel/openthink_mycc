#!/usr/bin/env bash
# Puts a mockup folder together with the map's data files from public/, ready to publish as an artifact.
# Usage (from the repo root): bash mockups/tutorial/assemble.sh mockups/tutorial/improvements-dec6 /tmp/out
# Then publish every file under /tmp/out (keep the folder paths, e.g. assets/main-….js, geo/ma-towns.geojson).
set -euo pipefail
src="${1:?mockup folder}"; out="${2:?output folder}"
here="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p "$out"
cp -R "$src"/. "$out"/
for f in data.json thoughts.json topics.json topics-wiki.json topics-wiki-catalog.json; do cp "$here/public/$f" "$out/$f"; done
for d in geo maps money sectors about; do mkdir -p "$out/$d"; cp -R "$here/public/$d"/. "$out/$d"/; done
echo "Ready in $out ($(find "$out" -type f | wc -l | tr -d ' ') files)"
