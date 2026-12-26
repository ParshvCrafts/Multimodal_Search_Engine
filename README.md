# Interlace: multimodal fashion search

**Say it. Show it. Find it.** Search 29,971 ASOS products by describing them, uploading a photo, or both ("this, but in pink"). FashionCLIP embeddings, two FAISS indexes and BM25 are fused and reranked behind a FastAPI service, with a Next.js site on top.

[![CI](https://github.com/ParshvCrafts/Multimodal_Search_Engine/actions/workflows/ci.yml/badge.svg)](https://github.com/ParshvCrafts/Multimodal_Search_Engine/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Live demo](https://interlace-fashion.vercel.app)** · [API docs](https://parshvpatel-multimodal-search-engine.hf.space/docs) · [Benchmark](docs/BENCHMARK.md) · [Architecture](docs/ARCHITECTURE.md) · [Write-up](https://parshvpatel.com/writing/interlace-multimodal-fashion-search) · [Portfolio](https://portfolio.parshvpatel.com)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/home-dark.jpg">
  <img alt="Interlace home page: the headline Say it. Show it. Find it., a search field with a photo button, five example searches, and real results for one of them." src="docs/assets/home-light.jpg">
</picture>

<sub>The page takes its accent color from the color the engine understood in the search. The backend runs on a free HuggingFace Space that sleeps after 48 idle hours; the first search after that takes 3-5 minutes while it wakes.</sub>

## Why

Keyword search breaks on fashion. "Crimson evening gown" shares no words with a product titled "Yaura sweetheart drape maxi dress in pillarbox red", and a photo of a dress you saw on someone has no words at all. Interlace embeds queries and products into FashionCLIP's shared text-image space so both can be matched by meaning, then keeps BM25 and a rule-based query parser in the loop because plain keywords and hard constraints ("under £50", "not black") are still what embeddings handle worst.

## What it does

- **Text search with intent parsing.** A regex parser pulls category, color, gender, price range, size, material, style tags and exclusions out of the query ("burgundy satin dress under £50") and applies them as filters before reranking.
- **Photo, and photo + words.** Upload a photo, or add words to change it ("in pink"). FashionCLIP's vision encoder reads the photo and its embedding is blended with the text. If the words name no garment, the garment type comes from the photo, so a jumper stays a jumper.
- **Hybrid ranking.** Two FAISS indexes fused with Reciprocal Rank Fusion, then a reranker that combines CLIP similarity (0.55), style-tag overlap (0.25), BM25 (0.15) and stock (0.05), switching to price proximity when the query states a budget.
- **Typos and four other languages.** Spell correction trained on the catalog's own vocabulary ("pinc blazr" becomes "pink blazer") and dictionary translation for French, Spanish, German and Italian fashion terms ("robe rouge").
- **Similar items and outfits.** Each product page shows its nearest neighbors, pieces to wear it with, and a button that starts a new search from its photo.

<img alt="Search page with a photo of a cream cable-knit jumper and the words in pink. The engine read pink, and knitwear from the photo. The results are pink jumpers." src="docs/assets/photo-and-words.jpg">

<sub>A photo of a cream cable-knit jumper plus the words "in pink". The tags under the field show what the engine understood.</sub>

<table>
  <tr>
    <td width="50%"><img alt="Results for emerald satin maxi dress in the dark theme: green satin dresses under color, category, size and price filters." src="docs/assets/search-dark.jpg"></td>
    <td width="50%"><img alt="Product page for a sage green satin maxi dress: photos, price, material, sizes and a search with this photo button." src="docs/assets/product.jpg"></td>
  </tr>
  <tr>
    <td><sub>"emerald satin maxi dress", dark theme.</sub></td>
    <td><sub>Product page with real sizes and stock.</sub></td>
  </tr>
</table>

## Results

There are no human relevance labels for this catalog, so [the benchmark](docs/BENCHMARK.md) scores whether results have the category and color a query asked for (labels from catalog metadata). That is a narrow definition of relevance; read it as a comparison between retrieval methods.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/benchmark-text-dark.png">
  <img alt="Bar chart of precision@10. Literal queries: BM25 0.88, FashionCLIP 0.73, full pipeline 1.00. Paraphrased queries: BM25 0.40, FashionCLIP 0.64, full pipeline 0.78." src="docs/assets/benchmark-text-light.png">
</picture>

- **Neither retriever wins alone.** BM25 is better on literal queries ("black skirt", 0.88 vs 0.73); FashionCLIP is better once the words change ("crimson evening gown": 0.64 vs 0.40). The full pipeline leads on both, partly because its parser turns stated colors and categories into hard filters.
- **Photo to product works without photo embeddings.** Given one of a product's own catalog photos, the exact product is in the top 10 for 99 of 200 random products (chance: 0.03%), and 62% of the neighbors share its category (chance: 22%). Both FAISS indexes are built from text, so this is CLIP's shared space doing the cross-modal work.
- **Latency:** 41 ms p50 for a full text search, 55 ms to encode a photo (warm, Intel i9-14900HX, CPU only). The free HuggingFace CPU is slower.

The benchmark also found a bug: the parser mapped "charcoal" to black while the catalog files all 129 charcoal products under grey, so "charcoal wool coat" returned nothing relevant. Aligning the parser's color synonyms with the catalog raised paraphrase precision from 0.71 to 0.78 ([before](docs/benchmark/results_before_parser_fix.json) / [after](docs/benchmark/results.json)) (measured on the same 15 queries that exposed it, so expect less on new ones).

## How it works

```mermaid
flowchart LR
    Q[Query text] --> N[Translate + spell-correct]
    N --> P[Regex parser<br/>category, color, price,<br/>size, exclusions]
    P --> E[FashionCLIP text encoder<br/>5 prompts averaged]
    I[Query photo] --> V[FashionCLIP image encoder]
    V --> E2((blend))
    E --> E2
    E2 --> F[2 FAISS indexes<br/>RRF fusion, ~300 candidates]
    F --> M[Metadata filters<br/>relaxed if too few]
    M --> R[Hybrid rerank<br/>CLIP + tags + BM25 + stock]
    B[BM25 index] --> R
    R --> O[Top N results]
```

All of it runs in one FastAPI process: the 29,971-row catalog is a Pandas DataFrame and the indexes are in-process FAISS, loaded in a background thread at startup so `/health` can report `loading` instead of timing out. Code lives in [`backend/app/engine/`](backend/app/engine/), one module per stage.

Design choices worth knowing about (full log in [DECISIONS.md](docs/DECISIONS.md)):

- **FAISS in-process over a vector database.** 30K × 512 floats is 61 MB; a hosted vector DB would add a network hop, a bill and a failure mode for no gain at this size. The cost is a static index: adding products means rebuilding and redeploying.
- **Filter first when the user picks filters.** UI filters are applied to the whole catalog before ranking (an exact dot product over the filtered subset takes milliseconds) instead of filtering a 300-item ANN pool, which starves strict combinations: the few matching products may simply not be among the 300 nearest neighbors. Filters the user clicked are never relaxed; constraints parsed from free text are, step by step, so a typed query never dead-ends.
- **Regex parser instead of a neural NER model.** Deterministic, testable, zero extra model downloads. The price is brittleness: it only knows the words it was given.
- **Both FAISS indexes are built from text.** Product photos were never downloaded, so the "image" index embeds a photo-style prompt of the product description. The benchmark shows it performs the same as the plain text index; embedding the real photos is the most promising next step.

## Run it locally

Needs Python 3.11 and Node 20+ (CI uses 22). The catalog (`asos_clean.csv`, 53 MB) and prebuilt indexes (`asos_engine/`, 236 MB) are committed, so a clone is ready to run; FashionCLIP (~600 MB) downloads from HuggingFace on first start.

```bash
# Backend, from the repo root
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --port 8000
curl http://localhost:8000/api/v1/health
# {"status":"ok","products":29971,"engine_ready":true}   ("loading" for the first minute or so)
```

```bash
# Frontend, in a second terminal
cd frontend
printf 'NEXT_PUBLIC_API_URL=http://localhost:8000\n' > .env.local
npm install
npm run dev      # http://localhost:3000
```

Skip the `.env.local` line to run the frontend alone on built-in sample products. On Windows use `py -3.11 -m ...` if your default `python` lacks PyTorch, and keep the `printf` (PowerShell's `echo` writes UTF-16, which Next.js cannot read).

Tests and benchmark:

```bash
python -m pytest backend/tests -q                                        # 158 unit/API tests, no model needed
ASOS_SMOKE=1 python -m pytest backend/tests/test_smoke_real_engine.py -q # 10 tests against the real engine
python tools/benchmark.py                                                # writes docs/benchmark/results.json
python tools/check_site.py http://localhost:3000                         # 19 visitor journeys in real Chrome
```

<details>
<summary>API endpoints</summary>

All routes are under `/api/v1`. Interactive docs at `/docs` when the server is running.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | `loading` / `ok` / `error`, product count |
| POST | `/search` | Text, image (`image_b64`) or both; optional `filters` {gender, category, color, size, price_min, price_max} |
| POST | `/search/image` | Multipart image upload (≤10 MB) |
| GET | `/search/similar/{sku}` | Nearest neighbors of a product |
| GET | `/products/{sku}` | Product detail |
| GET | `/products/{sku}/outfit` | Complementary items by category |
| GET | `/audit` | Catalog data-quality report |
| POST | `/search/evaluate` | Recall@k / MRR for a supplied labeled query set |

Example:

```bash
curl -X POST https://parshvpatel-multimodal-search-engine.hf.space/api/v1/search \
  -H "Content-Type: application/json" \
  -d '{"query": "emerald satin maxi dress", "top_n": 5}'
```

</details>

<details>
<summary>Project layout</summary>

```
backend/app/engine/   encoder, FAISS index, BM25, query parser, NLP, reranker, search engine
backend/app/          FastAPI app, routers, Pydantic models, config
backend/tests/        pytest suite (unit, API, real-engine smoke tests)
frontend/src/         Next.js App Router: landing, /search, /products/[sku]
tools/                benchmark, browser checks, showcase and README asset scripts
research/             notebook that cleaned the data and the monolith the backend was split from
docs/                 architecture, decisions, feature status, deployment, benchmark
asos_clean.csv        product catalog (runtime data)
asos_engine/          prebuilt embeddings and FAISS indexes
```

</details>

## Status

Checked 2026-12-25: 158 unit and API tests, 10 tests against the real engine, frontend lint, typecheck and build, the benchmark above, and 19 visitor journeys in real Chrome against the live backend (text, photo upload, drop and paste, photo + words, filters, sorting, product pages, back button, bad files, server down, slow server). Status of every feature, with evidence: [docs/FEATURES.md](docs/FEATURES.md).

What it is not good at yet, and why: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Data and credits

Product data, names and images belong to ASOS and come from a public ASOS product dataset on Kaggle; they are used here for a non-commercial university project (UC Berkeley, Fashion × Data Science). Image search uses [FashionCLIP](https://huggingface.co/patrickjohncyh/fashion-clip) (Chia et al., 2022) with [OpenAI CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32) as a fallback.

Code: [MIT](LICENSE) © Parshv Patel.
