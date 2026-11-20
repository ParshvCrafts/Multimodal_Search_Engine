'use client'
import { useState, useEffect, useEffectEvent, useMemo, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import SearchBar from '@/components/search/SearchBar'
import FilterBar, { toSearchFilters } from '@/components/search/FilterBar'
import ProductGrid from '@/components/search/ProductGrid'
import OutfitStrip from '@/components/search/OutfitStrip'
import Footer from '@/components/layout/Footer'
import { isMockMode, searchProducts, searchByImage, fileToJpegBase64 } from '@/lib/api'
import { MOCK_PRODUCTS, MOCK_OUTFIT_ITEMS } from '@/lib/mock-data'
import type { SearchResultItem, SortOption } from '@/lib/types'

// ── Spinner ──────────────────────────────────────────────────────────────────
function SearchSpinner() {
  return (
    <div role="status" style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '100px 56px',
      background: 'var(--bg-primary)',
    }}>
      <div style={{
        width: '36px',
        height: '36px',
        borderRadius: '50%',
        border: '1.5px solid var(--border-soft)',
        borderTopColor: 'var(--accent)',
        animation: 'spin 0.85s linear infinite',
      }} />
      <div style={{
        marginTop: '22px',
        fontSize: '10px',
        letterSpacing: '0.28em',
        textTransform: 'uppercase',
        color: 'var(--text-dim)',
      }}>
        Searching
      </div>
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
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') ?? ''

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
  }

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
      <SearchBar onSearch={handleSearch} loading={loading} initialQuery={initialQuery} />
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
          color: '#c77f7f',
          fontSize: '13px',
          letterSpacing: '0.04em',
        }}>
          {error}
        </div>
      )}

      {loading ? (
        <SearchSpinner />
      ) : hasSearched ? (
        <ProductGrid products={sortedResults} total={total} view={view} />
      ) : (
        <div className="page-gutter" style={{
          padding: '48px 56px 80px',
          background: 'var(--bg-primary)',
          color: 'var(--text-secondary)',
          borderTop: '1px solid var(--border-hard)',
        }}>
          <div style={{ fontFamily: "'Georgia', serif", fontSize: '24px', fontWeight: 300, color: 'var(--text-primary)', marginBottom: '12px' }}>
            Search the live ASOS catalog
          </div>
          <div style={{ fontSize: '14px', lineHeight: 1.7 }}>
            Describe what you want, pick filters, upload a photo, or combine them.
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
