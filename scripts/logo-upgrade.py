"""Look for sharper copies of the map's small logos (Dec 6, Nathan: "any other logos that are that low res that we can improve?").

For each group shown on the map whose logo's longer side is 160px or less, read the group's own website (the same
candidates as fetch-logos.py) and keep up to three images that are clearly bigger than ours. Writes them to
research/logo-upgrade/<id>-<n>.png, a report.json, and contact sheets (ours on the left, candidates to its right)
for a person to review. Nothing in public/ changes.
Usage: python3 scripts/logo-upgrade.py public/data.json
"""
import json, os, sys, importlib.util
from PIL import Image, ImageDraw

spec = importlib.util.spec_from_file_location("fl", os.path.join(os.path.dirname(__file__), "fetch-logos.py"))
fl = importlib.util.module_from_spec(spec)
sys.argv_saved = sys.argv
spec.loader.exec_module(fl)

OUT = "research/logo-upgrade"
os.makedirs(OUT, exist_ok=True)
data = json.load(open(sys.argv[1]))
groups = [g for g in data["coalitions"] + data["organizations"] if g.get("logo") and not g.get("hidden")]
report, rows = {}, []
for g in groups:
    path = os.path.join("public", g["logo"])
    try:
        ours = Image.open(path).convert("RGBA")
    except Exception:
        continue
    if max(ours.size) > 160:
        continue
    site = g.get("website") or ""
    if not site.startswith("http"):
        report[g["id"]] = {"ours": ours.size, "status": "no website"}
        continue
    try:
        cands = fl.candidates(site)
    except Exception as e:
        report[g["id"]] = {"ours": ours.size, "status": f"site error: {type(e).__name__}"}
        continue
    kept = []
    for kind, u in cands:
        if len(kept) >= 3:
            break
        try:
            r = fl.get(u)
            if r.status_code != 200:
                continue
            im = fl.to_png(r.content, r.headers.get("content-type", ""), u)
            if not im or max(im.size) < max(ours.size) * 1.5:
                continue
            n = len(kept) + 1
            big = im.copy()
            big.thumbnail((512, 512))
            big.save(f"{OUT}/{g['id']}-{n}.png")
            kept.append({"n": n, "kind": kind, "url": u, "size": list(im.size)})
        except Exception:
            continue
    report[g["id"]] = {"ours": list(ours.size), "site": site, "candidates": kept}
    if kept:
        rows.append((g, ours, kept))
    print(g["id"], ours.size, len(kept), flush=True)
json.dump(report, open(f"{OUT}/report.json", "w"), indent=1)

# contact sheets: 12 rows each; each cell 180x180 on a checker so transparency shows
CELL, PER = 180, 12
def checker():
    c = Image.new("RGBA", (CELL, CELL), (255, 255, 255, 255))
    d = ImageDraw.Draw(c)
    for y in range(0, CELL, 12):
        for x in range(0, CELL, 12):
            if (x // 12 + y // 12) % 2:
                d.rectangle([x, y, x + 11, y + 11], fill=(225, 225, 225, 255))
    return c
def cell(im, label):
    c = checker()
    t = im.copy()
    if max(t.size) < 160:  # show ours at the size it would be drawn, so the blur shows
        t = t.resize((max(1, t.size[0] * 160 // max(t.size)), max(1, t.size[1] * 160 // max(t.size))), Image.BILINEAR)
    else:
        t.thumbnail((160, 160))
    c.alpha_composite(t, ((CELL - t.size[0]) // 2, (CELL - 16 - t.size[1]) // 2))
    ImageDraw.Draw(c).text((4, CELL - 14), label[:28], fill=(0, 0, 0, 255))
    return c
for s in range(0, len(rows), PER):
    chunk = rows[s:s + PER]
    sheet = Image.new("RGBA", (CELL * 4 + 260, CELL * len(chunk)), (255, 255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for i, (g, ours, kept) in enumerate(chunk):
        y = i * CELL
        d.text((6, y + 8), g["id"][:40], fill=(0, 0, 0, 255))
        d.text((6, y + 24), f"ours {ours.size[0]}x{ours.size[1]}", fill=(0, 0, 0, 255))
        sheet.alpha_composite(cell(ours, "ours"), (260, y))
        for j, k in enumerate(kept):
            im = Image.open(f"{OUT}/{g['id']}-{k['n']}.png").convert("RGBA")
            sheet.alpha_composite(cell(im, f"{k['n']} {k['kind']} {k['size'][0]}x{k['size'][1]}"), (260 + CELL * (j + 1), y))
    sheet.convert("RGB").save(f"{OUT}/sheet-{s // PER + 1}.png")
print("groups with bigger candidates:", len(rows))
