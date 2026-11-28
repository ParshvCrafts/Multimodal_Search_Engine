'use client'
import { useState, useEffect, useEffectEvent, useMemo, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import SearchBar from '@/components/search/SearchBar'
import FilterBar, { toSearchFilters } from '@/components/search/FilterBar'
import ProductGrid from '@/components/search/ProductGrid'
import OutfitStrip from '@/components/search/OutfitStrip'
import Footer from '@/components/layout/Footer'
import { isMockMode, searchProducts, searchByImage, fileToJpegBase64 } from '@/lib/api'
import { MOCK_PRODUCTS, MOCK_OUTFIT_ITEMS } from '@/lib/mock-data'
import type { SearchResultItem, SortOption } from '@/lib/types'

// Queries checked against the live catalog (2026-11-28) to return relevant results.
const EXAMPLE_QUERIES = ['red floral summer dress', 'black leather jacket', 'sequin party dress', 'navy wool coat', 'oversized grey hoodie']

// After this long, tell the visitor why: the free backend may be starting up.
const SLOW_SEARCH_MS = 6000

// ── Loading: skeleton shaped like the results it replaces ────────────────────
function ResultsSkeleton({ view, slow }: { view: 'grid' | 'list'; slow: boolean }) {
  return (
    <div role="status" aria-live="polite" className="page-gutter" style={{ padding: '28px 56px 80px', background: 'var(--bg-primary)' }}>
      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', letterSpacing: '0.05em', paddingBottom: '18px', marginBottom: '20px', borderBottom: '1px solid var(--border-hard)', minHeight: '37px' }}>
        {slow ? 'Still searching. The free server sleeps when idle, so the first search can take a minute.' : 'Searching the catalog'}
      </div>
      {view === 'list' ? (
        Array.from({ length: 4 }, (_, i) => (
          <div key={i} style={{ display: 'flex', gap: '24px', padding: '0 0 16px', marginBottom: '16px', borderBottom: '1px solid var(--border-hard)' }}>
            <div className="skeleton" style={{ width: '160px', height: '176px', flexShrink: 0 }} />
            <div style={{ flex: 1, paddingTop: '20px' }}>
              <div className="skeleton" style={{ width: '90px', height: '10px', marginBottom: '12px' }} />
              <div className="skeleton" style={{ width: '60%', height: '14px' }} />
            </div>
          </div>
        ))
      ) : (
        <div className="product-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '16px' }}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i}>
              <div className="skeleton" style={{ aspectRatio: '3/4', marginBottom: '12px' }} />
              <div className="skeleton" style={{ width: '45%', height: '9px', marginBottom: '8px' }} />
              <div className="skeleton" style={{ width: '85%', height: '11px', marginBottom: '6px' }} />
              <div className="skeleton" style={{ width: '25%', height: '11px' }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Sorting happens here, over the retrieved results, so it is instant and works
// for every mode (the image endpoint has no sort parameter).
function sortResults(items: SearchResultItem[], sort: SortOption): SearchResultItem[] {
  if (sort === 'relevance') return items
  const dir = sort === 'price_asc' ? 1 : -1
  return [...items].sort((a, b) => dir * (a.price - b.price))
}

/** The last search the user submitted; filters and top-N changes re-run it. */
interface SubmittedSearch {
  text: string
  image?: File
}

// ── Core search page (needs Suspense for useSearchParams) ─────────────────────
function SearchPageContent() {
  const mockMode = isMockMode()
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''
  const [query, setQuery] = useState(initialQuery)
  const [slow, setSlow] = useState(false)

  const [results, setResults] = useState<SearchResultItem[]>(mockMode ? MOCK_PRODUCTS : [])
  const [total, setTotal] = useState(mockMode ? MOCK_PRODUCTS.length : 0)
  const [loading, setLoading] = useState(false)
  const [topN, setTopN] = useState(20)
  const [sort, setSort] = useState<SortOption>('relevance')
  const [submitted, setSubmitted] = useState<SubmittedSearch>({ text: initialQuery })
  const [hasSearched, setHasSearched] = useState(mockMode)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({})

  // Only the newest request may update the page; older responses are dropped.
  const requestId = useRef(0)
  // Base64 of the submitted image, cached so filter changes don't re-encode it.
  const imageB64 = useRef<{ file: File; b64: string } | null>(null)

  async function runSearch(search: SubmittedSearch, filters: Record<string, string>, n: number) {
    const text = search.text.trim()
    const structured = toSearchFilters(filters)
    const hasFilters = Object.keys(structured).length > 0

    if (!text && !search.image && !hasFilters) {
      requestId.current++
      setLoading(false)
      setError(null)
      setHasSearched(false)
      setResults(mockMode ? MOCK_PRODUCTS : [])
      setTotal(mockMode ? MOCK_PRODUCTS.length : 0)
      return
    }

    const id = ++requestId.current
    setLoading(true)
    setError(null)
    setHasSearched(true)
    try {
      let res
      if (search.image && !text && !hasFilters) {
        res = await searchByImage(search.image, n)
      } else {
        let b64: string | undefined
        if (search.image) {
          if (imageB64.current?.file !== search.image) {
            imageB64.current = { file: search.image, b64: await fileToJpegBase64(search.image) }
          }
          b64 = imageB64.current.b64
        }
        // The backend needs some text to embed; with filters only, describe them.
        const query = text || Object.values(filters).join(' ')
        res = await searchProducts({ query, imageB64: b64, topN: n, sortBy: 'relevance', filters: structured })
      }
      if (id !== requestId.current) return
      setResults(res.results)
      setTotal(res.total)
    } catch (err) {
      if (id !== requestId.current) return
      setResults([])
      setTotal(0)
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }

  const handleSearch = (text: string, image?: File) => {
    const next = { text, image }
    setSubmitted(next)
    runSearch(next, activeFilters, topN)
    // Keep the text query in the URL so results can be shared and survive a reload.
    router.replace(text ? `/search?q=${encodeURIComponent(text)}` : '/search', { scroll: false })
  }

  const runExample = (q: string) => {
    setQuery(q)
    handleSearch(q)
  }

  // Flag slow searches so the loading state can explain a cold start.
  useEffect(() => {
    if (!loading) return
    const id = setTimeout(() => setSlow(true), SLOW_SEARCH_MS)
    return () => { clearTimeout(id); setSlow(false) }
  }, [loading])

  const handleTopNChange = (n: number) => {
    setTopN(n)
    if (hasSearched && !mockMode) runSearch(submitted, activeFilters, n)
  }

  const handleFilterChange = (key: string, value: string | null) => {
    const next = { ...activeFilters }
    if (value === null) delete next[key]
    else next[key] = value
    setActiveFilters(next)
    runSearch(submitted, next, topN)
  }

  // Auto-run the search when arriving with ?q= (landing teaser, breadcrumbs, tags).
  const searchFromUrl = useEffectEvent(() => {
    if (initialQuery) runSearch({ text: initialQuery }, {}, topN)
  })
  // Fetching once on mount from the URL is the intended external sync here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { searchFromUrl() }, [])

  const sortedResults = useMemo(() => sortResults(results, sort), [results, sort])

  return (
    <main>
      <SearchBar onSearch={handleSearch} loading={loading} query={query} onQueryChange={setQuery} />
      <FilterBar
        topN={topN}
        onTopNChange={handleTopNChange}
        sort={sort}
        onSortChange={setSort}
        view={view}
        onViewChange={setView}
        activeFilters={activeFilters}
        onFilterChange={handleFilterChange}
      />

      {error && !loading && (
        <div role="alert" className="page-gutter" style={{
          padding: '20px 56px 0',
          background: 'var(--bg-primary)',
          color: 'var(--danger)',
          fontSize: '14px',
          letterSpacing: '0.02em',
          display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
        }}>
          <span>{error}</span>
          <button
            type="button"
            className="chip"
            onClick={() => runSearch(submitted, activeFilters, topN)}
            style={{
              padding: '8px 16px', fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase',
              color: 'var(--text-primary)', background: 'transparent', border: '1px solid var(--border-strong)', cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <ResultsSkeleton view={view} slow={slow} />
      ) : hasSearched ? (
        <ProductGrid products={sortedResults} total={total} view={view} />
      ) : (
        <div className="page-gutter" style={{
          padding: '48px 56px 96px',
          background: 'var(--bg-primary)',
          color: 'var(--text-secondary)',
        }}>
          <h2 style={{ fontFamily: "'Georgia', serif", fontSize: '24px', fontWeight: 300, color: 'var(--text-primary)', marginBottom: '12px' }}>
            Search 29,971 ASOS products
          </h2>
          <p style={{ fontSize: '15px', lineHeight: 1.7, maxWidth: '60ch', marginBottom: '28px' }}>
            Describe what you want, drop in a photo, or combine them, like a photo plus &ldquo;in black&rdquo;.
          </p>
          <div style={{ fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '14px' }}>
            Try
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {EXAMPLE_QUERIES.map(q => (
              <button
                key={q}
                type="button"
                className="chip"
                onClick={() => runExample(q)}
                style={{
                  padding: '10px 18px',
                  fontFamily: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
                  fontStyle: 'italic',
                  fontSize: '15px',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-soft)',
                  cursor: 'pointer',
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {mockMode && <OutfitStrip items={MOCK_OUTFIT_ITEMS} />}
      <Footer />
    </main>
  )
}

// ── Page export (Suspense required for useSearchParams in App Router) ─────────
export default function SearchPage() {
  return (
    <Suspense>
      <SearchPageContent />
    </Suspense>
  )
}
