Part 1: Data Audit and EDA
Part 2: Preprocessing Pipeline
Fixes all critical bugs + extracts structured features for CLIP search

FIX CRITICAL BUG 1 & 3: URL and NAME MISMATCH + SMART DEDUPLICATION

 Strategy:

Extract the product slug from the URL
Compare URL slug tokens against the product name
Flag mismatches — these are corrupted rows
For duplicate SKUs, keep the row where URL matches name best
If NO row matches for a SKU, keep the one with the most metadata consistency

2.3 PARSE DESCRIPTION — EXTRACT STRUCTURED FIELDS

The description column is a stringified list of dicts with keys like: 'Product Details', 'Brand', 'Size & Fit', 'Look After Me', 'About Me'

2.4 PARSE IMAGES — EXTRACT INDIVIDUAL URLS

2.5 FIX CRITICAL BUG #2: EXTRACT REAL CATEGORIES FROM PRODUCT NAMES


Since category == name, we must build our own taxonomy. Strategy: keyword matching against a curated fashion taxonomy.

2.6 EXTRACT BRAND FROM PRODUCT NAME

ASOS product names follow patterns like: "ASOS DESIGN oversized t-shirt" → brand = "ASOS DESIGN"

"New Look trench coat in camel" → brand = "New Look"

"Nike Air Force 1" → brand = "Nike"

2.7 EXTRACT GENDER / TARGET AUDIENCE

2.8 NORMALIZE COLORS — MAP 2,929 → ~25 CANONICAL FAMILIES


2.9 PARSE SIZE + EXTRACT AVAILABILITY

2.10 CLEAN PRICE — HANDLE EDGE CASES

2.11 CLEAN SKU — CONVERT TO STRING IDENTIFIER

2.12 EXTRACT STYLE / VIBE TAGS FROM PRODUCT DETAILS

2.13 BUILD COMPOSITE SEARCH TEXT FOR NLP / EMBEDDINGS

2.14 PRICE TIER BINNING (for search filters)

2.15 FINAL COLUMN SELECTION AND EXPORT