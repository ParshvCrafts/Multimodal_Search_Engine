# Retrieval benchmark

`tools/benchmark.py` measures the search engine offline against the full catalog (29,971 products). Raw output: [benchmark/results.json](benchmark/results.json). Last run 2026-12-25 on an Intel Core i9-14900HX, CPU only (PyTorch 2.7.1+cpu), model `patrickjohncyh/fashion-clip`.

```bash
py -3.11 tools/benchmark.py              # ~2 min after the first run; needs Chrome or Edge for the image test
py -3.11 tools/benchmark.py --skip-image # text tests only
```

## What the labels are (and are not)

No human relevance judgments exist for this catalog. Every label below comes from catalog metadata (`category`, `color_family`, `sku`) or from the hand-written query file [tools/benchmark_queries.json](../tools/benchmark_queries.json). So "relevant" means "has the category and color the query asked for", which says nothing about style, fit or whether a shopper would like the item. Treat the numbers as a regression check and a comparison between retrieval methods, not as a measure of search quality.

The catalog's `category` and `color_family` were themselves produced by the preprocessing notebook (`research/`), so the benchmark inherits its labeling errors.

## Text search: attribute precision@10

Three systems answer each query; precision@10 is the share of the top 10 that match both the requested category and color.

- **BM25 only**: the custom `SimpleBM25` over every product's `search_text`.
- **FashionCLIP only**: prompt-ensembled query embedding, both FAISS indexes, RRF fusion. No parser, no filters, no rerank.
- **Full pipeline**: `ASOSSearchEngine.search()` as the API runs it (spell correction, regex parser, filters, hybrid rerank).

| Query set | n | BM25 only | FashionCLIP only | Full pipeline |
|---|---:|---:|---:|---:|
| Literal: `{color} {noun}` for every category/color pair with ≥15 products ("black skirt") | 89 | 0.88 | 0.73 | 1.00 |
| Paraphrased: synonyms the catalog rarely uses ("crimson evening gown", "cobalt puffer") | 15 | 0.40 | 0.64 | 0.78 |

How to read it:
- On literal queries BM25 beats the embedding model: the query words appear verbatim in `search_text`. The full pipeline scores 1.00 largely by construction, because the parser turns "black skirt" into hard `color=black, category=Skirts` filters.
- On paraphrased queries the order flips: BM25 drops to 0.40 because "crimson" and "frock" barely occur in the catalog, while FashionCLIP still places them near red dresses. This gap is the reason the engine combines both.
- Full-pipeline latency (warm, same CPU): p50 41 ms, p95 44 ms over the 89 literal queries.

### A bug this found
The first run ([results_before_parser_fix.json](benchmark/results_before_parser_fix.json)) scored the full pipeline at 0.71 on the paraphrase set, with two queries at 0.00. "charcoal wool coat" was parsed as `color=black`, but the catalog files 129 single-word "charcoal" products under grey. Comparing every parser color synonym with the catalog's own normalization found three more mismatches (camel, teal, coral) and 13 common catalog color words the parser ignored (stone, ecru, oatmeal, wine, ...). After aligning `COLOR_MAP` in `backend/app/engine/query_parser.py` (regression tests in `backend/tests/test_query_parser.py`) the paraphrase score is 0.78.

Caveat: the fix was found with this same 15-query set, so 0.78 overstates how well it generalizes. A fresh held-out query set is the honest next measurement.

Remaining failures are visible per query in `results.json` (for example "wine coloured knit" 0.2: "knit" alone does not trigger the Knitwear category).

## Image search: product photo to catalog

200 products sampled at random (seed 0). For each, its primary ASOS catalog photo (480 px) goes through the FashionCLIP vision encoder and the same fused FAISS retrieval the `/search/image` endpoint uses.

Important context: neither FAISS index contains photo embeddings. Both are built from text (D-07 in [DECISIONS.md](DECISIONS.md)), so this test measures how well CLIP's shared text-image space carries a photo to its product description.

| Metric | Image-proxy index only | Text index only | Fused (production, 0.8/0.2) | Chance |
|---|---:|---:|---:|---:|
| Exact product in top 1 | 0.14 | 0.12 | 0.14 | 0.00003 |
| Exact product in top 10 | 0.50 | 0.49 | 0.50 (99 of 200) | 0.0003 |
| MRR (top 100) | 0.25 | 0.24 | 0.25 | |
| Same category, precision@10 | 0.62 | 0.62 | 0.62 | 0.22 |
| Same color family, precision@10 | 0.65 | 0.65 | 0.65 | 0.11 |

The November run gave 0.18 (top 1) and 0.48 (top 10) with the same sample and the same retrieval. What changed is the photo files: ASOS now serves JPEG XL, so photos are re-encoded to JPEG before the test. Read differences of a few points as noise at this sample size.

How to read it:
- From a single photo, the engine finds the exact product among ~30K in the top 10 about half the time, and its neighbors share the category and color far above chance.
- The two indexes perform the same. The "image-proxy" index (text embedded with a photo-style prompt) adds nothing measurable for image queries over the plain text index. Real photo embeddings are the change most likely to move these numbers (FEATURES.md F-30).
- Image encoding latency: p50 55 ms per photo on the same CPU.
- Bias: the query photos are the catalog's own studio shots, which is the easiest case. Shopper photos (worn, cluttered background, phone camera) will score lower.
