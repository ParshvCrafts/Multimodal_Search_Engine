# Feature registry

Single source of truth for what exists and its status. One `## F-NN` section per feature; find one with `grep -n '^## ' docs/FEATURES.md`.

Status words: **VERIFIED** (a test, command or live call proved it; date given) · **PARTIAL** (some paths work, gaps named) · **PRESENT-UNVERIFIED** (code exists, nothing exercised it) · **PLANNED** (owner asked for it, not built) · **IDEA** (owner's future-work list, not committed). Code existing is never evidence it works.

Last full audit: 2026-11-20 (`py -3.11 -m pytest backend/tests -q` → 76 passed; `npx tsc --noEmit` clean; live HF `/health` + `/search` OK). Unit API tests use mocked engines; only the live HF calls exercised the real engine.

---

## F-01 Text search (hybrid CLIP + BM25 + rerank)
VERIFIED live 2026-11-20 (HF `POST /search "red floral summer dress"` → red floral dresses). Unit: query parser 41, NLP 15, BM25 6, API 5 tests (mock engine). Encoder, FAISS index and reranker have no unit tests.
Files: `backend/app/engine/search_engine.py`, `query_parser.py`, `nlp.py`, `bm25.py`, `index.py`, `reranker.py`; UI `frontend/src/app/search/page.tsx`.

## F-02 Multilingual queries + spell correction
VERIFIED (unit, 15 tests). Dictionary translation FR/ES/DE/IT only; spell corrector limited to catalog vocabulary. Files: `backend/app/engine/nlp.py`.

## F-03 Filters (Gender/Category/Color/Size/Price), sort, retrieve count
PRESENT-UNVERIFIED in browser since 2026-04 (owner browser check recorded then). Filters are client-side text appended to the query and parsed by the backend `QueryParser`; there is no structured filter API. Sort UI: relevance, price asc/desc (backend also supports name sorts). Files: `frontend/src/components/search/FilterBar.tsx`, `search/page.tsx:47-52`.

## F-04 Image upload search
PARTIAL. Backend `POST /search/image` and UI upload (`search/page.tsx:82`, JPEG-converted client side) are wired; no test and no recorded browser check. Limitation: index holds text-derived vectors only, so image search matches text embeddings (see D-07).

## F-05 Multimodal text + image search
PARTIAL: backend only. `POST /search` accepts `image_b64` + `text_weight`; `api.ts searchProducts` supports `imageB64` but nothing passes it. When the SearchBar shows mode "multimodal" (text + image), `search/page.tsx:81-84` sends the text query only and drops the image. Remaining: send `imageB64` with the query.

## F-06 Product detail page
VERIFIED via mocked API tests (5) + live check 2026-04 (`progress.md`, archived). Gallery, info, 4 accordions, sizes, materials. 404 for unknown SKU. Files: `frontend/src/app/products/[sku]/page.tsx`, `components/product/`.
Known bug: falls back to `MOCK_OUTFIT_ITEMS` / `MOCK_RELATED` (`page.tsx` lines 25, 31) when the API returns empty, so fake products can appear in live mode.

## F-07 Outfit recommendations ("Complete the Look") and similar items ("You May Also Like")
VERIFIED via mocked API tests; live 2026-04. Endpoints `/products/{sku}/outfit`, `/search/similar/{sku}`; adapters in `frontend/src/lib/api.ts` (similar adapter fills color/gender/tags with defaults).

## F-08 Landing page (hero, marquee, features, carousel, search teaser)
PRESENT-UNVERIFIED since 2026-04 browser check. Carousel: 12 curated real products (`lib/featured-products.ts`), 3x clone infinite loop, 3.5 s auto-advance, hover pause, arrows, dots. Hero loads `frontend/public/main.png` with placeholder fallback.

## F-09 Light/dark theme
PRESENT-UNVERIFIED. Noir Editorial dark default, Cream Luxury light; no-flash inline script (D-12). Files: `context/ThemeContext.tsx`, `hooks/useTheme.ts`, `app/layout.tsx`.

## F-10 Mock mode (frontend without backend)
PRESENT-UNVERIFIED. Active when `NEXT_PUBLIC_API_URL` is unset. `lib/mock-data.ts`.

## F-11 Backend deployment (HuggingFace Spaces)
VERIFIED live 2026-11-20 (`/health` ok, 29,971 products). Deploy branch `hf-clean`; runbook [DEPLOYMENT.md](DEPLOYMENT.md). Sleeps after 48 h idle; cold start 3-5 min.

## F-12 Frontend deployment (Vercel)
VERIFIED 2026-11-20: two Vercel projects both auto-deploy `main` and call the HF API: `interlace-fashion.vercel.app` (project `interlace-multimodal-search-engine`) and `interlace-extra-running.vercel.app` (project `frontend`). One is a duplicate; owner to choose which to keep.

## F-13 Data audit and offline evaluation endpoints
PRESENT-UNVERIFIED, unused by UI: `GET /audit`, `POST /search/evaluate` (`engine/evaluator.py`, unauthenticated). No fixed labeled query set exists.

## F-14 Backend test suite
VERIFIED 2026-11-20: 76 passed in ~66 s. Run with Python 3.11 that has torch/faiss (`py -3.11 -m pytest backend/tests -q` on the owner's machine; the default `python` lacks numpy/torch). Gaps: no real-engine smoke test; no tests for image search, encoder, index, reranker, evaluator.

## F-15 Frontend quality gates
PARTIAL: `npx tsc --noEmit` clean. No `lint` script, no frontend tests, no CI.

---

## F-20 Browser check of image upload and multimodal search
PLANNED (owner's pending list, 2026-04). Depends on F-05 fix for multimodal.

## F-21 Mobile responsiveness polish
PLANNED (owner's pending list, 2026-04).

## F-22 Regression coverage for live-mode behavior
PLANNED (owner's pending list, 2026-04). Natural first step: one real-engine smoke test (load index, run one query) + a Playwright run of search and product pages.

## F-23 Framer Motion page transitions
PLANNED (frontend spec: "wired, not yet used").

## F-30 Future ideas (from PROJECT_WRITEUP.md section 14 unless noted)
IDEA, none started:
- True visual embeddings: download ASOS images and build a real image index (`encoder.encode_images_from_paths` exists for this).
- Labeled benchmark of 50-100 queries with relevant SKUs, run on every pipeline change.
- Personalization from clicks/dwell (session preference vector).
- Neural NLU/NER replacing the regex parser; neural MT beyond FR/ES/DE/IT.
- Real-time catalog updates with incremental FAISS ingest.
- GPU inference; bake model weights into the image to cut the ~3 min cold start.
- Learned reranker (cross-encoder / ListNet) replacing hand-tuned weights.
- A/B testing flag in the API.
- Scale path: vector DB or Elasticsearch, HNSW/ScaNN, offline embedding batch, separate indexing service.
- Optional GitHub Actions keep-alive ping every 25-30 min (DEPLOYMENT.md).
