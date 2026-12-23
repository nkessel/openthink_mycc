#!/usr/bin/env bash
# Builds the Topics mockup (Dec 21) into a folder you can publish as the artifact.
#   bash mockups/topics/topics-dec21/make.sh OUT_DIR
# It builds today's map from src/ with ../../tutorial/build-map.mjs (TypeScript only; set TS_PATH if it isn't in
# node_modules), then adds the review panel and the simpler Topics view (mktp.js, mktp.css). Two mockup-only changes
# to the built map: the Topics page hands its callbacks to window.__mkTopicsCb (so a topic's groups open on the map,
# as on today's page), and the logos are packed into four script files (an artifact page can't load pictures from
# other sites). Nothing here touches the live map.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${1:?give an output folder}"
node "$here/../../tutorial/build-map.mjs" "$out"
t="$out/src/topics.js"
before='export function createTopicsView(cb) {'
grep -qF "$before" "$t" || { echo "make.sh: createTopicsView in topics.js changed; update the patch" >&2; exit 1; }
python3 - "$t" "$before" <<'PY'
import sys
p, before = sys.argv[1], sys.argv[2]
s = open(p).read()
s = s.replace(before, before + "\n    window.__mkTopicsCb = cb;", 1)
open(p, "w").write(s)
PY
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
cp "$here/../../tutorial/tutorial-dec14/mk.css" "$out/mk.css"
cp "$here/mktp.css" "$here/mktp.js" "$out/"
python3 - "$out/index.html" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
s = s.replace("<title>MA Climate Organization Map</title>", "<title>Mockup: Topics (Dec 21)</title>\n    <meta name=\"claude:search\" content=\"A design mockup of a simpler Topics page for a climate organization map. A review panel lists numbered options for how topics are shown, what the two topic lists are called and which shows first; pick options, try them on the page and send your picks. Dark cards with topic icons, group logos and counts.\">\n    <script>window.__mkStartHash = location.hash;</script>", 1)
s = s.replace("</head>", '  <link rel="stylesheet" href="./mk.css">\n  <link rel="stylesheet" href="./mktp.css">\n  </head>', 1)
s = s.replace("</body>", '  <script type="module" src="./mktp.js"></script>\n  </body>', 1)
open(p, "w").write(s)
PY
echo "make.sh: built the Topics mockup in $out"
