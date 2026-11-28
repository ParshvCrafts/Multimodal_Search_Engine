'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import type { SearchFilters, SortOption } from '@/lib/types'

interface Props {
  topN: number
  onTopNChange: (n: number) => void
  sort: SortOption
  onSortChange: (s: SortOption) => void
  view: 'grid' | 'list'
  onViewChange: (v: 'grid' | 'list') => void
  /** Display values keyed by filter label, e.g. { Price: 'Under £25' } */
  activeFilters: Record<string, string>
  onFilterChange: (key: string, value: string | null) => void
}

// Values match the catalog (asos_clean.csv): categories with real stock only
// (the data has no Bags and 3 Shoes); sizes match stored values like "UK 8" / "S - UK 8".
const FILTER_OPTIONS: Record<string, string[]> = {
  Gender:   ['Women', 'Men'],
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
  Size:  ['XS', 'S', 'M', 'L', 'XL', '4', '6', '8', '10', '12', '14', '16', '18', '20'],
  Price: ['Under £25', '£25–£50', '£50–£100', 'Over £100'],
}

const PRICE_RANGES: Record<string, { price_min?: number; price_max?: number }> = {
  'Under £25': { price_max: 25 },
  '£25–£50':   { price_min: 25, price_max: 50 },
  '£50–£100':  { price_min: 50, price_max: 100 },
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

const DROPDOWN_W = 172

const TOP_N_OPTIONS = [5, 10, 20, 25, 50, 75, 100]
const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Relevance',   value: 'relevance'  },
  { label: 'Price: Low',  value: 'price_asc'  },
  { label: 'Price: High', value: 'price_desc' },
]
const FILTER_LABELS = Object.keys(FILTER_OPTIONS)

// Per-row height and max visible rows before scroll
const ITEM_H  = 40
const MAX_VIS = 5

// Tracks which dropdown is open and where to position it (viewport coords)
interface DropdownState {
  label: string
  top:   number
  left:  number
}

export default function FilterBar({
  topN, onTopNChange, sort, onSortChange, view, onViewChange,
  activeFilters, onFilterChange,
}: Props) {
  const [dropdown, setDropdown] = useState<DropdownState | null>(null)
  const barRef      = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close on outside click or any scroll event
  useEffect(() => {
    if (!dropdown) return
    const close = () => setDropdown(null)
    const handleMouseDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (barRef.current?.contains(t) || dropdownRef.current?.contains(t)) return
      close()
    }
    const handleScroll = (e: Event) => {
      if (dropdownRef.current?.contains(e.target as Node)) return
      close()
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKey)
    window.addEventListener('scroll', handleScroll, { capture: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKey)
      window.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('resize', close)
    }
  }, [dropdown])

  const toggleFilter = useCallback((label: string, e: React.MouseEvent<HTMLButtonElement>) => {
    if (dropdown?.label === label) { setDropdown(null); return }
    const rect = e.currentTarget.getBoundingClientRect()
    // Keep the panel inside the viewport on narrow screens.
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - DROPDOWN_W - 8))
    setDropdown({ label, top: rect.bottom, left })
  }, [dropdown])

  const handleOptionClick = (filterKey: string, option: string) => {
    onFilterChange(filterKey, activeFilters[filterKey] === option ? null : option)
    setDropdown(null)
  }

  const activeDisplayValue = (key: string): string | null => activeFilters[key] ?? null

  // ── Portal dropdown ────────────────────────────────────────────────────────
  // Called as a function, not rendered as <Component/>: a component defined
  // inside render remounts on every parent render and lost its scroll position.
  const renderDropdown = () => {
    // Only opens after a click, so document.body always exists here.
    if (!dropdown) return null
    const opts = FILTER_OPTIONS[dropdown.label]
    const visCount = Math.min(opts.length, MAX_VIS)
    const panelH   = visCount * ITEM_H
    const scrollable = opts.length > MAX_VIS

    return createPortal(
      <div
        ref={dropdownRef}
        id="filter-dropdown"
        role="listbox"
        aria-label={`${dropdown.label} options`}
        style={{
          position: 'fixed',
          top:  dropdown.top,
          left: dropdown.left,
          zIndex: 9999,
        }}
      >
        {/* Scroll container */}
        <div
          className="filter-scroll"
          style={{
            background:  'var(--bg-card)',
            border:      '1px solid var(--border-soft)',
            minWidth:    `${DROPDOWN_W}px`,
            height:      `${panelH}px`,
            overflowY:   scrollable ? 'auto' : 'hidden',
            boxShadow:   'var(--shadow-pop)',
          }}
        >
          {opts.map(option => {
            const isSelected = activeFilters[dropdown.label] === option
            return (
              <button
                key={option}
                type="button"
                role="option"
                className="dropdown-option"
                aria-selected={isSelected}
                onMouseDown={e => e.stopPropagation()} // don't trigger outside-click handler
                onClick={() => handleOptionClick(dropdown.label, option)}
                style={{
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'space-between',
                  width:           '100%',
                  height:          `${ITEM_H}px`,
                  padding:         '0 16px',
                  fontSize:        '12px',
                  letterSpacing:   '0.1em',
                  color:           isSelected ? 'var(--accent)' : 'var(--text-primary)',
                  background:      isSelected ? 'var(--accent-wash)' : 'transparent',
                  border:          'none',
                  borderBottom:    '1px solid var(--border-hard)',
                  cursor:          'pointer',
                  textAlign:       'left',
                  whiteSpace:      'nowrap',
                  flexShrink:      0,
                  transition:      'background 0.15s, color 0.15s',
                }}
              >
                {option}
                {isSelected && (
                  <span style={{ fontSize: '9px', color: 'var(--accent)', marginLeft: '14px', flexShrink: 0 }}>✓</span>
                )}
              </button>
            )
          })}
        </div>

        {/* Bottom fade — signals more content below */}
        {scrollable && (
          <div style={{
            position:       'absolute',
            bottom:         0,
            left:           0,
            width:          `${DROPDOWN_W}px`,
            height:         '18px',
            background:     'linear-gradient(to bottom, transparent, var(--bg-card))',
            pointerEvents:  'none',
          }} />
        )}
      </div>,
      document.body
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <div
        ref={barRef}
        className="filter-bar"
        style={{
          background:   'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-hard)',
          padding:      '0 56px',
          display:      'flex',
          alignItems:   'center',
          overflowX:    'auto',
          minHeight:    '54px',
          flexWrap:     'nowrap',
        }}
      >
        {/* Filter buttons */}
        {FILTER_LABELS.map(label => {
          const isOpen    = dropdown?.label === label
          const activeVal = activeDisplayValue(label)
          return (
            <button
              key={label}
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isOpen}
              aria-controls={isOpen ? 'filter-dropdown' : undefined}
              onClick={e => toggleFilter(label, e)}
              style={{
                display:       'flex',
                alignItems:    'center',
                gap:           '7px',
                padding:       '0 20px',
                height:        '54px',
                fontSize:      '12px',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color:         isOpen || activeVal ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor:        'pointer',
                background:    'transparent',
                border:        'none',
                borderRight:   '1px solid var(--border-hard)',
                whiteSpace:    'nowrap',
                flexShrink:    0,
                boxShadow:     isOpen || activeVal ? 'inset 0 -2px 0 var(--accent)' : 'none',
                transition:    'color 0.2s',
              }}
            >
              {activeVal
                ? <span style={{ color: 'var(--accent)' }}>{activeVal}</span>
                : label}
              <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" style={{
                opacity:    0.6,
                transform:  isOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s',
              }}><path d="M1.5 3.5L5 7l3.5-3.5" /></svg>
            </button>
          )
        })}


        {/* Right controls */}
        <div style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', flexShrink: 0 }}>
          {/* Retrieve */}
          <div style={{
            display:     'flex',
            alignItems:  'center',
            gap:         '10px',
            padding:     '0 20px',
            borderRight: '1px solid var(--border-hard)',
            height:      '54px',
          }}>
            <label htmlFor="retrieve-count" style={{ fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
              Retrieve
            </label>
            <select
              id="retrieve-count"
              value={topN}
              onChange={e => onTopNChange(Number(e.target.value))}
              style={{
                background:        'var(--bg-card)',
                border:            '1px solid var(--border-soft)',
                color:             'var(--text-primary)',
                fontSize:          '12px',
                padding:           '5px 10px',
                cursor:            'pointer',
                outline:           'none',
                appearance:        'none',
                WebkitAppearance:  'none',
              }}
            >
              {TOP_N_OPTIONS.map(n => <option key={n} value={n}>{n} results</option>)}
            </select>
          </div>

          {/* Sort */}
          {SORT_OPTIONS.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              aria-pressed={sort === value}
              onClick={() => onSortChange(value)}
              style={{
                padding:       '0 16px',
                height:        '54px',
                fontSize:      '12px',
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color:         sort === value ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor:        'pointer',
                background:    'transparent',
                border:        'none',
                borderRight:   '1px solid var(--border-hard)',
                whiteSpace:    'nowrap',
                transition:    'color 0.2s',
                boxShadow:     sort === value ? 'inset 0 -2px 0 var(--accent)' : 'none',
              }}
            >
              {label}
            </button>
          ))}

          {/* View toggle */}
          {([
            { v: 'grid', icon: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="1" y="1" width="5" height="5" /><rect x="8" y="1" width="5" height="5" /><rect x="1" y="8" width="5" height="5" /><rect x="8" y="8" width="5" height="5" /></svg> },
            { v: 'list', icon: <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M1 3h12M1 7h12M1 11h12" /></svg> },
          ] as const).map(({ v, icon }) => (
            <button
              key={v}
              type="button"
              aria-label={v === 'grid' ? 'Grid view' : 'List view'}
              aria-pressed={view === v}
              onClick={() => onViewChange(v)}
              style={{
                width:      '44px',
                height:     '54px',
                display:    'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor:     'pointer',
                border:     'none',
                background: 'transparent',
                color:      view === v ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontSize:   '14px',
                borderLeft: '1px solid var(--border-hard)',
                transition: 'color 0.2s',
              }}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* Dropdown rendered in a portal — completely outside the filter bar's overflow context */}
      {renderDropdown()}
    </>
  )
}
