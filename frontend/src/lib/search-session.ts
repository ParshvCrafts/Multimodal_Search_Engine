import type { QueryInfo, SearchResultItem, SortOption } from './types'

/** The last search the visitor submitted; filters and count changes re-run it. */
export interface SubmittedSearch { text: string; photo: File | null }

export interface SearchSession {
  submitted: SubmittedSearch
  filters: Record<string, string>
  topN: number
  sort: SortOption
  view: 'grid' | 'list'
  results: SearchResultItem[]
  info: QueryInfo | null
}

// Lives as long as the tab. Coming back from a product page shows the same
// results instantly, including photo searches, which no URL could restore.
let session: SearchSession | null = null
export function saveSession(next: SearchSession | null) { session = next }
export function readSession(forQuery: string): SearchSession | null {
  return session && session.submitted.text === forQuery ? session : null
}
/** The results page to return to: the last search, or an empty one. */
export function resultsUrl(): string {
  const q = session?.submitted.text
  return q ? `/search?q=${encodeURIComponent(q)}` : '/search'
}
