"""Arrange the 5,041 wall photos into a picture. Photos are only cropped and placed, never recolored.

    py -3.11 video/film/mosaic.py        -> data/mosaic_<name>.json: [sku index, crop x, crop y, crop size, column, row] per cell

Each photo is used exactly once. For every cell the best crop of every photo is scored in Lab color
(2 x 2 sub-cells), then the whole assignment is solved at once (Hungarian method).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import linear_sum_assignment
from skimage.color import rgb2lab

HERE = Path(__file__).resolve().parent
G = 71
PENALTY = 150
wall = json.loads((HERE / "wall.json").read_text())
assert len(wall) == G * G, len(wall)
CROPS = [(0.0, 0.0, 1.0)] + [(x, y, s) for s in (0.5, 0.32) for x in np.linspace(0, 1 - s, 4) for y in np.linspace(0, 1 - s, 6)]


def features():
    cache = HERE / "data" / "_crops.npy"
    if cache.exists():
        return np.load(cache)
    out = np.zeros((len(wall), len(CROPS), 12), np.float32)
    for i, w in enumerate(wall):
        im = Image.open(HERE / "public/wall" / f"{w['sku']}.jpg").convert("RGB").resize((120, 153), Image.BOX)
        for c, (x, y, s) in enumerate(CROPS):
            sub = im.resize((2, 2), Image.BOX, box=(x * 120, y * 153, (x + s) * 120, (y + s) * 153))
            out[i, c] = rgb2lab(np.asarray(sub, np.float32) / 255).ravel()
    np.save(cache, out)
    return out


def target(name):
    if name == "logo":  # the app icon's slab I, dipped in red: 640 cells, the other photos leave the frame
        cells = [(c, r) for r in range(32) for c in range(28) if r < 8 or r >= 24 or 8 <= c < 20]
        rgb = np.array([[(247, 248, 247) if r < 21 else (224, 48, 74)] for c, r in cells], np.float32) / 255
        return np.tile(rgb2lab(rgb)[:, 0], (1, 4)), cells
    im = Image.open(HERE / "public/hero" / f"{name}.jpg").convert("RGB")
    im = im.resize((G * 2, G * 2), Image.BOX)
    lab = rgb2lab(np.asarray(im, np.float32) / 255)
    return lab.reshape(G, 2, G, 2, 3).transpose(0, 2, 1, 3, 4).reshape(G * G, 12), [(t % G, t // G) for t in range(G * G)]


def solve(name, F):
    T, cells = target(name)
    if name != "logo":  # studio backdrops are near white: lower the whites a little so whole photos can fill them
        T[:, ::3] = np.interp(T[:, ::3], [0, 60, 100], [0, 58, 86])
    w = np.sqrt(np.tile([1.4, 1.3, 1.3], 4).astype(np.float32))
    n, k, _ = F.shape
    T[:, 1::3] *= 1.08  # a touch more color to aim for, since white backdrops wash the average out
    T[:, 2::3] *= 1.08
    A, Fw = T * w, (F * w).reshape(n * k, -1)
    small = np.array([(1 - c[2]) * PENALTY for c in CROPS], np.float32)  # prefer whole photos to tiny crops
    cost, best = np.empty((len(T), n), np.float32), np.empty((len(T), n), np.int16)
    fn = (Fw ** 2).sum(1)
    for a in range(0, len(T), 200):
        d = ((A[a:a + 200] ** 2).sum(1)[:, None] + fn - 2 * A[a:a + 200] @ Fw.T).reshape(-1, n, k) + small * (12 if name == "logo" and a < 400 else 1)  # white half: whole photos, not blank backdrop
        best[a:a + 200] = d.argmin(2)
        cost[a:a + 200] = d.min(2)
    r, c = linear_sum_assignment(np.maximum(cost, 0) ** 0.8)
    rows = [[int(c[t]), *[round(float(v), 4) for v in CROPS[best[t, c[t]]]], *cells[t]] for t in r]
    (HERE / "data" / f"mosaic_{name}.json").write_text(json.dumps(rows))
    tw, th = 24, 31
    im = Image.new("RGB", (G * tw, G * th))
    for i, x, y, s, col, row in rows:
        p = Image.open(HERE / "public/wall" / f"{wall[i]['sku']}.jpg").convert("RGB")
        W, H = p.size
        im.paste(p.resize((tw, th), Image.LANCZOS, box=(x * W, y * H, (x + s) * W, (y + s) * H)), (col * tw, row * th))
    im.save(HERE / "data" / f"_mosaic_{name}.jpg", quality=90)
    print(name, "mean cost", cost[r, c].mean() ** 0.5)


if __name__ == "__main__":
    F = features()
    for n in sys.argv[1:]:
        solve(n, F)
