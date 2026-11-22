"""Offline retrieval benchmark for the Interlace search engine.

No human relevance labels exist for this catalog, so every test here derives its
labels from catalog metadata (category, color_family, SKU) or from a small,
hand-written query file committed next to this script. That makes the numbers
reproducible, and it also limits what they mean: "relevant" = "has the right
category and color", not "a shopper would like it". See docs/BENCHMARK.md.

Run from the repo root (needs asos_clean.csv, asos_engine/ and the FashionCLIP
model; ~5-10 min on CPU, plus a one-time image download):

    py -3.11 tools/benchmark.py              # all tests, writes docs/benchmark/results.json
    py -3.11 tools/benchmark.py --skip-image # text tests only (no browser needed)

Image test: product photos come from the ASOS CDN, which rejects non-browser
HTTP clients, so they are fetched once through Playwright with the system's
Edge or Chrome and cached in asos_image_cache/eval/ (gitignored).
"""
import argparse
import io
import json
import platform
import random
import statistics
import sys
import time
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO))

from backend.app.config import SearchConfig, Settings  # noqa: E402
from backend.app.engine.search_engine import ASOSSearchEngine  # noqa: E402

SEED = 0
K = 10
IMAGE_SAMPLE = 200
GRID_MIN_PRODUCTS = 15
CACHE = REPO / "asos_image_cache" / "eval"
OUT = REPO / "docs" / "benchmark" / "results.json"

# Query noun per catalog category. Categories with no unambiguous everyday
# noun (Other, Activewear, Accessories, ...) are left out of the grid.
CATEGORY_NOUN = {
    "Dresses": "dress", "Tops": "top", "Coats & Jackets": "jacket",
    "Knitwear": "jumper", "Trousers": "trousers", "Skirts": "skirt",
    "Shorts": "shorts", "Jeans": "jeans", "Hoodies & Sweatshirts": "hoodie",
    "Swimwear": "swimsuit",
}
GRID_COLORS = ["black", "white", "green", "pink", "blue", "beige", "brown", "grey",
               "purple", "orange", "red", "yellow", "khaki", "navy", "burgundy"]


def load_engine() -> ASOSSearchEngine:
    engine = ASOSSearchEngine(SearchConfig.from_settings(Settings()))
    engine.load_data()
    engine.build_index()
    return engine


def precision_at_k(rows, category, color, k=K) -> float:
    top = rows[:k]
    if not top:
        return 0.0
    return sum(r[0] == category and r[1] == color for r in top) / k


# ── Text: attribute precision ────────────────────────────────────────────────

def grid_queries(meta):
    counts = meta.groupby(["category", "color_family"]).size()
    queries = []
    for (cat, color), n in counts.items():
        if cat in CATEGORY_NOUN and color in GRID_COLORS and n >= GRID_MIN_PRODUCTS:
            queries.append({"query": f"{color} {CATEGORY_NOUN[cat]}",
                            "category": cat, "color": color, "n_relevant": int(n)})
    return sorted(queries, key=lambda q: q["query"])


def run_text(engine, queries):
    meta = engine.metadata
    attrs = list(zip(meta["category"], meta["color_family"]))
    all_idx = list(range(len(meta)))
    systems = {"bm25": [], "dense": [], "full": []}
    parser_hits, latencies = 0, []

    for q in queries:
        # BM25 alone, over the whole catalog.
        bm = engine.bm25.score_candidates(q["query"], all_idx)
        top_bm = np.argsort(-bm)[:K]
        systems["bm25"].append(precision_at_k([attrs[i] for i in top_bm], q["category"], q["color"]))

        # Dense alone: prompt-ensembled FashionCLIP query vs both FAISS indexes, RRF fused.
        vec = engine.encoder.encode_query_text(q["query"])[0]
        ids, _ = engine.dual_index.search_fused(vec, top_k=K)
        systems["dense"].append(precision_at_k([attrs[i] for i in ids], q["category"], q["color"]))

        # Full production pipeline (parser + filters + hybrid rerank).
        t0 = time.perf_counter()
        res = engine.search(q["query"], top_n=K)
        latencies.append((time.perf_counter() - t0) * 1000)
        systems["full"].append(precision_at_k(list(zip(res["category"], res["color_family"])),
                                              q["category"], q["color"]))
        info = res.attrs.get("query_info", {})
        parser_hits += (info.get("parsed_category") == q["category"]
                        and info.get("parsed_color") == q["color"])

    return {
        "n_queries": len(queries),
        "precision_at_10": {s: round(statistics.mean(v), 3) for s, v in systems.items()},
        "parser_exact_match": round(parser_hits / len(queries), 3),
        "per_query": [dict(q, **{s: systems[s][i] for s in systems}) for i, q in enumerate(queries)],
        "latency_ms_full_pipeline": summarize(latencies),
    }


def summarize(ms):
    ms = sorted(ms)
    return {"p50": round(statistics.median(ms), 1),
            "p95": round(ms[int(0.95 * (len(ms) - 1))], 1), "n": len(ms)}


# ── Image: product photo -> catalog ──────────────────────────────────────────

def fetch_images(urls_by_sku):
    """Download photos once via a real browser; returns {sku: Path}."""
    CACHE.mkdir(parents=True, exist_ok=True)
    have = {s: CACHE / f"{s}.jpg" for s in urls_by_sku if (CACHE / f"{s}.jpg").exists()}
    todo = {s: u for s, u in urls_by_sku.items() if s not in have}
    if not todo:
        return have
    from playwright.sync_api import sync_playwright
    ua = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
          "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
    failures = []
    with sync_playwright() as p:
        browser = None
        for channel in ("msedge", "chrome"):
            try:
                browser = p.chromium.launch(channel=channel)
                break
            except Exception:
                continue
        if browser is None:
            raise RuntimeError("Image test needs Edge or Chrome for Playwright (CDN blocks bundled Chromium).")
        page = browser.new_context(user_agent=ua, extra_http_headers={"Accept": "image/jpeg,image/png"}).new_page()
        for sku, url in todo.items():
            # 480 px variant: enough for CLIP's 224 px input, ~10x smaller than the 1920 px default.
            url = url.replace("$n_1920w$", "$n_480w$").replace("wid=1926", "wid=476")
            for attempt in range(3):
                try:
                    r = page.goto(url, timeout=30000)
                    if r and r.ok and r.headers.get("content-type", "").startswith("image/"):
                        path = CACHE / f"{sku}.jpg"
                        path.write_bytes(r.body())
                        have[sku] = path
                        break
                except Exception:
                    pass
                time.sleep(1.5 * (attempt + 1))
            else:
                failures.append(sku)
        browser.close()
    if failures:
        print(f"  {len(failures)} images failed to download (skipped): {failures[:5]}...")
    return have


def run_image(engine):
    from PIL import Image

    meta = engine.metadata
    rng = random.Random(SEED)
    sample = rng.sample(range(len(meta)), IMAGE_SAMPLE)
    urls = {meta.at[i, "sku"]: meta.at[i, "primary_image_url"] for i in sample}
    paths = fetch_images(urls)
    sku_to_idx = {meta.at[i, "sku"]: i for i in sample}

    configs = {"proxy_index_only": (1.0, 0.0), "text_index_only": (0.0, 1.0),
               "fused_production": (0.8, 0.2)}
    stats = {c: {"hit1": [], "hit10": [], "rr": [], "cat_p10": [], "color_p10": []} for c in configs}
    latencies = []
    attrs_cat, attrs_col = meta["category"].to_numpy(), meta["color_family"].to_numpy()

    for sku, path in paths.items():
        idx = sku_to_idx[sku]
        img = Image.open(io.BytesIO(path.read_bytes())).convert("RGB")
        t0 = time.perf_counter()
        vec = engine.encoder.encode_images([img])[0]
        latencies.append((time.perf_counter() - t0) * 1000)
        for name, (iw, tw) in configs.items():
            ids, _ = engine.dual_index.search_fused(vec, top_k=100, image_weight=iw, text_weight=tw)
            rank = ids.index(idx) + 1 if idx in ids else None
            s = stats[name]
            s["hit1"].append(rank == 1)
            s["hit10"].append(rank is not None and rank <= K)
            s["rr"].append(1 / rank if rank else 0.0)
            others = [i for i in ids if i != idx][:K]
            s["cat_p10"].append(np.mean(attrs_cat[others] == attrs_cat[idx]))
            s["color_p10"].append(np.mean(attrs_col[others] == attrs_col[idx]))

    # Chance level for "same category/color as the query product" among random items.
    cat_p = meta["category"].value_counts(normalize=True)
    col_p = meta["color_family"].value_counts(normalize=True)
    return {
        "n_images": len(paths),
        "metrics": {c: {"exact_sku_hit@1": round(float(np.mean(s["hit1"])), 3),
                        "exact_sku_hit@10": round(float(np.mean(s["hit10"])), 3),
                        "mrr@100": round(float(np.mean(s["rr"])), 3),
                        "same_category_p@10": round(float(np.mean(s["cat_p10"])), 3),
                        "same_color_p@10": round(float(np.mean(s["color_p10"])), 3)}
                    for c, s in stats.items()},
        "chance": {"same_category": round(float((cat_p ** 2).sum()), 3),
                   "same_color": round(float((col_p ** 2).sum()), 3),
                   "exact_sku_hit@10": round(K / len(meta), 5)},
        "latency_ms_image_encode": summarize(latencies),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-image", action="store_true")
    args = ap.parse_args()

    t0 = time.time()
    engine = load_engine()
    print(f"Engine loaded in {time.time() - t0:.0f}s ({len(engine.metadata):,} products)")
    for _ in range(3):  # warm-up so latency excludes first-call overhead
        engine.search("black dress", top_n=K)

    hand = json.loads((REPO / "tools" / "benchmark_queries.json").read_text())
    report = {
        "generated": time.strftime("%Y-%m-%d"),
        "hardware": {"cpu": platform.processor(), "device": engine.encoder.device,
                     "model": engine.encoder.model_name},
        "catalog_size": len(engine.metadata),
        "text_grid": run_text(engine, grid_queries(engine.metadata)),
        "text_paraphrase": run_text(engine, hand),
    }
    if not args.skip_image:
        report["image_to_catalog"] = run_image(engine)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(report, indent=2))
    brief = {k: v for k, v in report.items() if k in ("hardware",)}
    brief["grid_p@10"] = report["text_grid"]["precision_at_10"]
    brief["paraphrase_p@10"] = report["text_paraphrase"]["precision_at_10"]
    if "image_to_catalog" in report:
        brief["image"] = report["image_to_catalog"]["metrics"]
    print(json.dumps(brief, indent=2))
    print(f"Wrote {OUT.relative_to(REPO)}")


if __name__ == "__main__":
    main()
