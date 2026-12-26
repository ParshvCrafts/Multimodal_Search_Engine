"""Choose the 5,041 real products (71 x 71) that make up the wall and fetch their photos.

    py -3.11 video/film/pick_wall.py

Products come from the catalog at random (fixed seed), plus extra ones in the
colors the film searches for. Underwear and swimwear are left out. Photos go to
video/film/public/wall/ (gitignored) and wall.json keeps sku, color and category.
"""
import json
import sys
from pathlib import Path

import pandas as pd

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "tools"))
from asos_photos import fetch_photos  # noqa: E402

HERE = Path(__file__).parent
N = 71 * 71
EXTRA = [("red", "Dresses", 260), ("green", "Knitwear", 80), ("blue", "Knitwear", 80), ("pink", None, 1500)]  # pink: the final picture needs it

df = pd.read_csv(REPO / "asos_clean.csv", low_memory=False)
col = "primary_image_url"
df = df[df[col].astype(str).str.startswith("https://images.asos-media.com")]
df = df[~df["category"].isin(["Underwear & Loungewear", "Swimwear", "Other"])]
df = df[~df["name"].str.contains("bikini|swimsuit|lingerie|bra |thong|brief|bodysuit|corset|cut out|cut-out|sheer|plunge", case=False, na=False)]
df = df.drop_duplicates("name").drop_duplicates(col).sample(frac=1, random_state=7)
picked = [df[(df["color_family"].str.lower() == c) & ((df["category"] == k) | (k is None))].head(n) for c, k, n in EXTRA]
rest = df.drop(pd.concat(picked).index)
pool = pd.concat(picked + [rest.head(N + 60 - sum(map(len, picked)))])
pool["sku"] = pool["sku"].astype(str)
paths = fetch_photos(dict(zip(pool["sku"], pool[col])), HERE / "public" / "wall", 320)
have = {p.stem for p in (HERE / "public" / "wall").glob("*.jpg")}  # earlier fetches count too
more = df[df["sku"].astype(str).isin(have) & ~df["sku"].astype(str).isin(pool["sku"])].copy()
more["sku"] = more["sku"].astype(str)
pool = pd.concat([pool[pool["sku"].isin(have)], more]).head(N)
rows = [{"sku": r.sku, "color": str(r.color_family).lower(), "category": r.category} for r in pool.itertuples()]
(HERE / "wall.json").write_text(json.dumps(rows))
print(len(rows), "products;", pool["category"].value_counts().to_dict())
