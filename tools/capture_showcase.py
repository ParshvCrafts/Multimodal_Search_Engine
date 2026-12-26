"""Capture the landing page's examples from the live API into frontend/src/lib/showcase.json.

    py -3.11 tools/capture_showcase.py

Every example on the site is a real response. The queries below were picked by
looking at the photos of about 110 searches (2026-12-25): each returns matching,
visibly different products. Look at the site after re-running; results can change
when the engine does.
"""
import base64
import datetime
import json
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from asos_photos import fetch_photos

API = "https://parshvpatel-multimodal-search-engine.hf.space/api/v1"
OUT = Path(__file__).resolve().parents[1] / "frontend" / "src" / "lib" / "showcase.json"
TOP_N = 6

TEXT = ["crimson evening gown", "cobalt blue dress", "emerald satin maxi dress", "camel trench coat", "lavender jumper"]
FORGIVING = ["pinc blazr", "robe rouge", "vestido rojo", "kleid rot"]
PHOTO_SKU = "115694624"  # cream cable-knit jumper
PHOTO_WORDS = ["in pink", "in green", "in blue", "in red"]
PRODUCT_FIELDS = ("sku", "name", "brand", "price", "category", "image_url")


def call(path, body=None):
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(API + path, data, {"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=90))


def capture(query, image_b64=None):
    body = {"query": query, "top_n": TOP_N}
    if image_b64:
        body["image_b64"] = image_b64
    res = call("/search", body)
    info = res["query_info"]
    if len(res["results"]) < TOP_N:
        raise SystemExit(f"{query!r} returned only {len(res['results'])} results")
    return {
        "query": query, "read_as": info["processed_query"],
        "color": info["parsed_color"], "category": info["parsed_category"],
        "results": [{k: r[k] for k in PRODUCT_FIELDS} for r in res["results"]],
    }


def main():
    source = call(f"/products/{PHOTO_SKU}")
    with tempfile.TemporaryDirectory() as tmp:
        photo = fetch_photos({PHOTO_SKU: source["image_url"]}, tmp, width=640)[PHOTO_SKU].read_bytes()
    b64 = base64.b64encode(photo).decode()
    with ThreadPoolExecutor(4) as pool:
        text = list(pool.map(capture, TEXT))
        forgiving = list(pool.map(capture, FORGIVING))
        photo_words = list(pool.map(lambda q: capture(q, b64), PHOTO_WORDS))
    data = {
        "captured": datetime.date.today().isoformat(), "text": text, "forgiving": forgiving,
        "photo": {"source": {k: source[k] for k in PRODUCT_FIELDS}, "searches": photo_words},
    }
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    for s in text + forgiving + photo_words:
        print(f"{s['query']:28} -> {s['read_as']:28} {s['color']} / {s['category']}")


if __name__ == "__main__":
    main()
