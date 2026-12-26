'use client'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, ChevronIcon, CloseIcon, GridIcon, ListIcon } from '@/components/common/Icons'
import { SAMPLE, toDye } from '@/lib/dye'
import type { SearchFilters, SortOption } from '@/lib/types'
import s from './Search.module.css'

interface Props {
  topN: number
  onTopNChange: (n: number) => void
  sort: SortOption
  onSortChange: (s: SortOption) => void
  view: 'grid' | 'list'
  onViewChange: (v: 'grid' | 'list') => void
  /** Display values keyed by filter name, e.g. { Price: 'Under £25' } */
  activeFilters: Record<string, string>
  onFilterChange: (key: string, value: string | null) => void
  onClearFilters: () => void
}

// Values match the catalog (asos_clean.csv): categories with real stock only
// (the data has no Bags and 3 Shoes); sizes match stored values like "UK 8" / "S - UK 8".
const FILTER_OPTIONS: Record<string, string[]> = {
  Gender: ['Women', 'Men'],
  Category: [
    'Dresses', 'Tops', 'Coats & Jackets', 'Knitwear', 'Trousers', 'Jeans',
    'Skirts', 'Shorts', 'Hoodies & Sweatshirts', 'Activewear',
    'Underwear & Loungewear', 'Swimwear', 'Jumpsuits & Playsuits',
    'Suits & Tailoring', 'Accessories', 'Jewellery',
  ],
  Color: [
    'Black', 'White', 'Navy', 'Blue', 'Red', 'Pink', 'Green',
    'Grey', 'Brown', 'Beige', 'Yellow', 'Orange', 'Purple',
    'Burgundy', 'Khaki', 'Multi',
  ],
  Size: ['XS', 'S', 'M', 'L', 'XL', '4', '6', '8', '10', '12', '14', '16', '18', '20'],
  Price: ['Under £25', '£25 to £50', '£50 to £100', 'Over £100'],
}

const PRICE_RANGES: Record<string, { price_min?: number; price_max?: number }> = {
  'Under £25': { price_max: 25 },
  '£25 to £50': { price_min: 25, price_max: 50 },
  '£50 to £100': { price_min: 50, price_max: 100 },
  'Over £100': { price_min: 100 },
}

/** Convert the bar's display values into the API's structured filters. */
export function toSearchFilters(active: Record<string, string>): SearchFilters {
  const f: SearchFilters = {}
  if (active.Gender) f.gender = active.Gender as SearchFilters['gender']
  if (active.Category) f.category = active.Category
  if (active.Color) f.color = active.Color.toLowerCase()
  if (active.Size) f.size = active.Size
  if (active.Price) Object.assign(f, PRICE_RANGES[active.Price])
  return f
}

const PANEL_W = 256
const TOP_N_OPTIONS = [10, 20, 50, 100]

interface OpenPanel { label: string; top: number; left: number; trigger: HTMLButtonElement }

export default function FilterBar({
  topN, onTopNChange, sort, onSortChange, view, onViewChange, activeFilters, onFilterChange, onClearFilters,
}: Props) {
  const [panel, setPanel] = useState<OpenPanel | null>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!panel) return
    const options = () => Array.from(panelRef.current?.querySelectorAll<HTMLButtonElement>('[role=option]') ?? [])
    ;(options().find(o => o.ariaSelected === 'true') ?? options()[0])?.focus({ preventScroll: true })

    const close = () => setPanel(null)
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node
      if (!barRef.current?.contains(t) && !panelRef.current?.contains(t)) close()
    }
    const onScroll = (e: Event) => { if (!panelRef.current?.contains(e.target as Node)) close() }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        if (e.key === 'Escape') e.preventDefault()
        panel.trigger.focus()
        close()
        return
      }
      const all = options()
      const at = all.indexOf(document.activeElement as HTMLButtonElement)
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key]
      if (next === undefined) return
      e.preventDefault()
      all[(next + all.length) % all.length]?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { capture: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', close)
    }
  }, [panel])

  const toggle = (label: string, trigger: HTMLButtonElement) => {
    if (panel?.label === label) { setPanel(null); return }
    const rect = trigger.getBoundingClientRect()
    // Keep the panel inside the viewport on narrow screens.
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - PANEL_W - 8))
    setPanel({ label, top: rect.bottom + 8, left, trigger })
  }

  const choose = (key: string, option: string) => {
    onFilterChange(key, activeFilters[key] === option ? null : option)
    panel?.trigger.focus()
    setPanel(null)
  }

  const anyActive = Object.keys(activeFilters).length > 0

  return (
    <div className={s.filters}>
      <div ref={barRef} className={s.filterRow} role="group" aria-label="Filters" data-qa-scroll>
        {Object.keys(FILTER_OPTIONS).map(label => {
          const value = activeFilters[label]
          return (
            <button
              key={label}
              type="button"
              className={`chip ${s.filter}`}
              data-active={value ? '' : undefined}
              aria-haspopup="listbox"
              aria-expanded={panel?.label === label}
              onClick={e => toggle(label, e.currentTarget)}
            >
              {value ? <><span className="sr-only">{label}: </span>{value}</> : label}<ChevronIcon />
            </button>
          )
        })}
        {anyActive && (
          <button type="button" className={s.clear} onClick={onClearFilters}><CloseIcon />Clear filters</button>
        )}
      </div>

      <div className={s.controls}>
        <label><span className="sr-only">Number of results</span>
          <select className={s.select} value={topN} onChange={e => onTopNChange(Number(e.target.value))}>
            {TOP_N_OPTIONS.map(n => <option key={n} value={n}>Show {n}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Sort by</span>
          <select className={s.select} value={sort} onChange={e => onSortChange(e.target.value as SortOption)}>
            <option value="relevance">Best match</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </label>
        <div className={s.views} role="group" aria-label="Layout">
          <button type="button" aria-label="Grid" aria-pressed={view === 'grid'} onClick={() => onViewChange('grid')}><GridIcon /></button>
          <button type="button" aria-label="List" aria-pressed={view === 'list'} onClick={() => onViewChange('list')}><ListIcon /></button>
        </div>
      </div>

      {/* Portal: the filter row scrolls sideways and would clip a child panel (D-13). */}
      {panel && createPortal(
        <div ref={panelRef} role="listbox" aria-label={panel.label} className={s.panel} style={{ top: panel.top, left: panel.left, width: PANEL_W }}>
          {FILTER_OPTIONS[panel.label].map(option => {
            const selected = activeFilters[panel.label] === option
            const sample = panel.label === 'Color' ? SAMPLE[toDye(option)] : undefined
            return (
              <button key={option} type="button" role="option" aria-selected={selected} tabIndex={-1} onClick={() => choose(panel.label, option)}>
                {sample && <span className="swatch" style={{ '--sample': sample } as React.CSSProperties} />}
                <span>{option}</span>
                {selected && <CheckIcon />}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </div>
  )
}
