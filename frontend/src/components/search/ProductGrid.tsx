'use client'
import { useState, useRef } from 'react'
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
  const topRef = useRef<HTMLDivElement>(null)

  const goToPage = (i: number) => {
    setPageIndex(i)
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // New results start at page 1 (adjust state during render, not in an effect).
  const [shownProducts, setShownProducts] = useState(products)
  if (shownProducts !== products) {
    setShownProducts(products)
    setPageIndex(0)
  }

  const pageCount = Math.ceil(products.length / PAGE_SIZE)
  const safePage = Math.min(pageIndex, Math.max(0, pageCount - 1))
  const pageProducts = products.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)
  const showPagination = products.length > PAGE_SIZE

  const colCount = Math.max(2, Math.min(5, pageProducts.length))
  const gridCols = view === 'list' ? '1fr' : `repeat(${colCount}, minmax(0, 1fr))`

  return (
    <div ref={topRef} className="product-grid-wrap page-gutter" style={{ padding: '28px 56px 80px', background: 'var(--bg-primary)', scrollMarginTop: '80px' }}>
      {/* Results meta row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '20px',
        paddingBottom: '18px',
        borderBottom: '1px solid var(--border-hard)',
      }}>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>
          <strong className="num" style={{ color: 'var(--text-primary)', fontWeight: 'normal' }}>{total}</strong> {total === 1 ? 'result' : 'results'}
        </span>
        {showPagination && (
          <span style={{
            fontSize: '13px',
            color: 'var(--text-primary)',
            letterSpacing: '0.1em',
            fontFamily: "'Georgia', serif",
          }}>
            Page{' '}
            <span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>{safePage + 1}</span>
            {' '}of{' '}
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
              <button
                key={i}
                type="button"
                aria-current={safePage === i ? 'page' : undefined}
                aria-label={`Results ${start} to ${end}`}
                onClick={() => goToPage(i)}
                style={{
                  padding: '8px 18px',
                  fontSize: '11px',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  background: safePage === i ? 'var(--text-primary)' : 'var(--bg-card)',
                  color: safePage === i ? 'var(--bg-primary)' : 'var(--text-secondary)',
                  border: `1px solid ${safePage === i ? 'var(--text-primary)' : 'var(--border-soft)'}`,
                  transition: 'all 0.2s',
                }}
              >
                {start}-{end}
              </button>
            )
          })}
        </div>
      )}

      {/* Product grid */}
      {products.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-secondary)' }}>
          <div style={{ fontFamily: "'Georgia', serif", fontSize: '24px', fontWeight: 300, marginBottom: '16px', color: 'var(--text-primary)' }}>
            No results found
          </div>
          <div style={{ fontSize: '14px' }}>Try a different search term, remove a filter, or upload an image.</div>
        </div>
      ) : (
        <div className={view === 'list' ? undefined : 'product-grid'} style={{
          display: 'grid',
          gridTemplateColumns: gridCols,
          gap: view === 'list' ? '0' : '16px',
          transition: 'grid-template-columns 0.3s',
        }}>
          {pageProducts.map(p => (
            <ProductCard key={p.sku} product={p} showScore view={view} />
          ))}
        </div>
      )}
    </div>
  )
}
