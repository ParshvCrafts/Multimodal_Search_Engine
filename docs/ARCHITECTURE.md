# Architecture

Merged from the former `documentation/architecture.md`, `flow.md` and `techstack.md` (originals in `docs/archive/documentation-2026-04/`). Facts below were checked against code on 2026-11-20.

## System overview
```text
Browser
  -> Next.js App Router (frontend/, Vercel)
     /                  landing: Hero + Marquee + Features + Carousel + SearchTeaser (static data)
     /search            client page; live or mock via NEXT_PUBLIC_API_URL
     /products/[sku]    product detail; fetches product + outfit + similar
        |  HTTPS, JSON
        v
FastAPI (backend/app/, HuggingFace Spaces Docker, port 7860)
  main.py              app setup, lifespan engine load (sync), CORS, exception handlers
  routers/             health.py, search.py, products.py
  services/            search_service.py: engine DataFrame/dict -> Pydantic responses
  models/              Pydantic v2 schemas
  engine/              encoder, index, bm25, query_parser, nlp, reranker, search_engine, evaluator
  config.py            env-backed settings (prefix ASOS_)
        |
        v
In-memory data: asos_clean.csv (29,971 rows, Pandas) + asos_engine/ (2 FAISS indexes + 2 embedding .npy)
```

## Repo layout
```text
backend/app/        API + engine (see above);  backend/tests/  pytest (158 tests)
frontend/src/
  app/              page.tsx, search/page.tsx, products/[sku]/page.tsx, layout.tsx, globals.css
  components/       landing/, search/ (SearchField, QueryReading, FilterBar, ProductGrid, ProductCard), product/, layout/, common/
  lib/              api.ts (mock/live client + adapters), types.ts, dye.ts (accent color), photo.ts, search-session.ts, showcase.json, mock-data.ts
  context/          theme
asos_clean.csv, asos_engine/   runtime data at repo root (paths in backend/app/config.py; do not move)
research/           notebook + monolith script the backend was extracted from
docs/               this documentation; docs/archive/ = history (skipped by search)
```

## API (prefix `/api/v1`)
| Method | Path | Request | Response | Frontend caller |
|---|---|---|---|---|
| GET | `/health` | none | `{status: loading/ok/error, products, engine_ready}` | none |
| GET | `/audit` | none | data-quality audit | none |
| POST | `/search` | `{query, top_n, sort_by, text_weight?, image_b64?, filters?}` | `SearchResponse` | `api.ts searchProducts` |
| POST | `/search/image` | multipart `file`, query `top_n` | `SearchResponse` | `api.ts searchByImage` |
| GET | `/search/similar/{sku}` | query `top_n` | `SimilarResponse` | `api.ts getSimilar` |
| POST | `/search/evaluate` | eval spec | metrics | none (unauthenticated) |
| GET | `/products/{sku}` | none | `ProductDetail` | `api.ts getProduct` |
| GET | `/products/{sku}/outfit` | query `n_per_category` | `OutfitResponse` | `api.ts getOutfit` |

Errors (`main.py`): EngineNotReady 503, SKUNotFound 404, InvalidQuery and validation 422, upload over 10 MB 413, other 500. `filters` = `{gender, category, color, size, price_min, price_max}`, applied exactly (D-21, D-22). `sort_by` accepts `relevance|price_asc|price_desc|name_asc|name_desc`; the UI sorts client-side instead. Engine loads in a background thread (D-24).

### Response shapes
- `SearchResponse`: `results[] {sku, name, brand, price, color, color_family, category, gender, image_url, url, score, style_tags, in_stock}`, `query_info {original_query, processed_query, detected_language, was_translated, parsed_category, parsed_color, parsed_price_range, sort_by, suggested_searches, ...}`, `total`.
- `ProductDetail`: `{sku, name, brand, price, color, color_family, category, gender, image_url, image_urls, url, style_tags, materials, sizes_available, product_details, in_stock}`.
- `OutfitResponse`: `{source: ProductDetail, outfit: {<category>: [OutfitItem {sku, name, brand, price, color_family, category, image_url, outfit_score}]}}`. Frontend adapts it in `api.ts`.
- `SimilarResponse`: `{source, results[] {sku, name, brand, price, color, category, image_url, similarity_score}, total}`. Frontend adapter fills missing fields with defaults.

## Search pipeline (`engine/search_engine.py`)
1. Language detect + dictionary translation (FR/ES/DE/IT) and catalog-vocabulary spell correction (`nlp.py`).
2. Regex NLU (`query_parser.py`): exclusions first (D-32), then gender, category, color, price range, style tags, material, size.
3. FashionCLIP text encoding, 5 prompt templates averaged + L2-normalized (`encoder.py`).
4. Dual FAISS retrieval (~300 candidates), image-proxy index 55% + text index 45% fused by RRF (k=60) (`index.py`). Both indexes are built from text embeddings with different templates; no product photos are embedded.
5. BM25 lexical retrieval (custom `SimpleBM25`, `bm25.py`).
6. Metadata filters; if none match, progressive relaxation of text-parsed constraints only (`reranker.py`). With UI filters, step 4 runs over the filtered catalog instead (D-21).
7. Hybrid rerank: CLIP 0.55 + style tags 0.25 + BM25 0.15 + in-stock bonus 0.05; price intent switches to price proximity.
8. Sort + slice to `top_n`.

Image search: image encoded by the FashionCLIP vision encoder, fused retrieval (image index 0.8 / text 0.2), scores normalised to 0-1; no filters or rerank. Multimodal: `image_b64` with a query, blended by `text_weight` before retrieval; if the words name no garment, the photo sets the category (D-31). Repeated products are dropped from every result list.

## Tech stack (versions as pinned/used)
- Backend: Python 3.11 (Dockerfile), FastAPI, Pydantic v2 + pydantic-settings, PyTorch, transformers (`patrickjohncyh/fashion-clip`, fallback `openai/clip-vit-base-patch32`), faiss-cpu, Pandas, Uvicorn. `backend/requirements.txt` is unpinned (`>=`). No spaCy/TextBlob/rank-bm25: NLP and BM25 are hand-written.
- Frontend: Next.js 16.4.5 App Router (pinned in `package.json`; see `frontend/AGENTS.md`), React 19.2, TypeScript strict, CSS Modules, no UI or animation libraries. Raw `<img>` for ASOS CDN, not `next/image`.
- Design tokens: `frontend/src/app/globals.css`; full rules in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Config (env var names only)
Backend (`backend/app/config.py`, prefix `ASOS_`): `ASOS_HOST`, `ASOS_PORT`, `ASOS_CORS_ORIGINS` (default `*` with credentials), `ASOS_DATA_DIR`, `ASOS_DATA_PATH` (parquet preferred over csv), `ASOS_PERSISTENT_DIR` (default `<repo>/asos_engine`), `ASOS_IMAGE_CACHE_DIR`, `ASOS_LOG_LEVEL`, `ASOS_HF_TOKEN`; also `HF_TOKEN`. Frontend: `NEXT_PUBLIC_API_URL` (compile-time; unset = mock mode).

Docker: `backend/Dockerfile` (build context `backend/`, expects data mounted at `/data`) is for generic hosts; the HF deployment uses a root `Dockerfile` that lives only on the `hf-clean` branch and bakes data in. See [DEPLOYMENT.md](DEPLOYMENT.md).
