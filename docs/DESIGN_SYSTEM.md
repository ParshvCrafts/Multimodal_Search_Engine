# Interlace Frontend Design Specification

> Live design-system reference (colors, type, layout rules). Approved 2026-04-11; moved here from `docs/superpowers/specs/`.
> Known drift from the built app: backend is HuggingFace Spaces (not Render); carousel ships 12 curated products with 3x cloning (not 6 + 4 clones). Status of features: [FEATURES.md](FEATURES.md).

**Version:** 1.0  
**Date:** 2026-04-11  
**Status:** Approved

---

## 1. Brand Identity

**Name:** Interlace  
**Tagline:** Multimodal fashion search that understands you.  
**Aesthetic:** Noir Editorial (dark default) / Cream Luxury (light mode)

---

## 2. Color System

### Dark Mode (default — "Noir Editorial")

| Token | Value | Usage |
|---|---|---|
| `--bg-primary` | `#080808` | Page background |
| `--bg-secondary` | `#0a0a0a` | Feature strips, filter bars |
| `--bg-card` | `#0f0f0f` | Product cards |
| `--bg-teaser` | `#0d0d0d` | Search teaser section |
| `--text-primary` | `#e8e2d9` | Headings, labels, body |
| `--text-secondary` | `#666` / `#777` | Subtext, nav links |
| `--text-dim` | `#444` / `#333` | Tertiary labels |
| `--accent-gold` | `#c9a96e` | Brand accents, active states |
| `--accent-gold-soft` | `#c4b89a` | Italic em text |
| `--border-hard` | `#141414` | Section separators |
| `--border-soft` | `#222` / `#2a2a2a` | Card borders |
| `--nav-bg` | `rgba(8,8,8,0.92)` | Fixed navbar |

### Light Mode ("Cream Luxury")

| Token | Value | Usage |
|---|---|---|
| `--bg-primary` | `#f5f0e8` | Page background |
| `--bg-secondary` | `#ede8dc` | Alternate sections |
| `--bg-card` | `#ede8dc` | Product cards |
| `--text-primary` | `#1a1a1a` | Headings, body |
| `--text-secondary` | `#9a8a7a` | Subtext |
| `--accent-gold` | `#7a5c3a` | Brand accents |
| `--border-hard` | `#e0d9ce` | Section separators |
| `--border-soft` | `#d8d0c4` | Card borders |
| `--nav-bg` | `rgba(245,240,232,0.94)` | Fixed navbar |

**Rules:** No purple. No gradients. No em dashes in content.

**2026-11-28:** text tokens raised to WCAG AA and new shared tokens added; live values are in `frontend/src/app/globals.css` (see DECISIONS D-28). Components must use tokens, not hex values, so both themes work.

---

## 3. Typography

| Role | Font Stack | Size | Weight | Treatment |
|---|---|---|---|---|
| Logo/H1/H2 | `'Georgia', serif` | clamp(52px,7.5vw,92px) for H1 | 300 | letter-spacing: 0.45em, uppercase |
| Product name | `'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif` | 28px (detail), 12-13px (cards) | 300-400 | italic allowed |
| Search input | Same as product name | 17px | normal | font-style: italic |
| Body / UI | `system-ui, sans-serif` | 13-14px | 300-400 | letter-spacing: 0.02em |
| Labels / tags | system-ui | 10-12px | 400 | letter-spacing: 0.15-0.3em, uppercase |

---

## 4. Navbar

Fixed, present on all pages.

```
[INTERLACE logo]    [Collections] [About] [Technology] [Search CTA] [theme toggle]
```

- Height: 68px
- Padding: 0 56px
- Background: `rgba(8,8,8,0.92)`, `backdrop-filter: blur(12px)`
- Border-bottom: `1px solid #141414`
- Logo: Georgia serif, 17px, letter-spacing 0.45em
- Nav links: 13px, letter-spacing 0.18em, uppercase, color `#666`
- Search CTA: cream bg (`#e8e2d9`), dark text, padding 10px 24px
- Theme toggle: 36px circle, fixed far right

---

## 5. Landing Page (`/`)

### 5.1 Hero
- Height: `calc(92vh - 68px)`, min-height 560px
- Left: text block, padding-left 96px, max-width 60%
- Eyebrow: gold line + text ("AI-Powered Fashion Search")
- H1: clamp(52px,7.5vw,92px), Georgia serif, weight 300
- Sub copy: 16px, color `#777`, max-width 400px
- Single CTA: "Explore Search" button
- Right panel: 44% width, hero image area
- Background: 5-column subtle grid

### 5.2 Marquee
- White text on dark bg, infinite horizontal scroll
- Items: Visual Search, Text + Image Hybrid, FashionCLIP, FAISS Index, Multilingual, Outfit Recommendations, BM25 Hybrid Ranking, NLU Intent Parsing
- Gold dot separators, 28s loop

### 5.3 Features (4-column grid)
- 01 Visual Search, 02 Text Intelligence, 03 Hybrid Ranking, 04 Outfit Discovery
- Gold numbered labels, Georgia serif titles, body copy

### 5.4 Carousel (Infinite)
- 4 cards visible, 6 real cards + 4 clones
- Auto-advance every 3500ms
- Clone-based seamless reset via `transitionend`
- Cards: `flex: 0 0 calc((100% - 60px) / 4)`, aspect-ratio 3/4
- Prev/Next arrows + dot indicators

### 5.5 Search Teaser
- Centered text, Georgia serif H2
- Search bar: full-width limited, Palatino input, upload button, search submit

### 5.6 Footer
- Simple: logo left, tech stack right, white text on dark bg

---

## 6. Search Page (`/search`)

### 6.1 Search Bar
- Full-width, Palatino italic input
- Mode indicator dot: gold = text, blue = image, purple = multimodal
- Upload image button inside bar (left of submit)
- Auto-detect mode: text only = text, image only = image, both = multimodal

### 6.2 Filter Bar
- Scrollable horizontal: Gender / Category / Color / Price / Size
- Button colors: `#777` default, active = `color: #e8e2d9 + box-shadow: inset 0 -2px 0 #e8e2d9`
- Active filter chips with x dismiss
- Retrieve selector: 5/10/20/25/50/75/100 results
- Sort: Relevance / Price asc / Price desc
- Grid/List view toggle

### 6.3 Results Grid
- Always 5 columns (default)
- Adaptive columns for small result sets: count <= 2 = 2 cols, <= 3 = 3 cols, else 5 cols
- PAGE_SIZE = 20. If retrieved > 20: auto-generate range tabs (e.g. "1-20", "21-40")
- "Page X of Y" — white text, gold italic numbers
- Product cards: aspect-ratio 3/4, heart button (opacity 0, shows on hover, red when saved)
- Score badge top-left

### 6.4 Complete the Look
- `grid-template-columns: repeat(5, 1fr)` — no blank trailing space
- Curated outfit pairings via `/api/v1/search/similar/{sku}`

---

## 7. Product Detail Page (`/products/[sku]`)

### 7.1 Layout
- `grid-template-columns: 58% 42%`
- Breadcrumb: back arrow + Women / Dresses / [product name]

### 7.2 Gallery (left panel)
- Main image: width 86%, aspect-ratio 3/4
- 4 thumbnails: width 92px, aspect-ratio 3/4, active = gold border
- "92% match" badge top-left (gold on dark)

### 7.3 Product Info (right panel)
- Brand (gold, uppercase) + category tag (right-aligned)
- Product name: Palatino, 28px
- Price: single price, Georgia 26px
- 2x2 attribute grid: Gender, Color, Fit, Material (labels `#888`)
- Color swatches: actual colors only
- Size selector: available clickable, unavailable = strikethrough + greyed
- CTA: full-width "Add to Bag" + square heart save button
- Style tags row
- 4 accordions: Product Details / Materials and Care / Sizing and Fit / Delivery and Returns

### 7.4 Full-Width Sections
- "Complete the Look": `repeat(5,1fr)` grid
- "You May Also Like": 5 product cards (same category)

---

## 8. Backend API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/search` | POST | Text or multimodal search |
| `/api/v1/search/image` | POST (multipart) | Image-only search |
| `/api/v1/search/similar/{sku}` | GET | Similar products |
| `/api/v1/products/{sku}` | GET | Product detail |
| `/api/v1/products/{sku}/outfit` | GET | Complete the look |
| `/api/v1/health` | GET | Health check |

API mode: mock data by default (no `NEXT_PUBLIC_API_URL`). Live mode when env var is set.

---

## 9. Animation Specs

- **Page transitions:** Framer Motion `motion.div` with `initial/animate/exit`
- **Hero text reveal:** GSAP `staggerFrom` on words/characters
- **Scroll-triggered:** Framer Motion `whileInView` with `once: true`
- **Carousel:** CSS transition `0.75s cubic-bezier(0.25,0.46,0.45,0.94)` on transform

---

## 10. Deployment

- Frontend: Vercel (Next.js native, free tier)
- Backend: Render (FastAPI, free tier)
- Env vars: `NEXT_PUBLIC_API_URL` (optional, enables live mode)
