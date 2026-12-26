'use client'
import { Suspense, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import FilterBar, { toSearchFilters } from '@/components/search/FilterBar'
import ProductGrid from '@/components/search/ProductGrid'
import QueryReading from '@/components/search/QueryReading'
import SearchField from '@/components/search/SearchField'
import s from '@/components/search/Search.module.css'
import { fileToJpegBase64, searchByImage, searchProducts } from '@/lib/api'
import { dyePage, SAMPLE, toDye } from '@/lib/dye'
import { peekPendingPhoto, setPendingPhoto } from '@/lib/photo'
import { readSession, saveSession, type SubmittedSearch } from '@/lib/search-session'
import { TEXT_SEARCHES } from '@/lib/showcase'
import type { QueryInfo, SearchResultItem, SortOption } from '@/lib/types'

// After this long, tell the visitor why: the free backend may be starting up.
const SLOW_SEARCH_MS = 6000

function ResultsSkeleton({ slow }: { slow: boolean }) {
  return (
    <div role="status">
      <p className={s.status}>{slow ? 'Still searching. The free server sleeps when idle, so the first search can take a few minutes.' : 'Searching'}</p>
      <div className={s.grid} aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i}>
            <div className="photo skeleton" />
            <div className={`skeleton ${s.skelText}`} style={{ width: '35%' }} />
            <div className={`skeleton ${s.skelText}`} style={{ width: '85%' }} />
          </div>
        ))}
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

function SearchPageContent() {
  const router = useRouter()
  const urlQuery = useSearchParams().get('q') ?? ''
  const [initialQuery] = useState(urlQuery)
  // A photo handed over from another page, or the session this tab already has.
  const [initialPhoto] = useState(peekPendingPhoto)
  const [restored] = useState(() => (initialPhoto ? null : readSession(initialQuery)))

  const [query, setQuery] = useState(initialQuery)
  const [photo, setPhoto] = useState<File | null>(initialPhoto ?? restored?.submitted.photo ?? null)
  const [submitted, setSubmitted] = useState<SubmittedSearch>(restored?.submitted ?? { text: initialQuery, photo: initialPhoto })
  const [filters, setFilters] = useState<Record<string, string>>(restored?.filters ?? {})
  const [topN, setTopN] = useState(restored?.topN ?? 20)
  const [sort, setSort] = useState<SortOption>(restored?.sort ?? 'relevance')
  const [view, setView] = useState<'grid' | 'list'>(restored?.view ?? 'grid')

  // null = nothing searched yet
  const [results, setResults] = useState<SearchResultItem[] | null>(restored?.results ?? null)
  const [info, setInfo] = useState<QueryInfo | null>(restored?.info ?? null)
  const [loading, setLoading] = useState(!restored && (!!initialQuery || !!initialPhoto))
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Only the newest request may update the page; older responses are dropped.
  const requestId = useRef(0)
  // Base64 of the submitted photo, cached so filter changes don't re-encode it.
  const encoded = useRef<{ file: File; b64: string } | null>(null)
  // Queries this page put in the URL itself; any other change came from a link.
  const ownUrls = useRef(new Set([initialQuery]))

  async function runSearch(search: SubmittedSearch, active: Record<string, string>, n: number) {
    const id = ++requestId.current
    const text = search.text.trim()
    const structured = toSearchFilters(active)
    const hasFilters = Object.keys(structured).length > 0

    setError(null)
    if (!text && !search.photo && !hasFilters) {
      setLoading(false)
      setResults(null)
      setInfo(null)
      return
    }

    setLoading(true)
    try {
      let res
      if (search.photo && !text && !hasFilters) {
        res = await searchByImage(search.photo, n)
      } else {
        let b64: string | undefined
        if (search.photo) {
          if (encoded.current?.file !== search.photo) {
            encoded.current = { file: search.photo, b64: await fileToJpegBase64(search.photo) }
          }
          b64 = encoded.current.b64
        }
        // The backend needs some text to embed; with filters only, describe them.
        res = await searchProducts({ query: text || Object.values(active).join(' '), imageB64: b64, topN: n, sortBy: 'relevance', filters: structured })
      }
      if (id !== requestId.current) return
      setResults(res.results)
      // With filters only, the query was ours, not the visitor's: nothing to explain.
      setInfo(text || search.photo ? res.query_info : null)
    } catch (err) {
      if (id !== requestId.current) return
      console.error('[interlace] search failed', { text, photo: !!search.photo, filters: structured, topN: n }, err)
      setResults(null)
      setInfo(null)
      setError(err instanceof Error ? err.message : 'Search failed. Try again.')
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }

  const submit = (text: string, withPhoto: File | null) => {
    const next = { text: text.trim(), photo: withPhoto }
    setQuery(next.text)
    setSubmitted(next)
    runSearch(next, filters, topN)
    // Keep the text query in the URL so results can be shared and survive a reload.
    if (next.text !== urlQuery) ownUrls.current.add(next.text)
    router.replace(next.text ? `/search?q=${encodeURIComponent(next.text)}` : '/search', { scroll: false })
  }

  const changeFilters = (next: Record<string, string>) => {
    setFilters(next)
    runSearch(submitted, next, topN)
  }
  const changeFilter = (key: string, value: string | null) => {
    const next = { ...filters }
    if (value === null) delete next[key]
    else next[key] = value
    changeFilters(next)
  }
  const changeTopN = (n: number) => {
    setTopN(n)
    if (results) runSearch(submitted, filters, n)
  }

  // First visit with ?q= or a photo from another page: run it once.
  const start = useEffectEvent(() => {
    setPendingPhoto(null)
    if (!restored && (initialQuery || initialPhoto)) runSearch(submitted, filters, topN)
  })
  // Fetching once on mount is the intended external sync here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { start() }, [])

  // "Search" in the nav while already on this page: follow the new URL.
  const followUrl = useEffectEvent((q: string) => {
    if (ownUrls.current.delete(q)) return
    setPhoto(null)
    submit(q, null)
  })
  useEffect(() => { followUrl(urlQuery) }, [urlQuery])

  // Flag slow searches so the loading state can explain a cold start.
  useEffect(() => {
    if (!loading) return
    const id = setTimeout(() => setSlow(true), SLOW_SEARCH_MS)
    return () => { clearTimeout(id); setSlow(false) }
  }, [loading])

  // The page wears the colour the engine read, or the colour filter if set.
  const dye = filters.Color ?? info?.parsed_color
  useEffect(() => { if (!loading) dyePage(dye) }, [dye, loading])

  useEffect(() => {
    if (loading) return
    saveSession(results ? { submitted, filters, topN, sort, view, results, info } : null)
  }, [submitted, filters, topN, sort, view, results, info, loading])

  const sorted = useMemo(() => (results ? sortResults(results, sort) : []), [results, sort])
  const hasFilters = Object.keys(filters).length > 0
  const suggestions = (info?.suggested_searches ?? []).filter(q => q.toLowerCase() !== submitted.text.toLowerCase())

  return (
    <main id="main" className={s.page}>
      <div className={`wrap ${s.head}`}>
        <h1 className={results || loading ? 'sr-only' : undefined}>What are you looking for?</h1>
        <SearchField query={query} onQueryChange={setQuery} photo={photo} onPhotoChange={setPhoto} onSubmit={() => submit(query, photo)} loading={loading} />
        {loading ? <div className={`${s.reading} ${s.readingHold}`} aria-hidden="true" /> : info && <QueryReading info={info} hasPhoto={!!submitted.photo} />}
      </div>

      <div className="wrap">
        <FilterBar
          topN={topN} onTopNChange={changeTopN}
          sort={sort} onSortChange={setSort}
          view={view} onViewChange={setView}
          activeFilters={filters} onFilterChange={changeFilter} onClearFilters={() => changeFilters({})}
        />
      </div>

      <div className={`wrap ${s.results}`}>
        {loading ? (
          <ResultsSkeleton slow={slow} />
        ) : error ? (
          <div role="alert" className={s.notice}>
            <h2>The search did not go through</h2>
            <p>{error}</p>
            <div className={s.actions}><button type="button" className="btn btn-dye" onClick={() => runSearch(submitted, filters, topN)}>Try again</button></div>
          </div>
        ) : results === null ? (
          <div className={s.notice}>
            <p>Describe it, add a photo, or do both. Or start with one of these:</p>
            <div className={s.actions}>
              {TEXT_SEARCHES.map(t => (
                <button key={t.query} type="button" className="chip" onClick={() => submit(t.query, null)}>
                  <span className="swatch" style={{ '--sample': SAMPLE[toDye(t.color)] } as React.CSSProperties} />{t.query}
                </button>
              ))}
            </div>
          </div>
        ) : results.length === 0 ? (
          <div role="status" className={s.notice}>
            <h2>Nothing matches all of that</h2>
            <p>{hasFilters ? 'Your filters rule everything out. Clear them, or loosen one.' : 'Try fewer words, or name the garment and a color.'}</p>
            {hasFilters && <div className={s.actions}><button type="button" className="btn btn-dye" onClick={() => changeFilters({})}>Clear filters</button></div>}
          </div>
        ) : (
          <>
            <p className={s.status} role="status"><strong className="num">{results.length}</strong> {results.length === 1 ? 'result' : 'results'}</p>
            <ProductGrid products={sorted} view={view} />
            {suggestions.length > 0 && (
              <section className={s.keep} aria-labelledby="keep-looking">
                <h2 id="keep-looking">Keep looking</h2>
                <div>{suggestions.map(q => <button key={q} type="button" className="chip" onClick={() => { submit(q, null); setPhoto(null); window.scrollTo({ top: 0 }) }}>{q}</button>)}</div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  )
}

// Suspense is required for useSearchParams in the App Router.
export default function SearchPage() {
  return (
    <Suspense fallback={<main id="main" className={s.page} />}>
      <SearchPageContent />
    </Suspense>
  )
}
