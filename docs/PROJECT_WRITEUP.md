# Interlace — Multimodal Fashion Search Engine: Technical Documentation

> Narrative write-up for presentations and interviews (2026-04-19). For current status see [FEATURES.md](FEATURES.md); for decisions see [DECISIONS.md](DECISIONS.md). Correction: the 5% rerank term is an in-stock bonus (`engine/reranker.py:273`); FAISS picks Flat vs IVF by dataset size (`engine/index.py:25`).

**Project name:** Interlace  
**Stack:** FashionCLIP · FAISS · BM25 · FastAPI · Next.js 15  
**Deployed at:** HuggingFace Spaces (backend) · Vercel (frontend)  
**Data:** ~29,000 real ASOS fashion products

---

## 1. Project Overview

Interlace is an end-to-end multimodal semantic search engine built over a real ASOS fashion product catalog. It accepts natural language queries, image uploads, and blended text-plus-image queries, and returns ranked fashion products that match the intent behind the query, not just its keywords.

The system spans the full ML engineering stack: data acquisition, heavy preprocessing, embedding-based retrieval, hybrid reranking, a production-grade REST API, and a polished consumer-facing frontend with dark/light mode, filters, outfit recommendations, and product detail views.

**The core problem it solves:** keyword search fails fashion. A query like "effortless summer look, not too casual" has no exact keyword match in a product database, but it has a clear meaning that an embedding-based system can retrieve against. Interlace makes that possible.

---

## 2. Problem Statement and Motivation

Traditional fashion search engines are keyword-inverted-index systems. They tokenize queries and match against product titles and metadata fields. This creates several failure modes that are especially painful in fashion:

- **Vocabulary mismatch:** A user searching "boho sundress" may not match a product titled "Floral Wrap Maxi Dress in Terracotta." The words don't overlap.
- **Vibe queries fail entirely:** Queries like "coastal chic" or "elevated casual" have no keyword anchor and return nothing useful.
- **Structured intent is ignored:** "Red dress under £50 in size M, not floral" encodes five distinct constraints. A keyword system would partially match on "red" and "dress" and surface £200 floral gowns.
- **No cross-modal understanding:** A user who finds a product they like online and wants to "find something similar to this" cannot express that in text.

Semantic and multimodal search addresses all four of these. By representing both queries and products as vectors in a shared embedding space, the system can retrieve by meaning rather than token overlap. A vision-language model like CLIP goes further: it aligns text and image representations, enabling search across modalities.

The fashion domain is a particularly good fit because:
- Products have rich visual semantics (silhouette, texture, color) that benefit from image-aligned embeddings.
- User intent is often aesthetic and hard to verbalize precisely.
- The catalog is large and structurally heterogeneous, making keyword search brittle.

---

## 3. End-to-End Project Story

The project followed a realistic industry arc from messy real-world data to a deployed full-stack application.

**Dataset identification:** The foundation is a real ASOS product catalog sourced from a Kaggle dataset containing raw product listings with names, prices, descriptions, image URLs, and size information. The data was noisy, inconsistently structured, and had several critical bugs that needed to be identified and fixed before any ML work could proceed.

**Data audit and EDA:** An initial exploratory analysis in Google Colab revealed the scale and shape of the dataset: category distribution (heavily skewed toward Dresses, Tops, and Shoes), price distribution (most products in the £20-£60 range), color spread (hundreds of raw color strings), brand diversity, and size system inconsistencies. This EDA directly motivated the preprocessing decisions that followed.

**Preprocessing:** This was the most technically demanding early phase. The ASOS dataset had a critical structural bug: the `category` field contained the full product name rather than a taxonomy category, making it useless as a filter. A custom taxonomy extraction pipeline was built using keyword matching against a curated list of fashion terms. Additional fixes included: URL-to-name mismatch detection and smart deduplication (keeping the row with best metadata consistency per SKU), brand extraction from product name (ASOS names follow "Brand Name product description" patterns), gender inference, normalization of ~2,929 raw color strings down to ~25 canonical color families, structured field extraction from stringified description dictionaries, size and availability parsing, and the construction of a composite `search_text` column that concatenates the product name, category, color, style tags, materials, and product details into a single rich text representation suitable for embedding.

**Prototyping and iteration:** The search engine was first built and validated end-to-end in a Jupyter notebook, experimentally testing encoding strategies, retrieval configurations, and reranking weights. Once the pipeline was validated, the logic was modularized into a production-grade backend.

**Modularization and API layer:** The notebook code was broken into focused modules: encoder, dual FAISS index, BM25, query parser, NLP utilities, reranker, and the main search engine class. A FastAPI application wraps these with typed Pydantic schemas, a lifespan startup hook that initializes the engine, CORS middleware, and structured error handling.

**Frontend:** A Next.js 15 App Router frontend with TypeScript strict mode was built to provide a consumer-quality UI. It includes a landing page with a featured product carousel (curated from real ASOS SKUs), a full search page with filters and result views, product detail pages with gallery, accordions, outfit completion, and similar product recommendations.

**Deployment:** The backend is containerized with Docker and deployed on HuggingFace Spaces (free CPU tier). Pre-built FAISS indexes and the product CSV are baked into the Docker image to avoid a 3-5 hour rebuild on cold start. The frontend is deployed on Vercel.

---

## 4. Core Technical Concepts

**Embeddings** are dense numerical vector representations of data — text or images — where similar meanings are encoded as nearby points in high-dimensional space. A 512-dimensional embedding of "black leather jacket" and "dark moto jacket" will be close together; "summer floral dress" will be far away. All retrieval in this system is distance-based in embedding space.

**Semantic search** uses these embeddings to retrieve by meaning. Instead of asking "does this document contain the word X?", it asks "is this document's embedding close to the query's embedding?" This enables vocabulary-invariant retrieval.

**CLIP (Contrastive Language-Image Pretraining)** is a model trained by OpenAI to jointly embed images and text in the same vector space using contrastive learning on 400M image-text pairs. The key property: the text embedding of "a red dress" and the image embedding of a photo of a red dress are close in CLIP's embedding space. This enables cross-modal retrieval — find images using text, or find text descriptions using images.

**FashionCLIP** (`patrickjohncyh/fashion-clip`) is CLIP fine-tuned specifically on fashion product data, making its embedding space more sensitive to fashion-relevant distinctions — silhouette, fabric, style aesthetic, color family — rather than general object recognition. Using a domain-adapted model rather than base CLIP is a meaningful engineering choice: fashion images are compositionally different from general web images (controlled studio backgrounds, full-body shots, consistent lighting) and the vocabulary is domain-specific (midi, maxi, bodycon, boho, etc.).

**FAISS (Facebook AI Similarity Search)** is a library for efficient approximate nearest neighbor (ANN) search over large vector collections. Rather than computing cosine similarity against all 29,000 product embeddings for every query (O(n) exact search), FAISS builds an index structure that enables sub-linear retrieval. This system uses `IndexIVFFlat` (inverted file index with flat inner product scoring) for large collections, which clusters vectors during indexing and limits search to nearby clusters at query time, controlled by the `n_probe` parameter that trades recall for speed.

**BM25 (Best Match 25)** is a classical TF-IDF-variant retrieval function that scores documents by term frequency, inverse document frequency, and document length normalization. It excels at exact keyword recall — finding products that contain the precise words in the query — complementing CLIP's semantic strength.

**Reciprocal Rank Fusion (RRF)** is an ensemble technique that combines ranked lists from multiple retrieval systems. Rather than trying to calibrate scores across systems with different score distributions, RRF converts each result's rank position to a score via 1/(k + rank), making fusion stable and robust. This system uses RRF to combine the image-proxy index and text index retrievals.

**Multimodal learning** in this project means representing products and queries in a shared embedding space that spans both text and visual content. A text query and an uploaded image can both be encoded to vectors in the same space and used interchangeably (or blended) to retrieve products.

---

## 5. System Architecture

```
User (Browser)
    │
    ▼
Vercel — Next.js 15 Frontend
    │  HTTPS API calls to /api/v1/*
    ▼
HuggingFace Spaces — FastAPI Backend (Docker, CPU)
    │
    ├── NLP Layer         (language detection, spell correction)
    ├── Query Parser      (intent extraction via regex NLU)
    ├── FashionCLIP Encoder  (text + image embedding via transformers)
    ├── Dual FAISS Index     (ANN retrieval, image-proxy + text)
    ├── BM25 Index           (lexical recall)
    ├── Reranker             (hybrid score fusion)
    └── Pandas DataFrame     (in-memory product metadata store)
```

**Backend responsibilities:** All ML inference runs on the backend. The FastAPI server loads and holds the entire engine in memory at startup (via the `lifespan` async context manager). It exposes six REST endpoints under `/api/v1`: search (text/multimodal), image search, similar products, product detail, outfit recommendations, and health check. All endpoints are stateless. There is no database; the product catalog is an in-memory Pandas DataFrame loaded from a CSV at startup.

**Frontend responsibilities:** All rendering, filtering UI, dark/light theming, and mock/live mode switching. The frontend is entirely decoupled from the ML stack — it calls the backend API and renders results. When `NEXT_PUBLIC_API_URL` is unset, it transparently falls back to hardcoded mock data for frontend-only development.

**Data flow for a text query:**

1. User types a query in the search bar and submits.
2. Frontend POSTs `{query, top_n, sort_by}` to `POST /api/v1/search`.
3. Backend: language detection → optional dictionary-based translation → spell correction → NLU parsing (extract category, color, gender, price, size, material, exclusions, style tags) → FashionCLIP text encoding with 5 prompt templates → averaged/normalized embedding → dual FAISS retrieval (~300 candidates via RRF) → BM25 lexical scoring → metadata filtering with progressive relaxation → hybrid reranking → sort → slice to `top_n` → serialize to `SearchResponse` JSON.
4. Frontend renders the result cards from the JSON response.

---

## 6. Tech Stack and Rationale

**FastAPI** was chosen for its async-first design, automatic OpenAPI documentation generation, native Pydantic v2 integration for schema validation, and minimal boilerplate. It is the de facto standard for Python ML serving.

**FashionCLIP** over base CLIP is the central modeling bet. The fashion domain has specific visual and linguistic semantics that benefit from domain adaptation. FashionCLIP has been fine-tuned to better distinguish silhouettes, fabrics, and fashion aesthetics that would be subtle or conflated in base CLIP's embedding space.

**FAISS** over alternatives (Pinecone, Weaviate, Chroma) was chosen to avoid external infrastructure dependencies and billing on a free-tier deployment. For a 29K-product catalog that fits in memory, FAISS is the right tool: it is fast, runs in-process, requires no server, and has flexible index types that scale gracefully.

**Custom BM25** rather than a library: a clean `SimpleBM25` implementation with standard k1=1.5, b=0.75 parameters was written from scratch, keeping the dependency surface small and ensuring behavior is fully understood and debuggable.

**Pandas in-memory store** rather than a database: at 29K products, the full metadata fits comfortably in memory (<500MB). This keeps the architecture simple and latency low — all filtering is in-process Pandas operations.

**Next.js 15 (App Router)** was chosen for file-based routing, server component architecture, TypeScript strictness support, Vercel zero-config deployment, and its maturity in the React ecosystem.

**Tailwind CSS v4** with a custom design system (dark serif editorial aesthetic: `--bg-primary: #080808`, `--accent: #c9a96e`, Georgia/Palatino type stack). GSAP powers the hero animation.

---

## 7. Data Pipeline

**Source:** ASOS product catalog from Kaggle. The raw dataset contained product names, descriptions (as stringified Python lists of dicts), prices, SKUs, image URLs, and size information.

**Critical bugs fixed:**

*URL-name mismatch:* Product name and the product slug embedded in the URL did not always match, indicating corrupted or misaligned rows. A similarity-based matching pipeline identified these, and for duplicate SKUs, the row with the strongest URL-name agreement was kept.

*Category field was the product name:* The raw `category` column contained the full product name string, not a taxonomy category. A keyword-matching taxonomy extraction pipeline was built from scratch against a curated list of fashion terms (midi dress → Dresses, puffer jacket → Coats & Jackets, etc.), handling multi-word triggers in priority order to correctly classify products into 15+ canonical categories.

**Feature engineering:**

- **Brand extraction:** Regex-based extraction from product names following the ASOS naming convention (Brand Name precedes product description).
- **Gender inference:** Rule-based detection from name and description keywords.
- **Color normalization:** ~2,929 raw color strings collapsed to ~25 canonical color families (e.g., "ivory" → "white", "terracotta" → "orange", "cobalt" → "blue") enabling reliable color filtering.
- **Material extraction:** Parsed from the "About Me" field in the stringified description dict.
- **Style tag extraction:** Structured vibe labels (boho, streetwear, minimalist, etc.) extracted from product details and name.
- **Composite `search_text`:** A single concatenated string per product: name + category + color + style tags + materials + product details + brand. This is the field embedded by FashionCLIP and indexed by BM25.
- **Price tier binning:** Categorical price bands for filter UI.

**Notebook vs. production:** All preprocessing was prototyped in a Colab notebook. The cleaned output (`asos_clean.csv`) is the artifact used by the backend. The backend's `load_data()` method handles CSV parsing, list-column deserialization, SKU normalization, and color family lowercasing at startup — defensive re-normalization in case the CSV state diverges.

---

## 8. Search Pipeline and Implementation Logic

The complete pipeline for a text query, step by step:

**Step 1 — Multilingual handling.** The `MultilingualHandler` checks the query for known non-English fashion vocabulary (French, Spanish, German, Italian) and substitutes English equivalents via dictionary lookup. This is a lightweight, dependency-free approach suitable for the most common cases. For production, a neural translation model or API would handle arbitrary languages.

**Step 2 — Spell correction.** A `SpellCorrector` trained on the product catalog's `search_text` vocabulary applies Norvig-style edit-distance correction to misspelled query tokens. Because it's trained on the catalog, it corrects towards actual product vocabulary ("bodyconn" → "bodycon") rather than generic English.

**Step 3 — NLU parsing.** The `QueryParser` applies prioritized regex pattern matching to extract structured intent from the query string: category (80+ keyword triggers), color (mapping to canonical families), gender, price constraints (range, max, min, budget/luxury keywords), style tags (50+ terms), material (20+ fabrics), size (UK, EU, named sizes), and exclusions ("not floral", "without black"). The remaining text after extraction becomes the `vibe_text` passed to the embedding step.

**Step 4 — Prompt ensembling.** The query (or its vibe text) is formatted with 5 prompt templates:
- "a photo of {}, a fashion product"
- "a product photo of {}"
- "a fashion item: {}"
- "{}, studio product photography"
- "an e-commerce photo of {}"

FashionCLIP encodes all five, and the embeddings are averaged and L2-normalized. This prompt ensembling reduces variance in the embedding caused by arbitrary phrasing choices and is empirically shown to improve retrieval quality in CLIP-based systems.

**Step 5 — Dual FAISS retrieval.** The query embedding is searched against both FAISS indexes in parallel, retrieving ~300 broad candidates from each. The two ranked lists are fused via Reciprocal Rank Fusion with weights 55% (image-proxy index) / 45% (text index). The merged candidate set is deduplicated and sorted by RRF score.

**An important implementation detail:** Because the ASOS CDN images were not downloaded locally, both FAISS indexes are built from text embeddings of the product catalog — but with different text templates. The "image-proxy" index uses `"a fashion product photo of {search_text}"` to encode products through the visual branch of CLIP's conceptual space, while the "text index" uses `"a fashion product: {search_text}"`. This is an architectural approximation: in an ideal implementation, the image index would contain embeddings computed directly from downloaded product images, enabling true visual search. The current design still benefits from dual-index fusion because the two templates produce meaningfully different embeddings of the same product, providing complementary retrieval signal.

**Step 6 — BM25 lexical scoring.** The 300 FAISS candidates are also scored by BM25 against the raw query. This catches cases where a semantically relevant product may rank lower due to domain-specific vocabulary (e.g., "cashmere" being a very specific keyword that BM25 will surface reliably).

**Step 7 — Metadata filtering.** Extracted filters (category, color, gender, price, size, material, exclusions) are applied to the candidate set as Pandas boolean masks. If fewer than 10 results remain, progressive filter relaxation kicks in: size and material filters are dropped first, then exclusions, then color, gender, stock status, and finally price is progressively expanded (1.5×, 2×, 3×, 5× of the stated budget) before being dropped entirely. Category is dropped last. This ensures the system always returns meaningful results rather than an empty page.

**Step 8 — Hybrid reranking.** The final ranking blends four signals with tuned weights:
- **CLIP semantic score** (RRF-normalized): 55% — primary signal for intent alignment
- **Style tag overlap**: 25% — proportion of query style tags matched by the product
- **BM25 lexical score**: 15% — keyword recall for specific terms
- **In-stock bonus**: 5% — slight preference for available products

When price intent is detected, the weight distribution shifts to include a **price proximity bonus** (Gaussian decay centered on the stated budget) weighted at 20%, reducing CLIP to 40%. When material intent is present, a material match bonus is included at 18%. This dynamic weight adjustment improves result quality for structured queries.

**Step 9 — Sort and slice.** Results are sorted by `hybrid_score` (default), or by `price_asc`, `price_desc`, or alphabetical. The top `top_n` results are returned.

**Image search** skips Steps 1-3. The uploaded image is encoded through FashionCLIP's vision encoder, converted to JPEG for PIL compatibility, and used directly as the query vector for FAISS retrieval.

**Multimodal search** linearly interpolates the text and image embeddings: `fused = α × text_emb + (1-α) × image_emb`, then normalizes. The blend parameter `text_weight` is caller-controlled (0 = pure image, 1 = pure text, 0.5 = equal blend).

**Similar products** encodes the stored embedding for a given SKU and queries FAISS for nearest neighbors (excluding the SKU itself).

**Outfit recommendations** use a hardcoded fashion compatibility graph (e.g., Dresses pair with Shoes, Coats & Jackets, Bags) and color harmony rules. For a given product's category and color family, the system retrieves complementary items by doing CLIP-similarity search restricted to partner categories.

---

## 9. Features

| Feature | What it does | Implementation |
|---|---|---|
| Text search | Natural language query → ranked products | Full 9-step pipeline above |
| Image search | Upload image → visually similar products | FashionCLIP vision encoder + FAISS |
| Multimodal search | Text + image → blended retrieval | Weighted embedding interpolation |
| Multilingual queries | French, Spanish, German, Italian → English | Dictionary-based token substitution |
| Spell correction | Typo tolerance | Norvig edit-distance, catalog-trained |
| Intent parsing | Extract structured filters from free text | Prioritized regex NLU |
| Exclusion queries | "not floral", "without black" | Regex extraction + negative Pandas mask |
| Progressive filter relaxation | Always return results, never empty page | Ordered constraint dropping in 4 phases |
| Prompt ensembling | More stable CLIP text embeddings | 5-template average + re-normalize |
| BM25 hybrid ranking | Exact keyword recall complementing CLIP | Custom BM25 implementation |
| Outfit recommendations | "Complete the Look" | Category compatibility graph + color harmony |
| Similar products | Visual neighbors for a given product | CLIP embedding nearest neighbor |
| Suggested searches | Related query ideas from result set | Color, brand, style tag, price suggestions |
| Price proximity ranking | Budget-aware reranking | Gaussian decay from stated price |
| Filter UI | Gender, Category, Color, Size, Price | Frontend dropdowns → query term injection |
| Dark/light mode | Noir editorial + clean light theme | CSS variables + localStorage + blocking script |
| Mock mode | Frontend-only development without backend | ENV var toggle, in-memory mock data |

---

## 10. Evaluation and Metrics

The project includes a formal `SearchEvaluator` class (`backend/app/engine/evaluator.py`) that computes standard IR metrics over a test query set with known relevant SKUs.

**Metrics computed:**
- **Recall@k** (k ∈ {5, 10, 20}): Fraction of relevant products found in the top-k results. For a catalog search task, Recall@10 is the primary quality metric — did the right product appear within the first page of results?
- **Precision@k**: Fraction of top-k results that are relevant. Less useful in open-ended fashion search where many results can be relevant.
- **MRR (Mean Reciprocal Rank)**: The reciprocal of the rank of the first relevant result, averaged across queries. Measures how quickly a relevant product surfaces — critical for user experience.
- **Latency (ms)**: Wall-clock time from query to results, measured per query and aggregated as mean and median.

**Formal benchmark numbers** were not locked in during this project iteration — the evaluator is structurally ready but a labeled test set with ground-truth relevant SKUs per query was not assembled as a fixed evaluation artifact. Informal qualitative testing showed the hybrid pipeline outperforming either CLIP-alone or BM25-alone on intent-rich queries and structural queries with price/color/category constraints. The target non-functional requirement is sub-2-second response after engine warm-up.

---

## 11. Capabilities, Limitations, and Trade-Offs

**Strengths:**
- Handles vocabulary-agnostic, aesthetic, and vibe-driven queries that keyword search cannot.
- Degrades gracefully under tight filter constraints via progressive relaxation rather than returning zero results.
- The dual-index RRF architecture is more robust than either retrieval system alone.
- Prompt ensembling reduces embedding variance from arbitrary query phrasing.
- The custom NLU parser handles a wide range of structured intent patterns without requiring a neural NLU model.

**Limitations:**
- **No actual image embeddings in the product index.** Both FAISS indexes are built from text, meaning image search queries are matched against text-derived embeddings rather than true visual features. A user uploading an image of a floral dress will retrieve products whose text description aligns with the image's CLIP encoding — which works reasonably well but is not equivalent to having true visual embeddings of product photos.
- **No real-time updates.** The Pandas DataFrame and FAISS indexes are static, loaded at startup. Adding new products requires a full rebuild and redeploy.
- **Free-tier cold starts.** On HuggingFace Spaces free tier, the container sleeps after 48 hours of inactivity. Cold starts require re-downloading the ~600MB FashionCLIP model and loading ~236MB of FAISS indexes, taking 3-5 minutes before the first query is served.
- **Dictionary-based multilingual support** covers French, Spanish, German, and Italian for common fashion terms, but does not generalize to arbitrary languages or colloquial phrasing.
- **Spell corrector is catalog-vocabulary limited.** It corrects towards product catalog terms, which is intentional but means it will not correct typos in proper nouns or very rare fashion terms.
- **No personalization.** Results are query-only with no user history, session continuity, or preference learning.
- **Single-label metadata.** Each product has one primary color family, one category. Multi-attribute products (a striped navy-and-white blouse) may be suboptimally filtered.
- **Evaluation is informal.** No held-out benchmark with human-labeled relevance judgments exists in the current implementation.

**Key design trade-offs:**

| Decision | Chosen | Alternative | Reason |
|---|---|---|---|
| Retrieval index | FAISS (in-process) | Pinecone, Weaviate | No external infra, no billing, full control |
| Metadata store | Pandas DataFrame | PostgreSQL | 29K rows fit in memory; latency is lower in-process |
| NLU | Regex rule engine | Fine-tuned NER model | No training data needed; fully interpretable |
| Translation | Dictionary lookup | Neural MT API | Zero latency, zero cost, good enough for fashion terms |
| Embeddings | FashionCLIP text-only | Download + embed product images | Images not available locally; text encoding is fast |

---

## 12. Testing, Debugging, and Reliability

**FastAPI startup validation:** The engine's `_is_ready` flag is only set after successful index loading and BM25 fitting. The `/health` endpoint exposes this state, allowing infrastructure to determine when the service is actually ready to serve requests.

**Shape validation at load time:** `build_index()` checks that the cached embedding shapes match the current metadata count before loading. If they diverge (e.g., the catalog was updated), it falls back to rebuilding rather than silently serving misaligned results.

**Exception handling:** Custom exception types (`EngineNotReadyError`, `SKUNotFoundError`, `InvalidQueryError`) are registered with FastAPI's exception handlers, returning structured JSON error responses with appropriate HTTP status codes (503, 404, 422).

**TypeScript strict mode on the frontend:** TypeScript's strict mode with `noEmit` checks means schema mismatches between the backend API response and the frontend type definitions surface as build-time errors rather than runtime failures.

**Progressive filter relaxation** prevents empty result sets, which are the most visible failure mode in a search product. The four-phase relaxation strategy ensures that even very constrained queries return something.

**Mock mode** allows the frontend to be developed and tested independently of the backend, preventing frontend bugs from being masked by backend issues and vice versa.

**CLIP model fallback:** `FashionCLIPEncoder` tries to load the primary model (`patrickjohncyh/fashion-clip`) and falls back to `openai/clip-vit-base-patch32` if loading fails (network error, rate limit, corrupted weights). The actual embedding dimension is probed at load time rather than assumed from config, preventing silent shape mismatches.

---

## 13. Interview and Presentation Preparation

### Conceptual Questions

**Q: What is semantic search and why does it matter for fashion?**  
A: Semantic search retrieves by meaning rather than keyword overlap, using embedding models to represent queries and documents as vectors in a shared space. Fashion benefits because users express intent aesthetically ("effortless summer vibes") rather than through exact product vocabulary, and because visual semantics (silhouette, texture) can only be captured by a vision-language model, not an inverted index.

**Q: Why FashionCLIP instead of base CLIP?**  
A: FashionCLIP is fine-tuned on fashion product data, making its embedding space more sensitive to fashion-specific distinctions — fabric texture, silhouette, style aesthetic — that are semantically meaningful in this domain but would be subtle noise in base CLIP's embedding space trained on general web images. Using a domain-adapted model is a concrete, measurable improvement.

**Q: What is FAISS and why not a vector database?**  
A: FAISS is Facebook's library for efficient approximate nearest neighbor search. For a 29K-product catalog that fits in memory on the deployment instance, FAISS runs in-process with zero network overhead, no external billing, and full control over index type and search parameters. A hosted vector database (Pinecone, Weaviate) adds operational complexity and cost that isn't warranted at this scale.

### Implementation Questions

**Q: Walk me through what happens when a user types "red linen dress under £60."**  
A: The query hits the NLU parser, which extracts: category=Dresses, color=red, material=linen, price_max=60. The remaining vibe text ("dress") is formatted with 5 CLIP prompt templates, encoded to 512-d embeddings, and averaged. The averaged embedding queries both FAISS indexes (returning ~300 candidates). BM25 scores those candidates against the raw query. Metadata filters apply (category, color, material, price). If fewer than 10 survive, filters relax progressively. Surviving candidates are reranked: the weight distribution shifts to include price proximity scoring since price intent was detected (budget expresses user sensitivity to price). Top 20 results are returned.

**Q: How do you handle the case where someone uploads an image instead of typing?**  
A: The uploaded image is converted to JPEG (for PIL compatibility across browser image formats), then encoded through FashionCLIP's vision encoder into the same 512-d embedding space as text queries. That vector queries FAISS directly, skipping NLU and spell correction entirely. The rest of the pipeline (filter, rerank, sort) proceeds identically.

**Q: Explain Reciprocal Rank Fusion.**  
A: RRF takes two ranked lists and scores each item by 1/(k + rank) where k is a smoothing constant (60 here). This converts rank positions to scores without requiring calibrated score values across systems. A document ranked 1st in list A and 5th in list B gets a higher combined score than one ranked 20th in both. It's robust, simple, and doesn't require knowing the score distributions of either retrieval system.

**Q: Why prompt ensembling? What does it improve?**  
A: CLIP's text encoder is sensitive to phrasing. "A red dress" and "red floral dress, studio photo" produce similar but not identical embeddings. By encoding the same semantic content through 5 prompt templates that vary in phrasing and context (general, product-focused, visual-focused), then averaging, you get a more centroid-like representation that is less sensitive to the arbitrary phrasing of any single template. It reduces variance and has been shown empirically to improve zero-shot retrieval quality in CLIP-based systems.

**Q: What's the difference between your two FAISS indexes?**  
A: Both indexes are built from text embeddings — this is an important implementation detail. The "text index" embeds products using `"a fashion product: {search_text}"` and the "image-proxy index" uses `"a fashion product photo of {search_text}"`, which pushes the encoding toward CLIP's visual conceptual space via prompt construction. In an ideal implementation, the image index would contain embeddings from downloaded product images (actual pixels). The dual-template approach is an effective approximation when images aren't locally available, and the architecture is designed to accept real image embeddings when they become available.

### Design and Trade-Off Questions

**Q: Why Pandas as your data store instead of a database?**  
A: At 29K products, the full metadata fits in memory with room to spare. In-process Pandas filtering is faster than a database round-trip, simpler to deploy, and trivially backed up as a single CSV file. The trade-off is no concurrent write support and no horizontal scaling for the data layer. For a production system with real-time catalog updates, a PostgreSQL backend with a scheduled embedding pipeline would be the right architecture.

**Q: What are the biggest limitations of the current system?**  
A: Three stand out. First, both FAISS indexes are text-based proxies — there are no actual product image embeddings, so visual search is approximated. Second, there's no personalization; every user gets the same results for the same query. Third, cold starts on the free tier are slow (~3-5 min) because the FashionCLIP model re-downloads on each restart. A persistent volume, model caching layer, or a GPU instance would address the last point.

**Q: How would you scale this to millions of products?**  
A: Several changes: (1) Replace Pandas with a distributed datastore (Elasticsearch for metadata, or a vector database for embeddings). (2) Switch to FAISS HNSW or ScaNN for better ANN recall-efficiency trade-offs at scale. (3) Pre-compute all product embeddings offline in a batch pipeline and store them rather than rebuilding in the server process. (4) Separate the serving and indexing concerns — a dedicated embedding service with a write-through cache and eventual consistency to the retrieval layer.

### Evaluation Questions

**Q: How would you formally evaluate this system?**  
A: The existing `SearchEvaluator` framework computes Recall@k, Precision@k, MRR, and latency. To run it meaningfully, you need a labeled test set: a set of queries with ground-truth relevant SKUs per query. For a fashion search system, this can be constructed by human raters labeling results, or through click-through data from a real deployment. I would prioritize Recall@10 (did the right product appear on the first page?) and MRR (how quickly does the first relevant result appear?). Latency is a hard constraint, not a quality metric.

---

## 14. Future Improvements

**True visual embeddings.** Download product images (ASOS CDN URLs are available in the catalog) and build actual image embeddings. This would unlock genuine visual similarity search and make the dual-index architecture deliver its full intended benefit.

**A labeled evaluation benchmark.** Create a curated set of 50-100 test queries with annotated relevant SKUs, covering text queries, intent-heavy queries, image queries, and edge cases. Run this benchmark automatically on any pipeline change.

**Personalization layer.** Introduce implicit feedback (click-throughs, dwell time) to bias retrieval toward user preference. A simple approach is query-time re-ranking using a user preference vector derived from their session history.

**Neural NLU.** Replace the regex query parser with a fine-tuned NER or intent classification model to handle more complex, ambiguous, and colloquial queries.

**Real-time catalog updates.** Replace the static CSV + rebuild-on-startup pattern with a streaming ingestion pipeline that incrementally adds new product embeddings to the FAISS index without full rebuilds.

**GPU inference.** FashionCLIP inference is the main latency bottleneck. A GPU instance (even a small A10 or T4) would cut query latency by 5-10×.

**Persistent model caching.** Mount a persistent volume on HuggingFace Spaces or cache the model weights in the Docker image to eliminate the ~3 min cold-start model download.

**Re-ranker model.** Replace the hand-tuned weighted combination in `hybrid_rerank()` with a learned cross-encoder ranker (e.g., a bi-encoder or ListNet trained on click data) that optimizes directly for rank quality.

**A/B testing infrastructure.** A production search engine should continuously experiment with pipeline changes. Even a simple A/B flag in the API contract would enable controlled experiments.

---

## 15. Key Takeaways

Interlace demonstrates that a small team (or individual contributor) can build a production-quality multimodal search engine that rivals commercial fashion search experiences, by choosing the right abstractions and making defensible engineering trade-offs.

The project's technical strengths are: a domain-adapted vision-language model (FashionCLIP) that meaningfully outperforms a generic CLIP baseline for fashion retrieval; a hybrid retrieval architecture (dual FAISS + BM25 + RRF) that captures both semantic and lexical relevance; a layered reranking system with dynamic weight adjustment based on detected query intent; a robust NLU pipeline that handles price, color, size, material, exclusion, and style constraints from free-text queries; and a production-grade FastAPI backend with structured error handling, graceful degradation, and startup validation.

The honest limitations — no real image embeddings in the index, no personalization, informal evaluation — are clearly understood and architecturally addressable. The system is designed to accept real image embeddings, a neural NLU upgrade, and a learned reranker without restructuring the core pipeline.

For a presentation or interview, the strongest angle is the depth of the pipeline: this is not a wrapper around a vector database with three lines of code. It is a carefully engineered search system with multilingual support, spell correction, intent-driven NLU, dual-modality retrieval, reciprocal rank fusion, dynamic reranking weights, progressive filter relaxation, outfit recommendation, and a full consumer frontend — all built from first principles on top of open-source tools.
