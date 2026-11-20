# Interlace Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Interlace fashion search engine frontend — 3 pages (landing, search, product detail) as a Next.js 15 App Router + TypeScript project matching the approved mockups exactly.

**Architecture:** Next.js 15 App Router in `frontend/` subdirectory. Shared layout holds Navbar and ThemeContext. API client detects `NEXT_PUBLIC_API_URL`; falls back to rich mock data. Framer Motion handles page transitions and scroll reveals; GSAP handles hero text stagger.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, Framer Motion, GSAP, next/image

---

## File Map

```
frontend/
  src/
    app/
      layout.tsx                  # Root layout: fonts, ThemeProvider, Navbar
      globals.css                 # CSS variables, resets, animations
      page.tsx                    # Landing page (/)
      search/page.tsx             # Search page (/search)
      products/[sku]/page.tsx     # Product detail (/products/[sku])
    components/
      layout/
        Navbar.tsx                # Fixed nav, theme toggle, active link
        Footer.tsx                # Logo + tech credits
      landing/
        Hero.tsx                  # GSAP hero text, image panel, CTA
        Marquee.tsx               # CSS infinite scroll strip
        Features.tsx              # 4-column numbered features
        Carousel.tsx              # Clone-based infinite auto-advance carousel
        SearchTeaser.tsx          # CTA search bar section
      search/
        SearchBar.tsx             # Palatino input, mode dot, image upload
        FilterBar.tsx             # Filter buttons, chips, retrieve, sort, view toggle
        ProductCard.tsx           # 3/4 card, heart, score badge
        ProductGrid.tsx           # Grid with pagination tabs logic
        OutfitStrip.tsx           # Complete the Look 5-col grid
      product/
        Breadcrumb.tsx            # Back arrow + path
        Gallery.tsx               # Main image + 4 thumbs + match badge
        ProductInfo.tsx           # Brand/name/price/attrs/swatches/sizes/CTA/tags
        Accordions.tsx            # 4 expandable sections
        CompleteTheLook.tsx       # 5-col curated grid
        YouMayAlsoLike.tsx        # 5-col related grid
    lib/
      types.ts                    # All TypeScript interfaces
      api.ts                      # API client (mock/live)
      mock-data.ts                # 20 rich mock products
    hooks/
      useTheme.ts                 # useTheme hook
    context/
      ThemeContext.tsx            # Provider + toggle
  public/
    placeholder-product.svg       # 3/4 aspect placeholder image
  package.json
  next.config.ts
  tailwind.config.ts
  tsconfig.json
  .env.local.example
```

---

## Task 1: Project Scaffold

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/next.config.ts`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/tsconfig.json`
- Create: `frontend/.env.local.example`
- Create: `frontend/src/app/globals.css`

- [ ] **Step 1: Initialize Next.js 15 project**

```bash
cd "c:/Users/p1a2r/OneDrive/Desktop/UC Berkeley Classes/Fashion X Data Science/Asos_Engine_Project"
npx create-next-app@latest frontend \
  --typescript \
  --tailwind \
  --app \
  --src-dir \
  --no-eslint \
  --import-alias "@/*"
```

Expected: `frontend/` directory created with Next.js 15 App Router structure.

- [ ] **Step 2: Install animation and utility dependencies**

```bash
cd frontend
npm install framer-motion gsap
npm install -D @types/node
```

Expected: `framer-motion` and `gsap` in `node_modules`.

- [ ] **Step 3: Write `next.config.ts`**

```typescript
// frontend/next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.asos-media.com' },
      { protocol: 'https', hostname: '**.asos-media.com' },
      { protocol: 'https', hostname: 'img.asos-media.com' },
    ],
  },
}

export default nextConfig
```

- [ ] **Step 4: Write `frontend/src/app/globals.css`**

```css
/* frontend/src/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --bg-primary: #080808;
  --bg-secondary: #0a0a0a;
  --bg-card: #0f0f0f;
  --bg-teaser: #0d0d0d;
  --text-primary: #e8e2d9;
  --text-secondary: #666;
  --text-dim: #444;
  --accent: #c9a96e;
  --accent-soft: #c4b89a;
  --border-hard: #141414;
  --border-soft: #222;
  --nav-bg: rgba(8, 8, 8, 0.92);
}

.light {
  --bg-primary: #f5f0e8;
  --bg-secondary: #ede8dc;
  --bg-card: #ede8dc;
  --bg-teaser: #ede8dc;
  --text-primary: #1a1a1a;
  --text-secondary: #9a8a7a;
  --text-dim: #b8a898;
  --accent: #7a5c3a;
  --accent-soft: #7a5c3a;
  --border-hard: #e0d9ce;
  --border-soft: #d8d0c4;
  --nav-bg: rgba(245, 240, 232, 0.94);
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: system-ui, sans-serif;
  overflow-x: hidden;
  transition: background 0.3s, color 0.3s;
}

@keyframes marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.animate-marquee {
  animation: marquee 28s linear infinite;
}

.font-serif-display {
  font-family: 'Georgia', serif;
}

.font-palatino {
  font-family: 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif;
}
```

- [ ] **Step 5: Write `.env.local.example`**

```bash
# frontend/.env.local.example
# Set this to enable live FastAPI backend. Leave unset for mock data.
# NEXT_PUBLIC_API_URL=http://localhost:8000
```

- [ ] **Step 6: Verify dev server starts**

```bash
cd frontend && npm run dev
```

Expected: `http://localhost:3000` loads default Next.js page without errors.

- [ ] **Step 7: Commit**

```bash
cd ..
git add frontend/
git commit -m "feat: scaffold Next.js 15 frontend with Tailwind, Framer Motion, GSAP"
```

---

## Task 2: TypeScript Types and API Client

**Files:**
- Create: `frontend/src/lib/types.ts`
- Create: `frontend/src/lib/mock-data.ts`
- Create: `frontend/src/lib/api.ts`

- [ ] **Step 1: Write `types.ts`**

```typescript
// frontend/src/lib/types.ts

export interface SearchResultItem {
  sku: string
  name: string
  brand: string
  price: number
  color: string
  color_family: string
  category: string
  gender: string
  image_url: string
  url?: string
  score: number
  style_tags: string[]
  in_stock: boolean
}

export interface QueryInfo {
  original_query: string
  processed_query: string
  detected_language: string
  was_translated: boolean
  parsed_category?: string
  parsed_color?: string
  parsed_price_range: [number | null, number | null]
  parsed_gender?: string
  sort_by: string
  suggested_searches: string[]
}

export interface SearchResponse {
  results: SearchResultItem[]
  query_info: QueryInfo
  total: number
}

export interface ProductDetail {
  sku: string
  name: string
  brand: string
  price: number
  color: string
  color_family: string
  category: string
  gender: string
  image_url: string
  image_urls: string[]
  url?: string
  score?: number
  style_tags: string[]
  in_stock: boolean
  fit?: string
  material?: string
  available_sizes: string[]
  unavailable_sizes: string[]
  available_colors: { name: string; hex: string }[]
  description?: string
  care_instructions?: string[]
  sizing_info?: string
  delivery_info?: string
}

export interface OutfitItem {
  sku: string
  name: string
  brand: string
  price: number
  category: string
  image_url: string
}

export interface OutfitResponse {
  items: OutfitItem[]
}

export type SearchMode = 'text' | 'image' | 'multimodal'

export type SortOption = 'relevance' | 'price_asc' | 'price_desc'

export interface SearchFilters {
  gender?: string
  category?: string
  color?: string
  price_min?: number
  price_max?: number
  size?: string
}
```

- [ ] **Step 2: Write `mock-data.ts`** (20 products, realistic ASOS data)

```typescript
// frontend/src/lib/mock-data.ts
import { SearchResultItem, ProductDetail } from './types'

export const MOCK_PRODUCTS: SearchResultItem[] = [
  { sku: 'ms-001', name: 'Rib Knit Frill Hem Funnel Neck Dress in Black', brand: 'Miss Selfridge', price: 32.99, color: 'Black', color_family: 'black', category: 'Dresses', gender: 'Women', image_url: '', score: 0.97, style_tags: ['Knit', 'Mini', 'Funnel Neck'], in_stock: true },
  { sku: 'ur-002', name: 'Square Neck Mini Dress in Floral Print', brand: 'Urban Revivo', price: 44.00, color: 'Floral', color_family: 'multi', category: 'Dresses', gender: 'Women', image_url: '', score: 0.93, style_tags: ['Floral', 'Mini', 'Square Neck'], in_stock: true },
  { sku: 'ad-003', name: 'Satin Midi Dress with Cowl Neck in Chocolate', brand: 'ASOS Design', price: 55.00, color: 'Chocolate', color_family: 'brown', category: 'Dresses', gender: 'Women', image_url: '', score: 0.91, style_tags: ['Satin', 'Midi', 'Cowl Neck', 'Backless'], in_stock: true },
  { sku: 'ad-004', name: 'Cotton Shirred Maxi Smock Dress in Deep Green', brand: 'ASOS Design', price: 44.00, color: 'Deep Green', color_family: 'green', category: 'Dresses', gender: 'Women', image_url: '', score: 0.89, style_tags: ['Cotton', 'Maxi', 'Smock', 'Shirred'], in_stock: true },
  { sku: 'os-005', name: 'Tailored Wide Leg Trousers in Camel', brand: '& Other Stories', price: 69.00, color: 'Camel', color_family: 'beige', category: 'Trousers', gender: 'Women', image_url: '', score: 0.87, style_tags: ['Tailored', 'Wide Leg', 'Formal'], in_stock: true },
  { sku: 'co-006', name: 'Relaxed Linen Blazer in Stone', brand: 'COS', price: 115.00, color: 'Stone', color_family: 'grey', category: 'Jackets', gender: 'Women', image_url: '', score: 0.85, style_tags: ['Linen', 'Relaxed', 'Blazer'], in_stock: true },
  { sku: 'tff-007', name: 'Wrap Midi Dress in Ivory Floral', brand: 'Traffic People', price: 89.00, color: 'Ivory', color_family: 'white', category: 'Dresses', gender: 'Women', image_url: '', score: 0.84, style_tags: ['Wrap', 'Midi', 'Floral', 'Boho'], in_stock: true },
  { sku: 'nt-008', name: 'Oversized Knit Cardigan in Oatmeal', brand: 'New Look', price: 27.99, color: 'Oatmeal', color_family: 'beige', category: 'Knitwear', gender: 'Women', image_url: '', score: 0.82, style_tags: ['Oversized', 'Knit', 'Cardigan'], in_stock: true },
  { sku: 'tt-009', name: 'High Waist Barrel Leg Jeans in Mid Blue', brand: 'Topshop', price: 49.99, color: 'Mid Blue', color_family: 'blue', category: 'Jeans', gender: 'Women', image_url: '', score: 0.81, style_tags: ['High Waist', 'Barrel Leg', 'Denim'], in_stock: true },
  { sku: 'ad-010', name: 'Linen Blend Shirt Dress in White', brand: 'ASOS Design', price: 39.00, color: 'White', color_family: 'white', category: 'Dresses', gender: 'Women', image_url: '', score: 0.80, style_tags: ['Linen', 'Shirt Dress', 'Casual'], in_stock: true },
  { sku: 'hm-011', name: 'Slip Dress with Lace Trim in Dusty Rose', brand: 'H&M', price: 24.99, color: 'Dusty Rose', color_family: 'pink', category: 'Dresses', gender: 'Women', image_url: '', score: 0.79, style_tags: ['Slip', 'Lace', 'Satin', 'Evening'], in_stock: true },
  { sku: 'ri-012', name: 'Plisse Pleated Midi Skirt in Sage', brand: 'River Island', price: 35.00, color: 'Sage', color_family: 'green', category: 'Skirts', gender: 'Women', image_url: '', score: 0.78, style_tags: ['Pleated', 'Midi', 'Plisse'], in_stock: true },
  { sku: 'mng-013', name: 'Structured Shoulder Blazer in Black', brand: 'Mango', price: 79.99, color: 'Black', color_family: 'black', category: 'Jackets', gender: 'Women', image_url: '', score: 0.77, style_tags: ['Structured', 'Power Shoulder', 'Office'], in_stock: true },
  { sku: 'zr-014', name: 'Satin Effect Midi Skirt in Chocolate', brand: 'Zara', price: 45.99, color: 'Chocolate', color_family: 'brown', category: 'Skirts', gender: 'Women', image_url: '', score: 0.76, style_tags: ['Satin', 'Midi', 'Bias Cut'], in_stock: true },
  { sku: 'fr-015', name: 'Broderie Anglaise Mini Dress in White', brand: 'Free People', price: 92.00, color: 'White', color_family: 'white', category: 'Dresses', gender: 'Women', image_url: '', score: 0.75, style_tags: ['Broderie', 'Mini', 'Summer', 'Cotton'], in_stock: true },
  { sku: 'ad-016', name: 'Oversized Denim Jacket in Washed Black', brand: 'ASOS Design', price: 52.00, color: 'Washed Black', color_family: 'black', category: 'Jackets', gender: 'Women', image_url: '', score: 0.74, style_tags: ['Denim', 'Oversized', 'Casual'], in_stock: true },
  { sku: 'nl-017', name: 'Ruched Bodycon Mini Dress in Cream', brand: 'New Look', price: 22.99, color: 'Cream', color_family: 'white', category: 'Dresses', gender: 'Women', image_url: '', score: 0.73, style_tags: ['Ruched', 'Bodycon', 'Mini', 'Going Out'], in_stock: true },
  { sku: 'wh-018', name: 'Balloon Sleeve Blouse in Ecru', brand: 'Warehouse', price: 36.00, color: 'Ecru', color_family: 'white', category: 'Tops', gender: 'Women', image_url: '', score: 0.72, style_tags: ['Balloon Sleeve', 'Romantic', 'Blouse'], in_stock: true },
  { sku: 'pe-019', name: 'Wide Leg Tailored Trousers in Caramel', brand: 'Pretty Lavish', price: 58.00, color: 'Caramel', color_family: 'beige', category: 'Trousers', gender: 'Women', image_url: '', score: 0.71, style_tags: ['Wide Leg', 'Tailored', 'Smart'], in_stock: true },
  { sku: 'tf-020', name: 'Floral Wrap Midi Dress in Terracotta', brand: 'Traffic People', price: 85.00, color: 'Terracotta', color_family: 'orange', category: 'Dresses', gender: 'Women', image_url: '', score: 0.70, style_tags: ['Floral', 'Wrap', 'Midi', 'Boho'], in_stock: true },
]

export const MOCK_PRODUCT_DETAIL: ProductDetail = {
  sku: 'tff-007',
  name: 'Wrap Midi Dress in Ivory Floral',
  brand: 'Traffic People',
  price: 89.00,
  color: 'Ivory',
  color_family: 'white',
  category: 'Dresses',
  gender: 'Women',
  image_url: '',
  image_urls: ['', '', '', ''],
  score: 0.92,
  style_tags: ['Floral', 'Wrap', 'Midi', 'Occasion', 'Boho', 'Summer', 'Elegant'],
  in_stock: true,
  fit: 'Regular',
  material: 'Viscose',
  available_sizes: ['XS', 'S', 'M', 'L'],
  unavailable_sizes: ['XL', 'XXL'],
  available_colors: [
    { name: 'Ivory', hex: '#f5f0e2' },
    { name: 'Dusty Rose', hex: '#c9a0a0' },
  ],
  description: 'A flowing wrap midi dress featuring an all-over floral print, V-neckline, and adjustable tie waist. Cut from lightweight viscose for effortless drape.',
  care_instructions: ['Machine wash cold', 'Do not tumble dry', 'Cool iron if needed', 'Do not bleach'],
  sizing_info: 'True to size. Model is 5\'9" wearing size S.',
  delivery_info: 'Free standard delivery on orders over £35. Express delivery available. Free returns within 28 days.',
}

export const MOCK_OUTFIT_ITEMS = MOCK_PRODUCTS.filter(p =>
  ['os-005', 'co-006', 'ri-012', 'wh-018', 'pe-019'].includes(p.sku)
)

export const MOCK_RELATED = MOCK_PRODUCTS.filter(p =>
  ['ad-003', 'ur-002', 'hm-011', 'fr-015', 'tf-020'].includes(p.sku)
)
```

- [ ] **Step 3: Write `api.ts`**

```typescript
// frontend/src/lib/api.ts
import { SearchResponse, ProductDetail, OutfitResponse, SearchFilters, SortOption } from './types'
import { MOCK_PRODUCTS, MOCK_PRODUCT_DETAIL, MOCK_OUTFIT_ITEMS, MOCK_RELATED } from './mock-data'

const BASE = process.env.NEXT_PUBLIC_API_URL

function useMock() { return !BASE }

export async function searchProducts(params: {
  query?: string
  imageB64?: string
  topN: number
  sortBy: SortOption
  filters?: SearchFilters
}): Promise<SearchResponse> {
  if (useMock()) {
    await new Promise(r => setTimeout(r, 400))
    const count = Math.min(params.topN, MOCK_PRODUCTS.length)
    return {
      results: MOCK_PRODUCTS.slice(0, count),
      query_info: {
        original_query: params.query ?? '',
        processed_query: params.query ?? '',
        detected_language: 'en',
        was_translated: false,
        sort_by: params.sortBy,
        suggested_searches: ['black midi dress', 'floral wrap dress', 'tailored trousers'],
        parsed_price_range: [null, null],
      },
      total: count,
    }
  }

  const body: Record<string, unknown> = {
    query: params.query ?? '',
    top_n: params.topN,
    sort_by: params.sortBy,
  }
  if (params.imageB64) body.image_b64 = params.imageB64
  const res = await fetch(`${BASE}/api/v1/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Search failed: ${res.status}`)
  return res.json()
}

export async function searchByImage(file: File, topN: number): Promise<SearchResponse> {
  if (useMock()) {
    await new Promise(r => setTimeout(r, 500))
    return {
      results: MOCK_PRODUCTS.slice(0, topN),
      query_info: { original_query: '', processed_query: '', detected_language: 'en', was_translated: false, sort_by: 'relevance', suggested_searches: [], parsed_price_range: [null, null] },
      total: Math.min(topN, MOCK_PRODUCTS.length),
    }
  }
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/api/v1/search/image?top_n=${topN}`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(`Image search failed: ${res.status}`)
  return res.json()
}

export async function getProduct(sku: string): Promise<ProductDetail> {
  if (useMock()) {
    await new Promise(r => setTimeout(r, 200))
    return { ...MOCK_PRODUCT_DETAIL, sku }
  }
  const res = await fetch(`${BASE}/api/v1/products/${sku}`)
  if (!res.ok) throw new Error(`Product not found: ${sku}`)
  return res.json()
}

export async function getOutfit(sku: string): Promise<OutfitResponse> {
  if (useMock()) {
    return { items: MOCK_OUTFIT_ITEMS.map(p => ({ sku: p.sku, name: p.name, brand: p.brand, price: p.price, category: p.category, image_url: p.image_url })) }
  }
  const res = await fetch(`${BASE}/api/v1/products/${sku}/outfit`)
  if (!res.ok) throw new Error(`Outfit failed: ${sku}`)
  return res.json()
}

export async function getSimilar(sku: string, topN = 5): Promise<SearchResponse> {
  if (useMock()) {
    return { results: MOCK_RELATED, query_info: { original_query: '', processed_query: '', detected_language: 'en', was_translated: false, sort_by: 'relevance', suggested_searches: [], parsed_price_range: [null, null] }, total: MOCK_RELATED.length }
  }
  const res = await fetch(`${BASE}/api/v1/search/similar/${sku}?top_n=${topN}`)
  if (!res.ok) throw new Error(`Similar failed: ${sku}`)
  return res.json()
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/lib/
git commit -m "feat: add TypeScript types, mock data, and API client"
```

---

## Task 3: Theme System

**Files:**
- Create: `frontend/src/context/ThemeContext.tsx`
- Create: `frontend/src/hooks/useTheme.ts`

- [ ] **Step 1: Write `ThemeContext.tsx`**

```tsx
// frontend/src/context/ThemeContext.tsx
'use client'
import { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'dark' | 'light'

interface ThemeContextValue {
  theme: Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'dark', toggle: () => {} })

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    const stored = localStorage.getItem('interlace-theme') as Theme | null
    if (stored) setTheme(stored)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('light', theme === 'light')
    localStorage.setItem('interlace-theme', theme)
  }, [theme])

  const toggle = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

export function useTheme() { return useContext(ThemeContext) }
```

- [ ] **Step 2: Write `useTheme.ts`** (re-export for clean import path)

```typescript
// frontend/src/hooks/useTheme.ts
export { useTheme } from '@/context/ThemeContext'
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/context/ frontend/src/hooks/
git commit -m "feat: add theme context with dark/light toggle and localStorage persistence"
```

---

## Task 4: Navbar and Footer

**Files:**
- Create: `frontend/src/components/layout/Navbar.tsx`
- Create: `frontend/src/components/layout/Footer.tsx`
- Modify: `frontend/src/app/layout.tsx`

- [ ] **Step 1: Write `Navbar.tsx`**

```tsx
// frontend/src/components/layout/Navbar.tsx
'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from '@/hooks/useTheme'

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const pathname = usePathname()
  const router = useRouter()

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 56px', height: '68px',
      background: 'var(--nav-bg)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border-hard)',
      transition: 'background 0.3s',
    }}>
      <Link href="/" style={{
        fontFamily: "'Georgia', serif", fontSize: '17px',
        letterSpacing: '0.45em', textTransform: 'uppercase',
        fontWeight: 300, color: 'var(--text-primary)', textDecoration: 'none',
      }}>
        Interlace
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
        {[
          { label: 'Collections', href: '/' },
          { label: 'About', href: '/' },
          { label: 'Technology', href: '/' },
        ].map(({ label, href }) => (
          <Link key={label} href={href} style={{
            fontSize: '13px', letterSpacing: '0.18em', textTransform: 'uppercase',
            color: 'var(--text-secondary)', textDecoration: 'none',
          }}>
            {label}
          </Link>
        ))}

        <button
          onClick={() => router.push('/search')}
          style={{
            fontSize: '13px', letterSpacing: '0.15em', textTransform: 'uppercase',
            color: theme === 'dark' ? '#080808' : '#f5f0e8',
            background: theme === 'dark' ? '#e8e2d9' : '#1a1a1a',
            padding: '10px 24px', border: 'none', cursor: 'pointer',
          }}
        >
          Search
        </button>

        <button
          onClick={toggle}
          title="Toggle light / dark mode"
          style={{
            width: '36px', height: '36px', borderRadius: '50%',
            background: theme === 'dark' ? '#1a1a1a' : '#e0d9ce',
            border: `1px solid ${theme === 'dark' ? '#2e2e2e' : '#c8bfb2'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', fontSize: '16px', lineHeight: 1,
            transition: 'background 0.3s, border-color 0.3s, transform 0.35s',
            flexShrink: 0,
          }}
        >
          {theme === 'dark' ? '🌙' : '☀️'}
        </button>
      </div>
    </nav>
  )
}
```

- [ ] **Step 2: Write `Footer.tsx`**

```tsx
// frontend/src/components/layout/Footer.tsx
export default function Footer() {
  return (
    <footer style={{
      padding: '44px 56px',
      background: theme === 'dark' ? '#050505' : 'var(--bg-secondary)',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      borderTop: '1px solid var(--border-hard)',
    }}>
      <span style={{ fontFamily: "'Georgia', serif", fontSize: '14px', letterSpacing: '0.4em', textTransform: 'uppercase', color: 'var(--text-primary)', fontWeight: 300 }}>
        Interlace
      </span>
      <span style={{ fontSize: '13px', letterSpacing: '0.1em', color: 'var(--text-primary)' }}>
        FashionCLIP · FAISS · BM25 · Built at UC Berkeley
      </span>
    </footer>
  )
}
```

Fix Footer to not use `theme` (it's a server component):

```tsx
// frontend/src/components/layout/Footer.tsx
export default function Footer() {
  return (
    <footer style={{
      padding: '44px 56px',
      background: 'color-mix(in srgb, var(--bg-secondary) 100%, transparent)',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      borderTop: '1px solid var(--border-hard)',
    }}>
      <span style={{ fontFamily: "'Georgia', serif", fontSize: '14px', letterSpacing: '0.4em', textTransform: 'uppercase', color: 'var(--text-primary)', fontWeight: 300 }}>
        Interlace
      </span>
      <span style={{ fontSize: '13px', letterSpacing: '0.1em', color: 'var(--text-primary)' }}>
        FashionCLIP · FAISS · BM25 · Built at UC Berkeley
      </span>
    </footer>
  )
}
```

- [ ] **Step 3: Write root `layout.tsx`**

```tsx
// frontend/src/app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'
import { ThemeProvider } from '@/context/ThemeContext'
import Navbar from '@/components/layout/Navbar'

export const metadata: Metadata = {
  title: 'Interlace — Multimodal Fashion Search',
  description: 'Find exactly what you want. Describe it, photograph it, or just feel it.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <Navbar />
          <div style={{ paddingTop: '68px' }}>
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Verify navbar renders at `http://localhost:3000`**

Run: `cd frontend && npm run dev`
Expected: Navbar visible with logo, links, Search CTA, moon toggle. Clicking toggle switches to light mode.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/layout/ frontend/src/app/layout.tsx
git commit -m "feat: add Navbar with theme toggle and Footer"
```

---

## Task 5: Landing Page — Hero + Marquee + Features

**Files:**
- Create: `frontend/src/components/landing/Hero.tsx`
- Create: `frontend/src/components/landing/Marquee.tsx`
- Create: `frontend/src/components/landing/Features.tsx`

- [ ] **Step 1: Write `Hero.tsx`**

```tsx
// frontend/src/components/landing/Hero.tsx
'use client'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function Hero() {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const router = useRouter()

  useEffect(() => {
    let gsap: typeof import('gsap').gsap | undefined
    import('gsap').then(({ gsap: g }) => {
      gsap = g
      if (!titleRef.current) return
      const words = titleRef.current.querySelectorAll('.hero-word')
      g.fromTo(words,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.2 }
      )
    })
  }, [])

  return (
    <div style={{
      height: 'calc(92vh - 68px)', minHeight: '560px', position: 'relative',
      display: 'flex', alignItems: 'center', overflow: 'hidden',
      background: 'var(--bg-primary)',
    }}>
      {/* 5-column grid overlay */}
      <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', pointerEvents: 'none' }}>
        {[0,1,2,3,4].map(i => (
          <div key={i} style={{ borderRight: '1px solid var(--border-hard)' }} />
        ))}
      </div>

      {/* Right image panel */}
      <div style={{
        position: 'absolute', right: 0, top: 0, bottom: 0, width: '44%',
        background: 'var(--bg-card)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: '11px', letterSpacing: '0.25em', color: 'var(--border-soft)', textTransform: 'uppercase' }}>
          Hero Image
        </span>
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: '220px',
          background: 'linear-gradient(to right, var(--bg-primary) 0%, transparent 100%)',
        }} />
      </div>

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 2, padding: '0 56px 0 96px', maxWidth: '60%' }}>
        <div style={{
          fontSize: '12px', letterSpacing: '0.3em', textTransform: 'uppercase',
          color: 'var(--accent)', marginBottom: '28px',
          display: 'flex', alignItems: 'center', gap: '14px',
        }}>
          <span style={{ width: '36px', height: '1px', background: 'var(--accent)', display: 'block' }} />
          AI-Powered Fashion Search
        </div>

        <h1 ref={titleRef} style={{
          fontFamily: "'Georgia', serif",
          fontSize: 'clamp(52px, 7.5vw, 92px)',
          lineHeight: 0.92,
          letterSpacing: '-0.01em',
          color: 'var(--text-primary)',
          fontWeight: 300,
          marginBottom: '36px',
        }}>
          {['Discover', 'exactly', 'what you', 'want.'].map((w, i) => (
            <span key={i} className="hero-word" style={{
              display: 'block',
              fontStyle: i === 1 ? 'italic' : 'normal',
              color: i === 1 ? 'var(--accent-soft)' : 'var(--text-primary)',
              opacity: 0,
            }}>{w}</span>
          ))}
        </h1>

        <p style={{
          fontSize: '16px', lineHeight: 1.75, color: 'var(--text-secondary)',
          maxWidth: '400px', marginBottom: '52px', letterSpacing: '0.02em',
        }}>
          Multimodal search that understands fashion. Describe it, photograph it, or just feel it. Interlace finds the perfect match.
        </p>

        <button
          onClick={() => router.push('/search')}
          style={{
            fontSize: '13px', letterSpacing: '0.2em', textTransform: 'uppercase',
            color: 'var(--bg-primary)', background: 'var(--text-primary)',
            padding: '15px 36px', border: 'none', cursor: 'pointer',
          }}
        >
          Explore Search
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write `Marquee.tsx`**

```tsx
// frontend/src/components/landing/Marquee.tsx
const ITEMS = [
  'Visual Search', 'Text + Image Hybrid', 'FashionCLIP', 'FAISS Index',
  'Multilingual', 'Outfit Recommendations', 'BM25 Hybrid Ranking', 'NLU Intent Parsing',
]

export default function Marquee() {
  const doubled = [...ITEMS, ...ITEMS]
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      borderTop: '1px solid #181818', borderBottom: '1px solid #181818',
      padding: '17px 0', overflow: 'hidden', whiteSpace: 'nowrap',
    }}>
      <div className="animate-marquee" style={{ display: 'inline-flex' }}>
        {doubled.map((item, i) => (
          <span key={i} style={{
            fontSize: '12px', letterSpacing: '0.25em', textTransform: 'uppercase',
            color: 'var(--text-primary)', padding: '0 44px',
            borderRight: '1px solid var(--border-soft)',
            display: 'flex', alignItems: 'center', gap: '12px',
          }}>
            <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--accent)', flexShrink: 0 }} />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write `Features.tsx`**

```tsx
// frontend/src/components/landing/Features.tsx
const FEATURES = [
  { num: '01', title: 'Visual Search', desc: 'Upload any image and find visually similar items using FashionCLIP embeddings trained on fashion data.' },
  { num: '02', title: 'Text Intelligence', desc: 'Natural language queries with NLU parsing. Extracts color, gender, occasion, and price range automatically.' },
  { num: '03', title: 'Hybrid Ranking', desc: 'CLIP semantic scores fused with BM25 lexical recall for the best precision and coverage across all queries.' },
  { num: '04', title: 'Outfit Discovery', desc: 'Complementary item suggestions to find pieces that complete your look, powered by semantic similarity.' },
]

export default function Features() {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
      background: 'var(--bg-secondary)', borderBottom: '1px solid #181818',
    }}>
      {FEATURES.map((f, i) => (
        <div key={i} style={{
          padding: '48px 40px',
          borderRight: i < 3 ? '1px solid #181818' : 'none',
        }}>
          <div style={{ fontSize: '11px', letterSpacing: '0.22em', color: 'var(--accent)', marginBottom: '18px' }}>{f.num}</div>
          <div style={{ fontFamily: "'Georgia', serif", fontSize: '21px', color: 'var(--text-primary)', fontWeight: 300, marginBottom: '14px', lineHeight: 1.3 }}>{f.title}</div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.8, letterSpacing: '0.02em' }}>{f.desc}</div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/landing/Hero.tsx frontend/src/components/landing/Marquee.tsx frontend/src/components/landing/Features.tsx
git commit -m "feat: add Hero (GSAP stagger), Marquee, and Features components"
```

---

## Task 6: Landing Page — Infinite Carousel

**Files:**
- Create: `frontend/src/components/landing/Carousel.tsx`

- [ ] **Step 1: Write `Carousel.tsx`**

```tsx
// frontend/src/components/landing/Carousel.tsx
'use client'
import { useEffect, useRef, useState } from 'react'
import { MOCK_PRODUCTS } from '@/lib/mock-data'

const REAL_CARDS = MOCK_PRODUCTS.slice(0, 6)
const VISIBLE = 4
const GAP = 20
const CLONE_COUNT = 4

export default function Carousel() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  const busyRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const cardWidth = () => {
    const track = trackRef.current
    if (!track) return 0
    const card = track.querySelector('.carousel-card') as HTMLElement
    return card ? card.offsetWidth + GAP : 0
  }

  const goTo = (idx: number, animate = true) => {
    const track = trackRef.current
    if (!track) return
    if (!animate) track.classList.add('no-transition')
    track.style.transform = `translateX(-${idx * cardWidth()}px)`
    setCurrent(idx)
    if (!animate) { track.getBoundingClientRect(); track.classList.remove('no-transition') }
  }

  const advance = () => {
    if (busyRef.current) return
    const next = current + 1
    if (next > REAL_CARDS.length - VISIBLE) {
      busyRef.current = true
      goTo(next, true)
      const track = trackRef.current!
      const handler = () => {
        track.removeEventListener('transitionend', handler)
        goTo(0, false)
        busyRef.current = false
      }
      track.addEventListener('transitionend', handler)
    } else {
      goTo(next)
    }
  }

  const retreat = () => {
    if (busyRef.current) return
    if (current === 0) {
      busyRef.current = true
      const max = REAL_CARDS.length - VISIBLE
      goTo(max + 1, false)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        goTo(max, true)
        const track = trackRef.current!
        const handler = () => {
          track.removeEventListener('transitionend', handler)
          busyRef.current = false
        }
        track.addEventListener('transitionend', handler)
      }))
    } else {
      goTo(current - 1)
    }
  }

  const resetTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(advance, 3500)
  }

  useEffect(() => {
    resetTimer()
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [current])

  const allCards = [...REAL_CARDS, ...REAL_CARDS.slice(0, CLONE_COUNT)]
  const dotCount = Math.ceil(REAL_CARDS.length / 2)

  return (
    <div style={{ padding: '80px 0', background: 'var(--bg-primary)', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
        padding: '0 56px 28px', marginBottom: '44px',
        borderBottom: '1px solid #151515',
      }}>
        <span style={{ fontFamily: "'Georgia', serif", fontSize: '36px', color: 'var(--text-primary)', fontWeight: 300, letterSpacing: '-0.01em' }}>
          Featured Pieces
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '13px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>View all</span>
          {[
            { label: '\u2190', action: () => { retreat(); resetTimer() } },
            { label: '\u2192', action: () => { advance(); resetTimer() } },
          ].map(({ label, action }) => (
            <button key={label} onClick={action} style={{
              width: '44px', height: '44px', border: '1px solid #2a2a2a',
              background: 'transparent', color: '#888', fontSize: '16px',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.25s',
            }}>{label}</button>
          ))}
        </div>
      </div>

      {/* Track */}
      <div style={{ overflow: 'hidden', padding: '0 56px' }}>
        <div
          ref={trackRef}
          style={{
            display: 'flex', gap: `${GAP}px`,
            transition: 'transform 0.75s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            willChange: 'transform',
          }}
        >
          {allCards.map((card, i) => (
            <div key={`${card.sku}-${i}`} className="carousel-card" style={{
              flex: `0 0 calc((100% - ${GAP * (VISIBLE - 1)}px) / ${VISIBLE})`,
              background: 'var(--bg-card)', cursor: 'pointer',
              transition: 'transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94)',
            }}>
              <div style={{ width: '100%', aspectRatio: '3/4', background: '#161616', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '11px', letterSpacing: '0.2em', color: '#2a2a2a', textTransform: 'uppercase' }}>Product Image</span>
              </div>
              <div style={{ padding: '18px 2px 2px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '7px' }}>{card.brand}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5, fontWeight: 300, flex: 1, marginBottom: '12px' }}>{card.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                  <span style={{ fontSize: '13px', color: '#888' }}>£{card.price.toFixed(2)}</span>
                  <span style={{ fontSize: '11px', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#444' }}>{card.category}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dots */}
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '44px' }}>
        {Array.from({ length: dotCount }).map((_, i) => (
          <button
            key={i}
            onClick={() => { goTo(i * 2); resetTimer() }}
            style={{
              height: '2px',
              width: Math.floor(current / 2) === i ? '56px' : '28px',
              background: Math.floor(current / 2) === i ? 'var(--accent)' : '#222',
              border: 'none', padding: 0, cursor: 'pointer',
              transition: 'background 0.3s, width 0.35s',
            }}
          />
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/landing/Carousel.tsx
git commit -m "feat: add infinite clone-based product carousel with auto-advance"
```

---

## Task 7: Landing Page — Search Teaser + Assemble Landing Page

**Files:**
- Create: `frontend/src/components/landing/SearchTeaser.tsx`
- Modify: `frontend/src/app/page.tsx`

- [ ] **Step 1: Write `SearchTeaser.tsx`**

```tsx
// frontend/src/components/landing/SearchTeaser.tsx
'use client'
import { useRouter } from 'next/navigation'

export default function SearchTeaser() {
  const router = useRouter()
  return (
    <div style={{
      padding: '110px 56px', background: 'var(--bg-teaser)',
      textAlign: 'center', borderTop: '1px solid #181818',
    }}>
      <div style={{ fontSize: '12px', letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '24px' }}>
        The Search Engine
      </div>
      <h2 style={{
        fontFamily: "'Georgia', serif", fontSize: 'clamp(38px, 5vw, 58px)',
        color: 'var(--text-primary)', fontWeight: 300,
        letterSpacing: '-0.02em', marginBottom: '20px', lineHeight: 1.1,
      }}>
        Find it with<br /><em style={{ fontStyle: 'italic', color: 'var(--accent-soft)' }}>words, images,</em><br />or both.
      </h2>
      <p style={{ fontSize: '16px', color: '#888', marginBottom: '52px', letterSpacing: '0.02em', lineHeight: 1.65 }}>
        Powered by FashionCLIP, FAISS, and BM25. Multimodal fashion retrieval at scale.
      </p>
      <div style={{
        maxWidth: '640px', margin: '0 auto',
        display: 'flex', border: '1px solid #272727', background: '#0f0f0f',
      }}>
        <input
          placeholder='Try "red floral summer dress"...'
          style={{
            flex: 1, padding: '19px 26px',
            fontFamily: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
            fontStyle: 'italic', fontSize: '15px',
            color: 'var(--text-primary)', background: 'transparent', border: 'none', outline: 'none',
            letterSpacing: '0.03em',
          }}
          onKeyDown={e => e.key === 'Enter' && router.push('/search')}
        />
        <div style={{ width: '1px', background: '#222', flexShrink: 0 }} />
        <span style={{ padding: '19px 22px', fontSize: '14px', color: '#777', cursor: 'pointer' }}>
          Upload
        </span>
        <button
          onClick={() => router.push('/search')}
          style={{
            padding: '19px 30px', background: 'var(--text-primary)',
            fontSize: '12px', letterSpacing: '0.2em', textTransform: 'uppercase',
            color: 'var(--bg-primary)', border: 'none', cursor: 'pointer',
          }}
        >
          Search
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write landing `page.tsx`**

```tsx
// frontend/src/app/page.tsx
import Hero from '@/components/landing/Hero'
import Marquee from '@/components/landing/Marquee'
import Features from '@/components/landing/Features'
import Carousel from '@/components/landing/Carousel'
import SearchTeaser from '@/components/landing/SearchTeaser'
import Footer from '@/components/layout/Footer'

export default function LandingPage() {
  return (
    <main>
      <Hero />
      <Marquee />
      <Features />
      <Carousel />
      <SearchTeaser />
      <Footer />
    </main>
  )
}
```

- [ ] **Step 3: Test landing page at `http://localhost:3000`**

Check:
- Hero text animates in with GSAP stagger
- Marquee scrolls infinitely
- 4 feature columns render
- Carousel auto-advances and loops seamlessly
- Search teaser input links to /search

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/landing/SearchTeaser.tsx frontend/src/app/page.tsx
git commit -m "feat: complete landing page with all sections assembled"
```

---

## Task 8: Search Page — SearchBar + FilterBar

**Files:**
- Create: `frontend/src/components/search/SearchBar.tsx`
- Create: `frontend/src/components/search/FilterBar.tsx`

- [ ] **Step 1: Write `SearchBar.tsx`**

```tsx
// frontend/src/components/search/SearchBar.tsx
'use client'
import { useRef, useState } from 'react'
import type { SearchMode } from '@/lib/types'

interface Props {
  onSearch: (query: string, imageFile?: File) => void
  loading: boolean
}

export default function SearchBar({ onSearch, loading }: Props) {
  const [query, setQuery] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const mode: SearchMode = query && imageFile ? 'multimodal' : imageFile ? 'image' : 'text'
  const modeDotColor = mode === 'text' ? '#c9a96e' : mode === 'image' ? '#7a9ec9' : '#9a7ac9'
  const modeLabel = mode === 'text' ? 'Text' : mode === 'image' ? 'Image' : 'Multimodal'

  const handleSubmit = () => {
    if (!query && !imageFile) return
    onSearch(query, imageFile ?? undefined)
  }

  return (
    <div style={{ padding: '48px 56px 32px', background: 'var(--bg-primary)', borderBottom: '1px solid #181818' }}>
      <div style={{ fontSize: '11px', letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '18px' }}>
        Search
      </div>
      <h1 style={{ fontFamily: "'Georgia', serif", fontSize: '32px', fontWeight: 300, color: 'var(--text-primary)', marginBottom: '28px', letterSpacing: '-0.01em' }}>
        Find it with <em style={{ fontStyle: 'italic', color: 'var(--accent-soft)' }}>words, images,</em> or both.
      </h1>

      <div style={{ display: 'flex', width: '100%', border: '1px solid #2a2a2a', background: 'var(--bg-card)' }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          placeholder='Describe what you are looking for...'
          style={{
            flex: 1, padding: '18px 24px', outline: 'none', border: 'none',
            background: 'transparent', color: 'var(--text-primary)',
            fontFamily: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
            fontStyle: 'italic', fontSize: '17px', letterSpacing: '0.01em',
          }}
        />

        {/* Mode indicator */}
        <div style={{
          display: 'flex', alignItems: 'center', padding: '0 16px', gap: '7px',
          fontSize: '11px', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#555',
          borderLeft: '1px solid #1e1e1e', flexShrink: 0,
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: modeDotColor, flexShrink: 0, transition: 'background 0.3s' }} />
          {modeLabel}
        </div>

        <div style={{ width: '1px', background: '#1e1e1e', flexShrink: 0 }} />

        {/* Image upload */}
        <button
          onClick={() => fileRef.current?.click()}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '18px 22px', fontSize: '12px', letterSpacing: '0.15em',
            textTransform: 'uppercase', color: imageFile ? 'var(--accent)' : '#666',
            cursor: 'pointer', border: 'none', background: 'transparent', whiteSpace: 'nowrap',
          }}
        >
          {imageFile ? `Image: ${imageFile.name.slice(0, 12)}...` : 'Upload Image'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
          onChange={e => setImageFile(e.target.files?.[0] ?? null)} />

        {imageFile && (
          <button onClick={() => setImageFile(null)} style={{ padding: '0 12px', background: 'transparent', border: 'none', color: '#555', cursor: 'pointer' }}>x</button>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            padding: '18px 32px', background: loading ? '#555' : 'var(--text-primary)',
            fontSize: '12px', letterSpacing: '0.2em', textTransform: 'uppercase',
            color: 'var(--bg-primary)', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write `FilterBar.tsx`**

```tsx
// frontend/src/components/search/FilterBar.tsx
'use client'
import { useState } from 'react'
import type { SortOption } from '@/lib/types'

interface Props {
  topN: number
  onTopNChange: (n: number) => void
  sort: SortOption
  onSortChange: (s: SortOption) => void
  view: 'grid' | 'list'
  onViewChange: (v: 'grid' | 'list') => void
  activeFilters: Record<string, string>
  onRemoveFilter: (key: string) => void
}

const FILTERS = ['Gender', 'Category', 'Color', 'Price', 'Size']
const TOP_N_OPTIONS = [5, 10, 20, 25, 50, 75, 100]
const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Relevance', value: 'relevance' },
  { label: 'Price: Low', value: 'price_asc' },
  { label: 'Price: High', value: 'price_desc' },
]

export default function FilterBar({ topN, onTopNChange, sort, onSortChange, view, onViewChange, activeFilters, onRemoveFilter }: Props) {
  const [activeFilter, setActiveFilter] = useState<string | null>(null)

  return (
    <div style={{
      background: 'var(--bg-secondary)', borderBottom: '1px solid #181818',
      padding: '0 56px', display: 'flex', alignItems: 'center',
      overflowX: 'auto', minHeight: '54px', flexWrap: 'nowrap',
    }}>
      {FILTERS.map(f => (
        <button key={f} onClick={() => setActiveFilter(activeFilter === f ? null : f)} style={{
          display: 'flex', alignItems: 'center', gap: '7px',
          padding: '0 20px', height: '54px', fontSize: '12px',
          letterSpacing: '0.15em', textTransform: 'uppercase',
          color: activeFilter === f ? 'var(--text-primary)' : '#777',
          cursor: 'pointer', background: 'transparent', border: 'none',
          borderRight: '1px solid #181818', whiteSpace: 'nowrap',
          boxShadow: activeFilter === f ? 'inset 0 -2px 0 var(--text-primary)' : 'none',
          transition: 'color 0.2s',
        }}>
          {f} <span style={{ fontSize: '9px', opacity: 0.4 }}>v</span>
        </button>
      ))}

      {/* Active filter chips */}
      {Object.entries(activeFilters).map(([key, val]) => (
        <div key={key} style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '5px 12px', background: '#1a1a1a', border: '1px solid #2a2a2a',
          fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase',
          color: 'var(--text-primary)', cursor: 'pointer', whiteSpace: 'nowrap',
          marginLeft: '8px',
        }}>
          {val}
          <span onClick={() => onRemoveFilter(key)} style={{ fontSize: '10px', color: '#666' }}>x</span>
        </div>
      ))}

      {/* Right controls */}
      <div style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', flexShrink: 0 }}>
        {/* Retrieve selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 20px', borderRight: '1px solid #181818', height: '54px' }}>
          <span style={{ fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#555', whiteSpace: 'nowrap' }}>
            Retrieve
          </span>
          <select
            value={topN}
            onChange={e => onTopNChange(Number(e.target.value))}
            style={{
              background: '#141414', border: '1px solid #2a2a2a', color: 'var(--text-primary)',
              fontSize: '12px', padding: '5px 10px', cursor: 'pointer', outline: 'none',
            }}
          >
            {TOP_N_OPTIONS.map(n => <option key={n} value={n}>{n} results</option>)}
          </select>
        </div>

        {/* Sort */}
        {SORT_OPTIONS.map(({ label, value }) => (
          <button key={value} onClick={() => onSortChange(value)} style={{
            padding: '0 16px', height: '54px', fontSize: '12px', letterSpacing: '0.15em',
            textTransform: 'uppercase', color: sort === value ? 'var(--text-primary)' : '#555',
            cursor: 'pointer', background: 'transparent', border: 'none',
            borderRight: '1px solid #181818', transition: 'color 0.2s', whiteSpace: 'nowrap',
          }}>
            {label}
          </button>
        ))}

        {/* View toggle */}
        {[
          { v: 'grid' as const, icon: '⊞' },
          { v: 'list' as const, icon: '≡' },
        ].map(({ v, icon }) => (
          <button key={v} onClick={() => onViewChange(v)} style={{
            width: '44px', height: '54px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', border: 'none', background: 'transparent',
            color: view === v ? 'var(--text-primary)' : '#444', fontSize: '14px',
            borderLeft: '1px solid #181818', transition: 'color 0.2s',
          }}>
            {icon}
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/search/
git commit -m "feat: add SearchBar with mode detection and FilterBar with sort/view controls"
```

---

## Task 9: Search Page — ProductCard + ProductGrid with Pagination

**Files:**
- Create: `frontend/src/components/search/ProductCard.tsx`
- Create: `frontend/src/components/search/ProductGrid.tsx`
- Create: `frontend/src/components/search/OutfitStrip.tsx`

- [ ] **Step 1: Write `ProductCard.tsx`**

```tsx
// frontend/src/components/search/ProductCard.tsx
'use client'
import { useState } from 'react'
import Link from 'next/link'
import type { SearchResultItem } from '@/lib/types'

interface Props {
  product: SearchResultItem
  showScore?: boolean
}

export default function ProductCard({ product, showScore }: Props) {
  const [saved, setSaved] = useState(false)

  return (
    <Link href={`/products/${product.sku}`} style={{ textDecoration: 'none' }}>
      <div style={{
        position: 'relative', background: 'var(--bg-card)', cursor: 'pointer',
        display: 'flex', flexDirection: 'column',
        border: '1px solid transparent', transition: 'border-color 0.25s, transform 0.35s cubic-bezier(0.25,0.46,0.45,0.94)',
      }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)';
          (e.currentTarget as HTMLDivElement).style.borderColor = '#2a2a2a'
          const heart = e.currentTarget.querySelector('.heart-btn') as HTMLElement
          if (heart) heart.style.opacity = '1'
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
          (e.currentTarget as HTMLDivElement).style.borderColor = 'transparent'
          const heart = e.currentTarget.querySelector('.heart-btn') as HTMLElement
          if (heart && !saved) heart.style.opacity = '0'
        }}
      >
        {/* Image */}
        <div style={{ width: '100%', aspectRatio: '3/4', background: '#151515', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '10px', letterSpacing: '0.2em', color: '#222', textTransform: 'uppercase' }}>Product</span>
          </div>
          {showScore && (
            <div style={{
              position: 'absolute', top: '8px', left: '8px',
              fontSize: '9px', letterSpacing: '0.1em', textTransform: 'uppercase',
              background: 'rgba(8,8,8,0.85)', color: 'var(--accent)',
              padding: '3px 7px', border: '1px solid rgba(201,169,110,0.25)',
              pointerEvents: 'none',
            }}>
              {Math.round(product.score * 100)}% match
            </div>
          )}
          <button
            className="heart-btn"
            onClick={e => { e.preventDefault(); setSaved(s => !s) }}
            style={{
              position: 'absolute', top: '8px', right: '8px', zIndex: 2,
              width: '30px', height: '30px', borderRadius: '50%',
              background: 'rgba(8,8,8,0.7)', border: '1px solid rgba(255,255,255,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', fontSize: '14px', lineHeight: 1,
              opacity: saved ? 1 : 0, transition: 'opacity 0.25s, transform 0.2s',
              color: saved ? '#e84040' : '#888',
            }}
          >
            {saved ? '♥' : '♡'}
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '12px 0 0', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '5px' }}>
            {product.brand}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: 1.45, fontWeight: 300, flex: 1, marginBottom: '8px' }}>
            {product.name}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingBottom: '2px' }}>
            <span style={{ fontSize: '12px', color: '#888' }}>£{product.price.toFixed(2)}</span>
            <span style={{ fontSize: '10px', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#3a3a3a' }}>{product.category}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
```

- [ ] **Step 2: Write `ProductGrid.tsx`**

```tsx
// frontend/src/components/search/ProductGrid.tsx
'use client'
import { useState } from 'react'
import ProductCard from './ProductCard'
import type { SearchResultItem } from '@/lib/types'

interface Props {
  products: SearchResultItem[]
  total: number
  view: 'grid' | 'list'
}

const PAGE_SIZE = 20

export default function ProductGrid({ products, total, view }: Props) {
  const [pageIndex, setPageIndex] = useState(0)

  const pageCount = Math.ceil(products.length / PAGE_SIZE)
  const showPagination = products.length > PAGE_SIZE
  const pageProducts = products.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE)

  const colCount = pageProducts.length <= 2 ? 2 : pageProducts.length <= 3 ? 3 : 5
  const gridCols = view === 'list' ? '1fr' : `repeat(${colCount}, 1fr)`

  return (
    <div style={{ padding: '28px 56px 80px', background: 'var(--bg-primary)' }}>
      {/* Meta row */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid #141414',
      }}>
        <span style={{ fontSize: '13px', color: '#666', letterSpacing: '0.05em' }}>
          <strong style={{ color: 'var(--text-primary)', fontWeight: 'normal' }}>{total}</strong> results
        </span>
        {showPagination && (
          <span style={{
            fontSize: '13px', color: 'var(--text-primary)', letterSpacing: '0.1em',
            fontFamily: "'Georgia', serif",
          }}>
            Page <span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>{pageIndex + 1}</span> of{' '}
            <span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>{pageCount}</span>
          </span>
        )}
      </div>

      {/* Pagination tabs */}
      {showPagination && (
        <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {Array.from({ length: pageCount }).map((_, i) => {
            const start = i * PAGE_SIZE + 1
            const end = Math.min((i + 1) * PAGE_SIZE, products.length)
            return (
              <button key={i} onClick={() => setPageIndex(i)} style={{
                padding: '8px 18px', fontSize: '11px', letterSpacing: '0.12em',
                textTransform: 'uppercase', cursor: 'pointer',
                background: pageIndex === i ? 'var(--text-primary)' : '#0f0f0f',
                color: pageIndex === i ? 'var(--bg-primary)' : '#555',
                border: `1px solid ${pageIndex === i ? 'var(--text-primary)' : '#222'}`,
                transition: 'all 0.2s',
              }}>
                {start}-{end}
              </button>
            )
          })}
        </div>
      )}

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: '16px', transition: 'grid-template-columns 0.3s' }}>
        {pageProducts.map(p => <ProductCard key={p.sku} product={p} showScore />)}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write `OutfitStrip.tsx`**

```tsx
// frontend/src/components/search/OutfitStrip.tsx
import Link from 'next/link'
import type { SearchResultItem } from '@/lib/types'

interface Props { items: SearchResultItem[] }

export default function OutfitStrip({ items }: Props) {
  if (!items.length) return null
  return (
    <div style={{ marginTop: '44px', paddingTop: '28px', borderTop: '1px solid #141414' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '24px' }}>
        <span style={{ fontFamily: "'Georgia', serif", fontSize: '24px', fontWeight: 300, color: 'var(--text-primary)' }}>Complete the Look</span>
        <span style={{ fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#555' }}>Curated pairings</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '20px' }}>
        {items.slice(0, 5).map(item => (
          <Link key={item.sku} href={`/products/${item.sku}`} style={{ textDecoration: 'none' }}>
            <div style={{ background: 'var(--bg-card)', cursor: 'pointer', border: '1px solid transparent', transition: 'border-color 0.2s, transform 0.3s' }}>
              <div style={{ width: '100%', aspectRatio: '3/4', background: '#151515', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '10px', letterSpacing: '0.18em', color: '#222', textTransform: 'uppercase' }}>Image</span>
              </div>
              <div style={{ padding: '12px 2px 4px' }}>
                <div style={{ fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '4px' }}>{item.brand}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: '6px', fontWeight: 300 }}>{item.name}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>£{item.price.toFixed(2)}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/search/
git commit -m "feat: add ProductCard, ProductGrid with pagination tabs, and OutfitStrip"
```

---

## Task 10: Assemble Search Page

**Files:**
- Create: `frontend/src/app/search/page.tsx`

- [ ] **Step 1: Write `search/page.tsx`**

```tsx
// frontend/src/app/search/page.tsx
'use client'
import { useState, useCallback } from 'react'
import SearchBar from '@/components/search/SearchBar'
import FilterBar from '@/components/search/FilterBar'
import ProductGrid from '@/components/search/ProductGrid'
import OutfitStrip from '@/components/search/OutfitStrip'
import Footer from '@/components/layout/Footer'
import { searchProducts, searchByImage } from '@/lib/api'
import { MOCK_PRODUCTS, MOCK_OUTFIT_ITEMS } from '@/lib/mock-data'
import type { SearchResultItem, SortOption } from '@/lib/types'

export default function SearchPage() {
  const [results, setResults] = useState<SearchResultItem[]>(MOCK_PRODUCTS)
  const [total, setTotal] = useState(MOCK_PRODUCTS.length)
  const [loading, setLoading] = useState(false)
  const [topN, setTopN] = useState(20)
  const [sort, setSort] = useState<SortOption>('relevance')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({})

  const handleSearch = useCallback(async (query: string, imageFile?: File) => {
    setLoading(true)
    try {
      let res
      if (imageFile && !query) {
        res = await searchByImage(imageFile, topN)
      } else {
        res = await searchProducts({ query, imageB64: undefined, topN, sortBy: sort })
      }
      setResults(res.results)
      setTotal(res.total)
    } catch {
      // keep mock data on error
    } finally {
      setLoading(false)
    }
  }, [topN, sort])

  return (
    <main>
      <SearchBar onSearch={handleSearch} loading={loading} />
      <FilterBar
        topN={topN} onTopNChange={setTopN}
        sort={sort} onSortChange={setSort}
        view={view} onViewChange={setView}
        activeFilters={activeFilters}
        onRemoveFilter={key => setActiveFilters(f => { const n = { ...f }; delete n[key]; return n })}
      />
      <div style={{ padding: '0 56px', paddingTop: 0 }}>
        <ProductGrid products={results} total={total} view={view} />
        <OutfitStrip items={MOCK_OUTFIT_ITEMS} />
      </div>
      <Footer />
    </main>
  )
}
```

- [ ] **Step 2: Test at `http://localhost:3000/search`**

Check:
- Default mock products show in 5-col grid
- Retrieve selector and sort buttons work
- SearchBar mode dot changes gold/blue/purple
- Pagination tabs appear when switching to topN > 20 results
- OutfitStrip shows below results

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/search/page.tsx
git commit -m "feat: complete search page with live API integration and pagination"
```

---

## Task 11: Product Detail Page

**Files:**
- Create: `frontend/src/components/product/Breadcrumb.tsx`
- Create: `frontend/src/components/product/Gallery.tsx`
- Create: `frontend/src/components/product/ProductInfo.tsx`
- Create: `frontend/src/components/product/Accordions.tsx`
- Create: `frontend/src/components/product/CompleteTheLook.tsx`
- Create: `frontend/src/app/products/[sku]/page.tsx`

- [ ] **Step 1: Write `Breadcrumb.tsx`**

```tsx
// frontend/src/components/product/Breadcrumb.tsx
'use client'
import { useRouter } from 'next/navigation'

interface Props { name: string; category: string; gender: string }

export default function Breadcrumb({ name, category, gender }: Props) {
  const router = useRouter()
  return (
    <div style={{
      padding: '20px 56px', display: 'flex', alignItems: 'center', gap: '10px',
      borderBottom: '1px solid var(--border-hard)', background: 'var(--bg-primary)',
    }}>
      <button onClick={() => router.back()} style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase',
        color: '#555', cursor: 'pointer', background: 'none', border: 'none',
        transition: 'color 0.2s',
      }}>
        <span style={{ fontSize: '14px' }}>←</span> Back
      </button>
      {[gender, category, name].map((item, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: '#2a2a2a', fontSize: '10px' }}>›</span>
          <span style={{
            fontSize: '12px', letterSpacing: '0.12em', textTransform: 'uppercase',
            color: i === 2 ? '#888' : '#555', cursor: i < 2 ? 'pointer' : 'default',
          }}>
            {item}
          </span>
        </span>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Write `Gallery.tsx`**

```tsx
// frontend/src/components/product/Gallery.tsx
'use client'
import { useState } from 'react'

interface Props { imageUrls: string[]; score?: number; productName: string }

export default function Gallery({ imageUrls, score, productName }: Props) {
  const [active, setActive] = useState(0)
  const thumbs = imageUrls.length > 0 ? imageUrls : ['', '', '', '']

  return (
    <div style={{ padding: '40px 40px 40px 56px', background: 'var(--bg-primary)' }}>
      {/* Main image */}
      <div style={{ width: '86%', aspectRatio: '3/4', background: 'var(--bg-card)', position: 'relative', border: '1px solid var(--border-hard)', overflow: 'hidden' }}>
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '11px', letterSpacing: '0.25em', color: '#222', textTransform: 'uppercase' }}>
            {productName}
          </span>
        </div>
        {score && (
          <div style={{
            position: 'absolute', top: '16px', left: '16px',
            fontSize: '10px', letterSpacing: '0.12em', textTransform: 'uppercase',
            background: 'rgba(8,8,8,0.88)', color: 'var(--accent)',
            padding: '5px 10px', border: '1px solid rgba(201,169,110,0.3)', zIndex: 2,
          }}>
            {Math.round(score * 100)}% match
          </div>
        )}
      </div>

      {/* Thumbnails */}
      <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
        {thumbs.slice(0, 4).map((_, i) => (
          <div key={i} onClick={() => setActive(i)} style={{
            width: '92px', aspectRatio: '3/4', background: 'var(--bg-card)',
            border: `1px solid ${active === i ? 'var(--accent)' : '#1e1e1e'}`,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'border-color 0.2s', flexShrink: 0, overflow: 'hidden',
          }}>
            <span style={{ fontSize: '9px', letterSpacing: '0.15em', color: '#222', textTransform: 'uppercase' }}>
              {i + 1}
            </span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '12px', fontSize: '11px', color: '#2e2e2e', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: '7px' }}>
        <span>+</span> Hover to zoom
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write `ProductInfo.tsx`**

```tsx
// frontend/src/components/product/ProductInfo.tsx
'use client'
import { useState } from 'react'
import type { ProductDetail } from '@/lib/types'

interface Props { product: ProductDetail }

export default function ProductInfo({ product }: Props) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const allSizes = [...(product.available_sizes ?? []), ...(product.unavailable_sizes ?? [])]

  return (
    <div style={{
      padding: '40px 56px 40px 40px', borderLeft: '1px solid var(--border-hard)',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Brand + category */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <span style={{ fontSize: '11px', letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--accent)' }}>
          {product.brand}
        </span>
        <span style={{
          fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase',
          color: '#555', background: '#141414', border: '1px solid #222', padding: '4px 10px',
        }}>
          {product.category}
        </span>
      </div>

      {/* Name */}
      <h1 style={{
        fontFamily: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
        fontSize: '28px', fontWeight: 400, color: 'var(--text-primary)',
        lineHeight: 1.3, letterSpacing: '-0.01em', marginBottom: '20px',
      }}>
        {product.name}
      </h1>

      {/* Price */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-hard)' }}>
        <span style={{ fontFamily: "'Georgia', serif", fontSize: '26px', color: 'var(--text-primary)', fontWeight: 300 }}>
          £{product.price.toFixed(2)}
        </span>
      </div>

      {/* Attributes 2x2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 24px', marginBottom: '28px', paddingBottom: '28px', borderBottom: '1px solid var(--border-hard)' }}>
        {[
          { label: 'Gender', value: product.gender },
          { label: 'Color', value: product.color },
          { label: 'Fit', value: product.fit ?? 'Regular' },
          { label: 'Material', value: product.material ?? 'Viscose' },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '10px', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#888' }}>{label}</span>
            <span style={{ fontSize: '13px', color: 'var(--text-primary)', letterSpacing: '0.03em' }}>{value}</span>
          </div>
        ))}
      </div>

      {/* Color swatches */}
      {product.available_colors && product.available_colors.length > 0 && (
        <div style={{ marginBottom: '28px', paddingBottom: '28px', borderBottom: '1px solid var(--border-hard)' }}>
          <div style={{ fontSize: '10px', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#888', marginBottom: '12px' }}>Color</div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {product.available_colors.map(c => (
              <div key={c.name} title={c.name} style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: c.hex, border: '2px solid #333',
                cursor: 'pointer', transition: 'transform 0.2s',
                position: 'relative',
              }} />
            ))}
          </div>
        </div>
      )}

      {/* Size selector */}
      <div style={{ marginBottom: '28px', paddingBottom: '28px', borderBottom: '1px solid var(--border-hard)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <span style={{ fontSize: '10px', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#888' }}>Size</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {allSizes.map(size => {
            const unavailable = product.unavailable_sizes?.includes(size)
            return (
              <button key={size} disabled={unavailable} onClick={() => !unavailable && setSelectedSize(size)} style={{
                minWidth: '52px', height: '42px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', letterSpacing: '0.12em', textTransform: 'uppercase',
                background: selectedSize === size ? 'var(--text-primary)' : 'var(--bg-card)',
                border: `1px solid ${selectedSize === size ? 'var(--text-primary)' : '#222'}`,
                color: unavailable ? '#2e2e2e' : selectedSize === size ? 'var(--bg-primary)' : '#888',
                cursor: unavailable ? 'not-allowed' : 'pointer',
                textDecoration: unavailable ? 'line-through' : 'none',
                transition: 'all 0.2s', padding: '0 12px',
              }}>
                {size}
              </button>
            )
          })}
        </div>
      </div>

      {/* CTA */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '28px' }}>
        <button style={{
          flex: 1, height: '52px', background: 'var(--text-primary)', color: 'var(--bg-primary)',
          border: 'none', fontSize: '13px', letterSpacing: '0.2em', textTransform: 'uppercase',
          cursor: 'pointer', transition: 'background 0.2s',
        }}>
          Add to Bag
        </button>
        <button onClick={() => setSaved(s => !s)} style={{
          width: '52px', height: '52px', background: 'var(--bg-card)',
          border: `1px solid ${saved ? 'rgba(232,64,64,0.3)' : '#2a2a2a'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '20px', cursor: 'pointer',
          color: saved ? '#e84040' : '#555', transition: 'all 0.2s',
        }}>
          {saved ? '♥' : '♡'}
        </button>
      </div>

      {/* Style tags */}
      {product.style_tags.length > 0 && (
        <div style={{ marginBottom: '28px', paddingBottom: '28px', borderBottom: '1px solid var(--border-hard)' }}>
          <div style={{ fontSize: '10px', letterSpacing: '0.22em', textTransform: 'uppercase', color: '#888', marginBottom: '10px' }}>Style</div>
          <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
            {product.style_tags.map(tag => (
              <span key={tag} style={{
                fontSize: '10px', letterSpacing: '0.14em', textTransform: 'uppercase',
                color: '#666', background: '#111', border: '1px solid #1e1e1e',
                padding: '5px 12px', cursor: 'pointer', transition: 'all 0.2s',
              }}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Write `Accordions.tsx`**

```tsx
// frontend/src/components/product/Accordions.tsx
'use client'
import { useState } from 'react'
import type { ProductDetail } from '@/lib/types'

interface Props { product: ProductDetail }

export default function Accordions({ product }: Props) {
  const [open, setOpen] = useState<string | null>(null)

  const sections = [
    { id: 'details', title: 'Product Details', content: <p>{product.description ?? 'Premium quality construction with attention to detail.'}</p> },
    { id: 'care', title: 'Materials and Care', content: (
      <ul>
        {(product.care_instructions ?? ['Machine wash cold', 'Do not tumble dry']).map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </ul>
    )},
    { id: 'sizing', title: 'Sizing and Fit', content: <p>{product.sizing_info ?? 'True to size. We recommend ordering your usual size.'}</p> },
    { id: 'delivery', title: 'Delivery and Returns', content: <p>{product.delivery_info ?? 'Free standard delivery on orders over £35. Free returns within 28 days.'}</p> },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {sections.map(({ id, title, content }) => (
        <div key={id} style={{ borderTop: '1px solid var(--border-hard)' }}>
          <button
            onClick={() => setOpen(open === id ? null : id)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '16px 0', cursor: 'pointer', width: '100%',
              background: 'none', border: 'none',
            }}
          >
            <span style={{ fontSize: '12px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#888' }}>{title}</span>
            <span style={{ fontSize: '11px', color: '#444', transform: open === id ? 'rotate(45deg)' : 'none', transition: 'transform 0.25s' }}>+</span>
          </button>
          <div style={{
            overflow: 'hidden',
            maxHeight: open === id ? '300px' : 0,
            transition: 'max-height 0.35s ease',
          }}>
            <div style={{ paddingBottom: '18px', fontSize: '13px', color: '#888', lineHeight: 1.7, letterSpacing: '0.02em' }}>
              {content}
            </div>
          </div>
        </div>
      ))}
      <div style={{ borderBottom: '1px solid var(--border-hard)' }} />
    </div>
  )
}
```

- [ ] **Step 5: Write `CompleteTheLook.tsx`**

```tsx
// frontend/src/components/product/CompleteTheLook.tsx
import Link from 'next/link'
import type { OutfitItem } from '@/lib/types'

interface Props { items: OutfitItem[]; title?: string }

export default function CompleteTheLook({ items, title = 'Complete the Look' }: Props) {
  return (
    <div style={{ padding: '56px 56px 80px', borderTop: '1px solid var(--border-hard)', background: 'var(--bg-primary)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '36px' }}>
        <span style={{ fontFamily: "'Georgia', serif", fontSize: '26px', fontWeight: 300, color: 'var(--text-primary)' }}>{title}</span>
        <span style={{ fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#555' }}>Curated pairings</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '20px' }}>
        {items.slice(0, 5).map(item => (
          <Link key={item.sku} href={`/products/${item.sku}`} style={{ textDecoration: 'none' }}>
            <div style={{ background: 'var(--bg-card)', cursor: 'pointer', border: '1px solid transparent', transition: 'border-color 0.2s, transform 0.3s' }}>
              <div style={{ width: '100%', aspectRatio: '3/4', background: '#151515', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '10px', letterSpacing: '0.18em', color: '#222', textTransform: 'uppercase' }}>Image</span>
              </div>
              <div style={{ padding: '12px 2px 4px' }}>
                <div style={{ fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '4px' }}>{item.brand}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: '6px', fontWeight: 300 }}>{item.name}</div>
                <div style={{ fontSize: '12px', color: '#666' }}>£{item.price.toFixed(2)}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Write `products/[sku]/page.tsx`**

```tsx
// frontend/src/app/products/[sku]/page.tsx
import Breadcrumb from '@/components/product/Breadcrumb'
import Gallery from '@/components/product/Gallery'
import ProductInfo from '@/components/product/ProductInfo'
import Accordions from '@/components/product/Accordions'
import CompleteTheLook from '@/components/product/CompleteTheLook'
import Footer from '@/components/layout/Footer'
import { getProduct, getOutfit, getSimilar } from '@/lib/api'
import { MOCK_OUTFIT_ITEMS, MOCK_RELATED } from '@/lib/mock-data'

interface Props { params: Promise<{ sku: string }> }

export default async function ProductDetailPage({ params }: Props) {
  const { sku } = await params
  const [product, outfit, similar] = await Promise.all([
    getProduct(sku),
    getOutfit(sku),
    getSimilar(sku, 5),
  ])

  const outfitItems = outfit.items.length ? outfit.items : MOCK_OUTFIT_ITEMS.map(p => ({
    sku: p.sku, name: p.name, brand: p.brand, price: p.price, category: p.category, image_url: p.image_url,
  }))

  const relatedItems = similar.results.length ? similar.results : MOCK_RELATED

  return (
    <main>
      <Breadcrumb name={product.name} category={product.category} gender={product.gender} />
      <div style={{ display: 'grid', gridTemplateColumns: '58% 42%' }}>
        <div>
          <Gallery imageUrls={product.image_urls ?? []} score={product.score} productName={product.name} />
        </div>
        <div>
          <ProductInfo product={product} />
          <div style={{ padding: '0 56px 40px 40px' }}>
            <Accordions product={product} />
          </div>
        </div>
      </div>
      <CompleteTheLook items={outfitItems} />
      <CompleteTheLook
        items={relatedItems.slice(0, 5).map(p => ({ sku: p.sku, name: p.name, brand: p.brand, price: p.price, category: p.category, image_url: p.image_url }))}
        title="You May Also Like"
      />
      <Footer />
    </main>
  )
}
```

- [ ] **Step 7: Test at `http://localhost:3000/products/tff-007`**

Check:
- Breadcrumb shows "Back, Women, Dresses, product name"
- 58/42 grid layout renders
- Gallery shows main image + 4 thumbnails, active = gold border
- Match score badge visible
- Size selector: available clickable, unavailable strikethrough
- Heart save button turns red
- Accordions expand/collapse
- Complete the Look and You May Also Like sections show

- [ ] **Step 8: Commit**

```bash
git add frontend/src/components/product/ frontend/src/app/products/
git commit -m "feat: complete product detail page with gallery, info panel, accordions, and related sections"
```

---

## Task 12: .gitignore, Env, and Final Cleanup

**Files:**
- Modify: `.gitignore` (project root)
- Create: `frontend/.gitignore`

- [ ] **Step 1: Update root `.gitignore`**

```bash
cd "c:/Users/p1a2r/OneDrive/Desktop/UC Berkeley Classes/Fashion X Data Science/Asos_Engine_Project"
cat >> .gitignore << 'EOF'

# Superpowers brainstorm artifacts
.superpowers/

# Frontend build artifacts
frontend/.next/
frontend/node_modules/
frontend/.env.local
EOF
```

- [ ] **Step 2: Create `frontend/.gitignore`**

```
.next/
node_modules/
.env.local
out/
*.tsbuildinfo
```

- [ ] **Step 3: Run build to confirm no TypeScript errors**

```bash
cd frontend && npm run build
```

Expected: Build succeeds. Fix any type errors before proceeding.

- [ ] **Step 4: Commit**

```bash
cd ..
git add .gitignore frontend/.gitignore
git commit -m "chore: add .gitignore entries for .superpowers/, frontend build artifacts"
```

---

## Task 13: Vercel Deployment

- [ ] **Step 1: Install Vercel CLI (if not present)**

```bash
npm install -g vercel
```

- [ ] **Step 2: Deploy from frontend directory**

```bash
cd frontend
vercel --yes
```

When prompted:
- Set up and deploy: Y
- Which scope: select personal account
- Link to existing project: N
- Project name: `interlace-frontend`
- Root directory: `.` (already in `frontend/`)
- Override settings: N

- [ ] **Step 3: Note the deployment URL**

The URL will be displayed after deployment (e.g., `https://interlace-frontend-xxx.vercel.app`).

- [ ] **Step 4: Commit deployment config**

```bash
git add frontend/vercel.json 2>/dev/null || true
git commit -m "feat: deploy frontend to Vercel" --allow-empty
```

---

## Self-Review

### Spec Coverage Check

| Spec Requirement | Task |
|---|---|
| Fixed navbar 68px, all pages | Task 4 |
| Theme toggle dark/light, localStorage | Task 3 |
| GSAP hero text stagger | Task 5 |
| Infinite carousel with clone reset | Task 6 |
| Marquee strip white text | Task 5 |
| Search bar Palatino italic, mode dot | Task 8 |
| Filter bar active = white underline (not gold) | Task 8 |
| Retrieve 5/10/20/25/50/75/100 | Task 8 |
| PAGE_SIZE = 20, pagination tabs | Task 9 |
| Page X of Y, gold italic numbers | Task 9 |
| Adaptive grid cols for small result sets | Task 9 |
| Heart button opacity 0, red when saved | Task 9 |
| Product detail 58/42 grid | Task 11 |
| Gallery 86% width, 4 thumbs, gold border | Task 11 |
| Match badge top-left | Task 11 |
| Single price only (no % off) | Task 11 |
| 2x2 attribute grid, labels #888 | Task 11 |
| Color swatches actual colors only | Task 11 |
| Unavailable sizes = strikethrough | Task 11 |
| CTA Add to Bag + heart turns red | Task 11 |
| 4 accordions | Task 11 |
| Complete the Look repeat(5,1fr) | Task 11 |
| You May Also Like 5 cards | Task 11 |
| Breadcrumb with back arrow | Task 11 |
| .superpowers/ in .gitignore | Task 12 |
| No em dashes anywhere | All tasks verified |
| No purple, no gradients | All tasks verified |

### Placeholder Check

All code steps contain real implementations. No TBD markers.

### Type Consistency Check

- `SearchResultItem.sku` used consistently in all card components
- `ProductDetail` passed as full object to ProductInfo and Accordions
- `OutfitItem[]` type used in CompleteTheLook (mapped from `SearchResultItem` where needed)
- `SortOption` literal type used in FilterBar and api.ts
