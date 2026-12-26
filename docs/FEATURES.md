# Feature registry

Single source of truth for what exists and its status. One `## F-NN` section per feature; find one with `grep -n '^## ' docs/FEATURES.md`.

Status words: **VERIFIED** (a test, command or live call proved it; date given) · **PARTIAL** (some paths work, gaps named) · **PRESENT-UNVERIFIED** (code exists, nothing exercised it) · **PLANNED** (owner asked for it, not built) · **IDEA** (owner's future-work list, not committed). Code existing is never evidence it works.

Last full audit 2026-12-25:
- Backend: `py -3.11 -m pytest backend/tests -q` → 158 passed. Real engine: `ASOS_SMOKE=1 py -3.11 -m pytest backend/tests/test_smoke_real_engine.py -q` → 10 passed.
- Frontend: `npm run lint`, `npm run typecheck`, `npm run build` all clean; `npm audit` 0 vulnerabilities.
- Browser: `py -3.11 tools/check_site.py <url>` → 19/19 visitor journeys in real Chrome (production build + live backend). Layout and accessibility checks at 1440, 768, 390 and 320 px, light and dark: no horizontal scroll, no contrast failures.

---

## F-01 Text search (hybrid CLIP + BM25 + rerank)
VERIFIED 2026-12-25 (smoke tests: "red dress" returns only red Dresses; "satin midi skirt under £30, not black" returns no black). Products listed twice under one name and color appear once (D-31). Exclusions are taken out before parsing (D-32). Files: `backend/app/engine/search_engine.py`, `query_parser.py`, `nlp.py`, `bm25.py`, `index.py`, `reranker.py`; UI `frontend/src/app/search/page.tsx`.

## F-02 Multilingual queries + spell correction
VERIFIED 2026-12-25 (unit; journey `text_search`: "pinc blazr", "robe rouge"). A very long unknown word no longer ties up the server (60 letters: 30 s before, 0.3 s now). Dictionary translation FR/ES/DE/IT only; spell corrector limited to catalog vocabulary. `backend/app/engine/nlp.py`.

## F-03 Filters (Gender/Category/Color/Size/Price), sort, retrieve count
VERIFIED 2026-11-20 (test_filters.py 34 tests, smoke test, browser: Skirts + Black gave 20/20 black skirts). UI sends structured `filters` to `POST /search`; the backend filters the whole catalog first, then ranks (D-21), and never relaxes a UI filter (D-22). Category list matches the catalog (no Bags/Shoes: the data has 0 and 3). Sort is client-side over retrieved results. Files: `frontend/src/components/search/FilterBar.tsx` (`toSearchFilters`), `engine/search_engine.py` (`_apply_explicit_filters`, `_filtered_retrieval`), `engine/reranker.py` (`size_matches`, `locked`).
LIVE since 2026-11-28 (`hf-clean` @ `2a1d4b4`): live API "summer" + Shoes gave 3/3 Shoes, Skirts + Black gave 10/10 black skirts. Before that the live backend ignored `filters`.
History: until 2026-11-20 filters were appended as query words; the parser ignored most of them (8/15 categories, both genders, 10/13 sizes) and size never matched "UK 8"-style values.

## F-04 Image upload search
VERIFIED 2026-11-20 (smoke test with `research/sample.png`). Scores normalised to 0-1 (was raw RRF, shown as "2% match"). Upload limit 10 MB (413). Upload, drop and paste verified in the browser 2026-12-25; photos are downscaled to 1024 px before sending. Limitation: the index holds text-derived vectors only (D-07).

## F-05 Multimodal text + image search
VERIFIED 2026-12-25 (smoke test: a trench photo + "in green" returns green coats; journeys `photo_upload`, `landing_live_demo`). When the words name no garment, the photo sets the category (D-31), shown as "from your photo". UI encodes the image to JPEG base64 (`api.ts fileToJpegBase64`) and keeps it for filter and top-N re-searches.

## F-06 Product detail page
VERIFIED 2026-12-25 (journeys `product_page`, `missing_product`). Photos, facts, sizes in order with sold-out ones struck through, details, "View on ASOS", "Search with this photo". Everything comes from the catalog; the invented care, delivery and sizing text, the dead "Add to bag" and the dead heart button were removed. Unknown SKU returns HTTP 404. Similar/outfit failures are logged and hide their section. Files: `frontend/src/app/products/[sku]/page.tsx`, `components/product/`.

## F-07 Outfit recommendations ("Wear it with") and similar items ("More like this")
VERIFIED 2026-11-20 (smoke: 5 distinct similar SKUs excluding the source; outfit has only complementary categories). A row shows only with three or more items (since 2026-12-25).

## F-08 Landing page
VERIFIED 2026-12-25 (journeys `home_examples`, `landing_live_demo`). Live search field, five example searches, photo + words, typos and languages, how it works. Example results are saved real responses (`lib/showcase.json`, refreshed with `tools/capture_showcase.py`); only searches checked by eye are shown (D-30).

## F-09 Light/dark theme
VERIFIED 2026-12-25 (journey `theme_persists`; both themes looked at on every page). Light is the default. `context/ThemeContext.tsx`.

## F-10 Mock mode (frontend without backend)
VERIFIED 2026-12-25 (home, search and product pages load with the variable unset). Active when `NEXT_PUBLIC_API_URL` is unset. `lib/mock-data.ts`.

## F-11 Backend deployment (HuggingFace Spaces)
VERIFIED live 2026-12-25: `hf/main` @ `4a0c537` (= `backend/` on `main`) RUNNING, health ok. Deploy branch `hf-clean`; runbook [DEPLOYMENT.md](DEPLOYMENT.md). Engine loads in a background thread: `/health` reports `loading`, then `ok` (or `error` if loading crashed). Sleeps after 48 h idle; cold start 3-5 min.

## F-12 Frontend deployment (Vercel)
VERIFIED 2026-11-20: one project, `interlace-multimodal-search-engine` → https://interlace-fashion.vercel.app, auto-deploys `main`. Duplicate project `frontend` deleted 2026-11-20.

## F-13 Data audit and offline evaluation endpoints
PRESENT-UNVERIFIED, unused by UI: `GET /audit`, `POST /search/evaluate` (`engine/evaluator.py`). Evaluate input is validated and bounded (≤100 queries, k 1-100). No human-labeled query set exists (see F-30); the offline benchmark is F-17.

## F-17 Offline retrieval benchmark
VERIFIED 2026-12-25: `py -3.11 tools/benchmark.py` → `docs/benchmark/results.json`, write-up [BENCHMARK.md](BENCHMARK.md). Labels from catalog metadata (category + color_family, SKU), 89 generated literal queries, 15 hand-written paraphrases (`tools/benchmark_queries.json`), 200 catalog photos (`tools/asos_photos.py`, installed Chrome; the ASOS CDN blocks plain HTTP clients and bundled Chromium). Found the parser color-synonym bug (D-26). README screenshots and link preview: `tools/capture_readme_assets.py`; charts: `tools/build_readme_assets.py`.

## F-14 Backend test suite
VERIFIED 2026-12-25: 158 unit/API tests + 10 opt-in real-engine smoke tests. Run with a Python 3.11 that has torch/faiss (`py -3.11` on the owner's machine).

## F-15 Quality gates and CI
VERIFIED 2026-11-22 (first GitHub Actions run on `main` green). `.github/workflows/ci.yml`: backend pytest (CPU torch) + frontend lint/typecheck/build on every push and PR. No frontend unit tests; `tools/check_site.py` covers the UI and is run by hand.

## F-16 Mobile layout
VERIFIED 2026-12-25 at 768, 390 and 320 px (no horizontal scroll on home, search, product).

---

## F-18 Studio redesign (2026-12-25)
VERIFIED. New look on every page ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), D-29). Search page: tags show what the engine understood; the text query is in the URL; results survive a trip to a product and back, photo included; loading skeleton with a wake-up note after 6 s; clear errors with "Try again"; late answers never overwrite newer ones. Page transitions (old F-23) dropped: the rail entrance does that job. Framer Motion, GSAP and Tailwind were removed.

## F-24 Wishlist / saved items
IDEA. The non-functional heart buttons on product cards were removed 2026-11-20 (they saved nothing). The product page heart and "Add to bag" went on 2026-12-25 for the same reason.

## F-30 Future ideas (from PROJECT_WRITEUP.md section 14 unless noted)
IDEA, none started:
- True visual embeddings: download ASOS images and build a real image index (`encoder.encode_images_from_paths` exists for this).
- Labeled benchmark of 50-100 queries with relevant SKUs, run on every pipeline change (`POST /search/evaluate` is ready for it).
- Personalization from clicks/dwell (session preference vector).
- Neural NLU/NER replacing the regex parser; neural MT beyond FR/ES/DE/IT.
- Real-time catalog updates with incremental FAISS ingest.
- GPU inference; bake model weights into the image to cut the ~3 min cold start.
- Learned reranker (cross-encoder / ListNet) replacing hand-tuned weights.
- A/B testing flag in the API.
- Scale path: vector DB or Elasticsearch, HNSW/ScaNN, offline embedding batch, separate indexing service.
- Optional GitHub Actions keep-alive ping every 25-30 min (DEPLOYMENT.md).
