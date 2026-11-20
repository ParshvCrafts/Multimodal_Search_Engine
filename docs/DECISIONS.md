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
Dark `#080808`/accent `#c9a96e`, light `#f5f0e8`/accent `#7a5c3a`, Georgia/Palatino. Rules: no purple, no gradients, no em dashes in UI copy. Details: DESIGN_SYSTEM.md. Mockups: `docs/archive/brainstorm-2026-04/`.

## D-11 Raw `<img>` for ASOS CDN images, not `next/image`
Avoids remote-image config/optimizer limits for the CDN.

## D-12 Theme script as native `<script dangerouslySetInnerHTML>` in `<head>`
React 19 prohibits script nodes in the component tree, so not `next/script`. Prevents theme flash.

## D-13 FilterBar dropdowns via React Portal + `position: fixed`
`overflowX: auto` on the bar clips absolutely positioned children regardless of z-index.

## D-14 Filters become natural-language query terms
Filter values are appended to the text query and parsed by the backend `QueryParser`; no structured filter API. Trade-off: filters depend on parser coverage.

## D-15 Carousel: card-by-card CSS transitions, 3x clone loop, 12 curated real products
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
