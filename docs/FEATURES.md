# Feature registry

Single source of truth for what exists and its status. One `## F-NN` section per feature; find one with `grep -n '^## ' docs/FEATURES.md`.

Status words: **VERIFIED** (a test, command or live call proved it; date given) · **PARTIAL** (some paths work, gaps named) · **PRESENT-UNVERIFIED** (code exists, nothing exercised it) · **PLANNED** (owner asked for it, not built) · **IDEA** (owner's future-work list, not committed). Code existing is never evidence it works.

Last full audit 2026-11-20:
- Backend: `py -3.11 -m pytest backend/tests -q` → 134 passed (2026-11-22). Real engine: `ASOS_SMOKE=1 py -3.11 -m pytest backend/tests/test_smoke_real_engine.py -q` → 5 passed.
- Frontend: `npm run lint`, `npm run typecheck`, `npm run build` all clean; `npm audit` 0 vulnerabilities.
- Browser (Playwright, production build + local real backend, desktop and 390 px): text search, filters, sort, multimodal, product page, 404, no horizontal scroll on all three pages.

---

## F-01 Text search (hybrid CLIP + BM25 + rerank)
VERIFIED 2026-11-20 (smoke test: "red dress" returns only red Dresses; browser). Files: `backend/app/engine/search_engine.py`, `query_parser.py`, `nlp.py`, `bm25.py`, `index.py`, `reranker.py`; UI `frontend/src/app/search/page.tsx`.

## F-02 Multilingual queries + spell correction
VERIFIED (unit, 15 tests). Dictionary translation FR/ES/DE/IT only; spell corrector limited to catalog vocabulary. `backend/app/engine/nlp.py`.

## F-03 Filters (Gender/Category/Color/Size/Price), sort, retrieve count
VERIFIED 2026-11-20 (test_filters.py 34 tests, smoke test, browser: Skirts + Black gave 20/20 black skirts). UI sends structured `filters` to `POST /search`; the backend filters the whole catalog first, then ranks (D-21), and never relaxes a UI filter (D-22). Category list matches the catalog (no Bags/Shoes: the data has 0 and 3). Sort is client-side over retrieved results. Files: `frontend/src/components/search/FilterBar.tsx` (`toSearchFilters`), `engine/search_engine.py` (`_apply_explicit_filters`, `_filtered_retrieval`), `engine/reranker.py` (`size_matches`, `locked`).
LIVE GAP (checked 2026-11-28): the deployed HF backend predates this, ignores `filters`, so filters do nothing on the live site ("summer" + category Shoes returned Tops/Underwear). Fix ready as local commit `2a1d4b4` on `hf-clean`, awaiting push (DEPLOYMENT.md).
History: until 2026-11-20 filters were appended as query words; the parser ignored most of them (8/15 categories, both genders, 10/13 sizes) and size never matched "UK 8"-style values.

## F-04 Image upload search
VERIFIED 2026-11-20 (smoke test with `research/sample.png`). Scores normalised to 0-1 (was raw RRF, shown as "2% match"). Upload limit 10 MB (413). Limitation: the index holds text-derived vectors only (D-07).

## F-05 Multimodal text + image search
VERIFIED 2026-11-20 (smoke test; browser: request carried text + `image_b64`). UI encodes the image to JPEG base64 (`api.ts fileToJpegBase64`) and keeps it for filter and top-N re-searches.

## F-06 Product detail page
VERIFIED 2026-11-20 (browser + smoke). Gallery (real thumbnails only), info, accordions (no height cap), sizes with real out-of-stock sizes struck through (`sizes_out_of_stock`), "View on ASOS" link, style tags link to searches. Unknown SKU returns an HTTP 404 page. Color swatch filled from `color_family` (was an empty circle: adapter sent `hex: ''`; fixed 2026-11-22, `lib/api.ts`), hidden for multi/other. Outfit/similar failures hide their section instead of failing the page; no mock items in live mode. Files: `frontend/src/app/products/[sku]/page.tsx`, `components/product/`.

## F-07 Outfit recommendations ("Complete the Look") and similar items ("You May Also Like")
VERIFIED 2026-11-20 (smoke: 5 distinct similar SKUs excluding the source; outfit has only complementary categories). Similar items now carry color_family, gender, style tags, stock.

## F-08 Landing page (hero, marquee, features, carousel, search teaser)
VERIFIED in browser 2026-11-20 (desktop + 390 px). Carousel no longer freezes on clicking the active dot; re-aligns on resize; clones hidden from keyboard/screen readers. Navbar links go to `/search`, `/#about`, `/#features`.

## F-09 Light/dark theme
PRESENT-UNVERIFIED after 2026-11-20 rewrite to `useSyncExternalStore` (no flash, preference no longer overwritten on load). `context/ThemeContext.tsx`.

## F-10 Mock mode (frontend without backend)
PRESENT-UNVERIFIED. Active when `NEXT_PUBLIC_API_URL` is unset. `lib/mock-data.ts`.

## F-11 Backend deployment (HuggingFace Spaces)
VERIFIED live 2026-11-20 (health ok again 2026-11-28), but live code is `hf/main` @ `5b6fdc0`, older than `main`'s backend: missing exact filters (F-03), input limits and the color-parser fix (D-26). Deploy branch `hf-clean`; runbook [DEPLOYMENT.md](DEPLOYMENT.md). Engine loads in a background thread: `/health` reports `loading`, then `ok` (or `error` if loading crashed). Sleeps after 48 h idle; cold start 3-5 min.

## F-12 Frontend deployment (Vercel)
VERIFIED 2026-11-20: one project, `interlace-multimodal-search-engine` → https://interlace-fashion.vercel.app, auto-deploys `main`. Duplicate project `frontend` deleted 2026-11-20.

## F-13 Data audit and offline evaluation endpoints
PRESENT-UNVERIFIED, unused by UI: `GET /audit`, `POST /search/evaluate` (`engine/evaluator.py`). Evaluate input is validated and bounded (≤100 queries, k 1-100). No human-labeled query set exists (see F-30); the offline benchmark is F-17.

## F-17 Offline retrieval benchmark
VERIFIED 2026-11-22: `py -3.11 tools/benchmark.py` → `docs/benchmark/results.json`, write-up [BENCHMARK.md](BENCHMARK.md). Labels from catalog metadata (category + color_family, SKU), 89 generated literal queries, 15 hand-written paraphrases (`tools/benchmark_queries.json`), 200 catalog photos (fetched via Playwright + system Edge; the ASOS CDN blocks plain HTTP clients and bundled Chromium). Found the parser color-synonym bug (D-26). README screenshots: `tools/capture_readme_assets.py` + `tools/build_readme_assets.py`.

## F-14 Backend test suite
VERIFIED 2026-11-22: 134 unit/API tests + 5 opt-in real-engine smoke tests. Run with a Python 3.11 that has torch/faiss (`py -3.11` on the owner's machine).

## F-15 Quality gates and CI
VERIFIED 2026-11-22 (first GitHub Actions run on `main` green). `.github/workflows/ci.yml`: backend pytest (CPU torch) + frontend lint/typecheck/build on every push and PR. No frontend unit tests.

## F-16 Mobile layout
VERIFIED 2026-11-20 at 390 px (no horizontal scroll on landing, search, product). Implemented as class hooks + media queries in `frontend/src/app/globals.css` (components use inline styles, so overrides use `!important`).

---

## F-18 Search UX polish and theme/contrast pass (2026-11-28)
BUILT (commit `0175af8`, now on branch `chore/repo-cleanup`), not yet merged to `main` or deployed. Verified in a real browser against the live backend (prod build, 1440 and 390 px, dark + light): chosen image shows as a thumbnail with remove; drag-and-drop and paste attach an image; non-image files get an inline error; example-query chips on the empty state run a search; the text query syncs to `?q=` (shareable, survives reload); loading shows a card-shaped skeleton and, after 6 s, a cold-start note; errors offer "Try again". Photo + "in black" returned 20 black blazers. Hardcoded dark hexes replaced with tokens (product page no longer shows black blocks in light mode); axe colour-contrast violations on /search went from 42 to 0 (D-28). Navbar/hero CTAs are real links; SVG icons replace emoji/glyphs; card hover is CSS (also on keyboard focus); product names clamp to 2 lines; carousel autoplay pauses on focus and is off for reduced motion. Files: `frontend/src/app/search/page.tsx`, `components/search/SearchBar.tsx`, `app/globals.css`.

## F-20 Browser check of image-only upload from the UI
PLANNED. Multimodal UI path is verified; image-only path verified via API smoke test only.

## F-23 Framer Motion page transitions
PLANNED (frontend spec: "wired, not yet used").

## F-24 Wishlist / saved items
IDEA. The non-functional heart buttons on product cards were removed 2026-11-20 (they saved nothing). Product page heart remains cosmetic.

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
