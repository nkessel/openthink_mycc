#!/usr/bin/env bash
# Builds the Tutorial mockup (Dec 14) into a folder you can publish as the artifact.
#   bash mockups/tutorial/tutorial-dec14/make.sh OUT_DIR
# It builds today's map from src/ with ../build-map.mjs (no npm install needed: TypeScript only, set TS_PATH if it
# isn't in node_modules), then adds the review panel and the tutorial. The one change to the map itself: when the
# tutorial opens a group, its zoom is multiplied by window.__mkFrameK (Tutorial 7). Nothing here touches the live map.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${1:?give an output folder}"
node "$here/../build-map.mjs" "$out"
g="$out/src/graph.js"
before='Math.min(2.2, availW / (2 * outer), availH / (2 * outerY)))'
grep -qF "$before" "$g" || { echo "make.sh: the group framing line in graph.js changed; update the patch" >&2; exit 1; }
python3 - "$g" "$before" <<'PY'
import sys
p, before = sys.argv[1], sys.argv[2]
s = open(p).read()
s = s.replace(before, before + " * (window.__mkFrameK || 1)", 1)
open(p, "w").write(s)
PY
# Logos: an artifact page can't load images from other sites, and ~1,000 logo files is too many to publish, so the 64px
# copies (public/logos/web/s/) go into four small script files as data: URIs (a few hundred per file would stop the
# page being shareable outside), and every logo the map asks for, at any size, uses that copy.
repo="$(cd "$here/../../.." && pwd)"
python3 - "$repo/public/logos/web/s" "$out/src" <<'PY'
import base64, json, os, sys
src, dst = sys.argv[1], sys.argv[2]
names = sorted(f[:-5] for f in os.listdir(src) if f.endswith(".webp"))
parts = 4
for k in range(parts):
    chunk = {n: "data:image/webp;base64," + base64.b64encode(open(os.path.join(src, n + ".webp"), "rb").read()).decode() for n in names[k::parts]}
    open(os.path.join(dst, f"mklogos-{k + 1}.js"), "w").write("export default " + json.dumps(chunk) + ";\n")
w = os.path.join(dst, "weblogos.js")
s = open(w).read()
full = '`${m[1]}logos/web/${m[2].replace(/\\.[a-z]+$/i, "")}.webp`'
size = '`${m[1]}logos/web/${dir}/${m[2]}.webp`'
if s.count(full) != 1 or s.count(size) != 1:
    sys.exit("make.sh: weblogos.js changed; update the logo patch")
s = s.replace(full, '(MKL[m[2].replace(/\\.[a-z]+$/i, "")] || url)').replace(size, "(MKL[m[2]] || url)")
head = "".join(f'import L{k + 1} from "./mklogos-{k + 1}.js";\n' for k in range(parts))
s = head + "const MKL = Object.assign({}, " + ", ".join(f"L{k + 1}" for k in range(parts)) + ");\n" + s
open(w, "w").write(s)
PY
cp "$here/mk.css" "$here/mkt.css" "$here/mkt.js" "$out/"
python3 - "$out/index.html" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
s = s.replace("<title>MA Climate Organization Map</title>", "<title>Mockup: Tutorial (Dec 14)</title>\n    <meta name=\"claude:search\" content=\"A design mockup of a climate organization network map with a guided tutorial on top. A review panel lists the options for how the tutorial works; pick one, start the tutorial and send your picks. A dark map of circles and lines, with a small card that walks through each part.\">", 1)
s = s.replace("</head>", '  <link rel="stylesheet" href="./mk.css">\n  <link rel="stylesheet" href="./mkt.css">\n  </head>', 1)
s = s.replace("</body>", '  <script src="./mkt.js"></script>\n  </body>', 1)
open(p, "w").write(s)
PY
echo "make.sh: built the Tutorial mockup in $out"
