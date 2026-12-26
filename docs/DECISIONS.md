# Decision log

One `## D-NN` section per decision: what, why, trade-off accepted, source. Add new ones at the end; mark replaced ones "SUPERSEDED by D-xx" instead of deleting. Sources in `docs/archive/` are historical.

## D-01 FashionCLIP as the encoder
`patrickjohncyh/fashion-clip` over base CLIP for fashion-domain embeddings; falls back to `openai/clip-vit-base-patch32` if loading fails. Source: PROJECT_WRITEUP.md sec 6.

## D-02 FAISS in-process, no vector DB
No infra or billing vs Pinecone/Weaviate/Chroma. Index type auto-selected: Flat (exact) for small sets, IVFFlat above a size threshold (`engine/index.py:25`). Trade-off: static index, rebuild + redeploy to add products.

## D-03 Pandas in-memory store, no database
~30K rows fit in memory; stateless backend, no auth, no sessions. Source: archived modularization spec; PRD.

## D-04 Regex NLU and dictionary translation, not neural models
Fast, deterministic, no extra model downloads. Trade-off: brittle on unusual phrasing; FR/ES/DE/IT only. Source: PROJECT_WRITEUP.md sec 11.

## D-05 Custom SimpleBM25 (k1=1.5, b=0.75), not a library
Source: PROJECT_WRITEUP.md sec 6. (Old techstack.md claim of `rank-bm25` was wrong.)

## D-06 Hybrid ranking weights
RRF (k=60) over two FAISS indexes, 55/45; rerank CLIP 0.55 + style tags 0.25 + BM25 0.15 + in-stock 0.05; price intent → price proximity 0.20 (CLIP 0.40); material bonus. Progressive filter relaxation at <10 results: size/material, exclusions, color/gender/stock, price widening 1.5x→5x then dropped, category last. Hand-tuned, no benchmark (F-30).

## D-07 Both FAISS indexes built from text embeddings
Product photos were never downloaded, so the "image" index uses a photo-style text template (`a fashion product photo of {search_text}`) and the text index `a fashion product: {search_text}`. Trade-off: image queries match text-derived vectors. Fix path: F-30 true visual embeddings.

## D-08 Split the 2,789-line monolith into `backend/app/engine/`
Dropped notebook display helpers, print → logging. Monolith kept as provenance in `research/`. Error mapping: EngineNotReady 503, SKUNotFound 404 (was 500), InvalidQuery 422.

## D-09 Next.js App Router frontend
Chosen over Pages Router in the 2026-04 brainstorm (`docs/archive/brainstorm-2026-04/approaches.html`, option A). Now on Next 16.2.

## D-10 Visual direction: Noir Editorial dark + Cream Luxury light
SUPERSEDED by D-29 (2026-12-25).
Dark `#080808`/accent `#c9a96e`, light `#f5f0e8`/accent `#7a5c3a`, Georgia/Palatino. Rules: no purple, no gradients, no em dashes in UI copy. Details: archive/DESIGN_SYSTEM_noir_2026-04.md. Mockups: `docs/archive/brainstorm-2026-04/`.

## D-11 Raw `<img>` for ASOS CDN images, not `next/image`
Avoids remote-image config/optimizer limits for the CDN.

## D-12 Theme script as native `<script dangerouslySetInnerHTML>` in `<head>`
React 19 prohibits script nodes in the component tree, so not `next/script`. Prevents theme flash.

## D-13 FilterBar dropdowns via React Portal + `position: fixed`
`overflowX: auto` on the bar clips absolutely positioned children regardless of z-index.

## D-14 Filters become natural-language query terms
SUPERSEDED by D-21 (2026-11-20): the parser ignored most filter words, so filters silently did nothing.

## D-15 Carousel: card-by-card CSS transitions, 3x clone loop, 12 curated real products
SUPERSEDED by D-29 (2026-12-25): carousel removed.
No snap-back glitch; `lib/featured-products.ts` chosen for diversity of category/gender/color/price.

## D-16 `NEXT_PUBLIC_API_URL` is compile-time; unset means mock mode
Changing it requires a Vercel redeploy.

## D-17 Backend hosting: HuggingFace Spaces Docker, $0
Chosen over Railway/Render (earlier plans) for free 2 vCPU/16 GB. Data and prebuilt FAISS baked into the image to avoid a 3-5 h index rebuild on free CPU; model re-downloads each cold start (no persistent storage). Source: archived HF deployment spec.

## D-18 Orphan deploy branch `hf-clean` with Git LFS
HF rejects history containing raw blobs >10 MB, and `main` history already holds the raw data files. `hf-clean` has no shared history with `main`; LFS rules live only there. Supersedes the long-lived `hf-deploy` branch in the spec (deleted 2026-11-20, tag `hf-deploy-final`).

## D-19 No keep-alive cron; wake the Space before demos
Free-tier Spaces sleep after 48 h; wake 10 min ahead and poll `/health`. CORS stays `*`.

## D-20 Documentation layout (2026-11-20)
`documentation/` and `docs/superpowers/` merged into `docs/` (INDEX, FEATURES, DECISIONS, ARCHITECTURE, DEPLOYMENT, PRD, DESIGN_SYSTEM, PROJECT_WRITEUP); history in `docs/archive/` (hidden from default search via root `.ignore`); notebook + monolith scripts in `research/`. Moves logged in `docs/archive/moves.tsv`.

## D-21 Structured filters, filter-first retrieval (2026-11-20)
UI filters go to `POST /search` as `filters {gender, category, color, size, price_min, price_max}` and override what the parser reads from text. With filters, the engine filters the whole catalog first and ranks that subset by exact RRF over the stored embeddings (30K x 512 dot products, milliseconds) instead of filtering a 300-item ANN pool, which starved strict filters. Trade-off: one extra code path in `search_engine.py`.

## D-22 UI filters are never relaxed (2026-11-20)
Relaxation still applies to constraints parsed from free text (D-06), but filters the user picked explicitly are `locked`: no results is shown as no results, never as items that break the filter.

## D-23 Size matching by tokens (2026-11-20)
Catalog sizes look like "UK 8", "S - UK 8", "XS - UK 4-6". A size matches when all its tokens appear in an available size ("8" matches "S - UK 8-10", not "UK 18"; "S" does not match "XS").

## D-24 Engine loads in a background thread (2026-11-20)
The server answers immediately during the 3-5 min cold start: `/health` says `loading`, other endpoints 503 (shown in the UI as "waking up"), `error` if loading failed. The FashionCLIP model loads at startup, before ready, instead of on the first search.

## D-25 Client-side sort; ESLint + CI gates (2026-11-20)
Sorting reorders the retrieved results in the browser (instant, works for image search). `npm run lint` (eslint-config-next, `no-img-element` off per D-11), `npm run typecheck`, backend pytest run in GitHub Actions on every push. Next pinned to 16.4.5 (patched advisories; 16.4.6 skipped as under two weeks old at the time).

## D-26 Parser color synonyms follow the catalog's normalization (2026-11-22)
Parsed colors become hard filters, so a synonym must map to the family the catalog assigns (dominant `color_family` of single-word `color_clean`): charcoal → grey (was black), camel → beige, teal → green, coral → orange; added stone, ecru, oatmeal, wine, lime, mink, sand, peach, champagne, turquoise, mocha, oyster, lemon; "frock" → Dresses. Found by the benchmark (F-17): "charcoal wool coat" scored 0.0. Ambiguous words (natural, neutral, mono, floral, check) left unmapped. Tests: `TestColorSynonymsMatchCatalog`.

## D-27 Benchmark labels come from catalog metadata (2026-11-22)
No human relevance labels exist; "relevant" = matching category and color_family (text) or the same SKU (image). Cheap and reproducible, but narrow and partly circular for the full pipeline (its parser filters on the same fields). Reported as method comparison and regression check, not search quality.

## D-28 Text tokens raised to WCAG AA (2026-11-28)
SUPERSEDED by D-29 (2026-12-25): new tokens, same AA rule.
Dark `--text-dim` #444 -> #7d7d7d; light `--text-secondary` #9a8a7a -> #5f5346, `--text-dim` #b8a898 -> #6e6152. The old values measured 2.0-2.9:1 on their backgrounds (AA needs 4.5:1) and were used for real text (mode label, pagination, labels). Accent, backgrounds and fonts unchanged. Added tokens `--border-strong`, `--surface-raised`, `--accent-wash`, `--accent-line`, `--danger`, `--saved`, `--shadow-pop` so components stop hardcoding dark-only hexes. Trade-off: light mode secondary text reads slightly darker than the April mockups.

## D-29 Visual direction: Studio, dyed by search (2026-12-25)
Owner's choice over keeping black and gold. A pale studio backdrop matched to the ASOS photos, ink type, and one accent: the color the engine understood. Reasons: photos shot on pale grey looked boxed-in on black, and the accent now shows the product working. Plain CSS Modules plus one token file replaced Tailwind, inline styles, GSAP and Framer Motion. Trade-off: 14 dyes in two themes to keep at AA contrast.

## D-30 Only searches checked by eye are shown (2026-12-25)
Owner's rule for the site, README, GitHub and video: show searches whose results match and look good, with no duplicate-looking photos. The approved set is `tools/capture_showcase.py` → `frontend/src/lib/showcase.json`. Avoid "black leather jacket" (two results share a photo), menswear (153 products) and mood queries. Weak spots are written up honestly in [LIMITATIONS.md](LIMITATIONS.md) instead, and benchmark caveats stay in BENCHMARK.md.

## D-31 Photo + words keeps the photo's garment; repeats dropped (2026-12-25)
A trench photo + "in green" used to return green dresses: the words filtered by color and nothing kept the garment. Now, if the words name no garment, the photo's 20 nearest products vote and a 60% majority sets the category. Results with the same name and color appear once. Trade-off: a photo of a full outfit can vote for the wrong garment; naming it in words overrides the vote.

## D-32 Exclusions are parsed first (2026-12-25)
"not black" set color=black, because every attribute was read from the full query. Exclusions are now removed before anything else is parsed, embedded or word-matched. One word per exclusion (two for fixed pairs such as "faux leather"), so "not black dress" still wants a dress.

## D-33 Spell correction compares against the vocabulary (2026-12-25)
Generating every string two edits away grows with the square of word length, and one 60-letter word held the free server for 30 s. The corrector now scans the 1,435 common catalog words by edit distance. Same answers on 892 random typos, about 48 times faster.

## D-34 Launch film: "The whole store moves" (2026-12-25)
Owner picked it over two other concepts, with 50 to 60 s and a runway track. A wall of real product photos rearranges for every search and turns out to be one picture. The tiles are drawn with one WebGL2 canvas inside Remotion instead of DOM elements: about 5,000 moving photos with real motion blur are not feasible in the DOM. Trade-off: rendering needs a GPU. Plan and claims: `video/video.md`; MP4s, photos and music stay out of git.
