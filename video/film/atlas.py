"""Pack the photos into the textures the film's renderer uses (public/atlas/, gitignored) and write scene.json.

    py -3.11 video/film/atlas.py      (after pick_wall.py, fetch_heroes.py and mosaic.py)
"""
import json
import math
import random
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE / "public" / "atlas"
OUT.mkdir(parents=True, exist_ok=True)
G, PICTURE = 71, "115886857"
wall = json.loads((HERE / "wall.json").read_text())
picture = json.loads((HERE / "data" / f"mosaic_{PICTURE}.json").read_text())
logo = json.loads((HERE / "data" / "mosaic_logo.json").read_text())
demos = json.loads((HERE / "data" / "demos.json").read_text(encoding="utf8"))


def pack(paths, name, cols, w, h):
    sheet = Image.new("RGB", (cols * w, math.ceil(len(paths) / cols) * h), (236, 238, 237))
    with ThreadPoolExecutor(8) as ex:
        for i, im in enumerate(ex.map(lambda p: Image.open(p).convert("RGB").resize((w, h), Image.LANCZOS), paths)):
            sheet.paste(im, (i % cols * w, i // cols * h))
    sheet.save(OUT / f"{name}.jpg", quality=92, subsampling=0)
    return {"cols": cols, "w": w, "h": h, "W": sheet.width, "H": sheet.height}


# The order of the wall in the search scenes: mixed colors; the photos seen up close also get a sharp copy.
order = list(range(G * G))
random.Random(11).shuffle(order)
pinks = [i for i in order if wall[i]["color"] == "pink"]
keep = set(pinks[:170])  # the wall shown in the search scenes keeps the catalog's usual share of pink
order = [i for i in order if i not in set(pinks) - keep] + [i for i in pinks if i not in keep]
c = (G - 1) / 2
slots = sorted(range(G * G), key=lambda s: max(abs(s % G - c), abs(s // G - c) * 1.0))
place = [0] * (G * G)
for s, i in zip(slots, order):
    place[s] = i  # slot -> photo
# Checked by eye: underwear-like, logo-only or unreadable crops trade places with better photos from a row the camera never sees.
AWAY = [(32, 23), (33, 40), (34, 34), (35, 42), (35, 41), (36, 37), (40, 42), (41, 35), (40, 37), (30, 42), (31, 23), (34, 29), (29, 23), (38, 37), (38, 30), (40, 23)]
GOOD = [(28, c) for c in (24, 26, 27, 28, 29, 33, 35, 36, 38, 39, 40, 41, 42, 44, 45, 46)]
for (r1, c1), (r2, c2) in zip(AWAY, GOOD):
    a, b = r1 * G + c1, r2 * G + c2
    place[a], place[b] = place[b], place[a]
FOCUS = (24, 45)  # cell of the picture where the pull-back starts (in the pink cardigan)
near = {place[s] for s in slots[:400]}
near |= {picture[s][0] for s in range(G * G) if abs(s % G - FOCUS[0]) <= 4 and abs(s // G - FOCUS[1]) <= 4}
near = sorted(near)
P = HERE / "public"
files = lambda ids: [P / "wall" / f"{wall[i]['sku']}.jpg" for i in ids]
heroes = sorted({r["sku"] for s in demos["searches"].values() for r in s["results"]})
meta = {
    "G": G, "count": G * G, "focus": FOCUS, "place": place, "near": near, "heroes": heroes, "picture": picture, "logo": logo,
    "atlas": {"wall": pack(files(range(G * G)), "wall", 81, 100, 128), "near": pack(files(near), "near", 25, 317, 405),
              "hero": pack([P / "hero" / f"{s}.jpg" for s in heroes], "hero", 12, 640, 817)},
}
assert all(max(a["W"], a["H"]) <= 8192 for a in meta["atlas"].values()), meta["atlas"]
(HERE / "public" / "scene.json").write_text(json.dumps(meta, separators=(",", ":")))
print(len(near), "near;", len(heroes), "heroes;", meta["atlas"])
