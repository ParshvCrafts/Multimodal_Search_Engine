'use client'
import { useRef, useState } from 'react'
import ProductCard from './ProductCard'
import type { SearchResultItem } from '@/lib/types'
import s from './Search.module.css'

interface Props {
  products: SearchResultItem[]
  view: 'grid' | 'list'
}

const PAGE_SIZE = 20

export default function ProductGrid({ products, view }: Props) {
  const [pageIndex, setPageIndex] = useState(0)
  const topRef = useRef<HTMLDivElement>(null)

  // New results start at page 1 (adjust state during render, not in an effect).
  const [shownProducts, setShownProducts] = useState(products)
  if (shownProducts !== products) {
    setShownProducts(products)
    setPageIndex(0)
  }

  const goToPage = (i: number) => {
    setPageIndex(i)
    topRef.current?.scrollIntoView({ block: 'start' })
  }

  const pageCount = Math.ceil(products.length / PAGE_SIZE)
  const page = products.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE)

  return (
    <div ref={topRef} className={s.gridWrap}>
      {/* Keyed so a new set of results plays the entrance once. */}
      <div key={`${page[0]?.sku}-${pageIndex}-${view}`} className={`${view === 'list' ? s.list : s.grid} rail-in`}>
        {page.map((p, i) => <ProductCard key={p.sku} product={p} view={view} index={i} priority={i < 5} />)}
      </div>
      {pageCount > 1 && (
        <nav aria-label="Result pages" className={s.pages}>
          {Array.from({ length: pageCount }, (_, i) => {
            const start = i * PAGE_SIZE + 1
            const end = Math.min((i + 1) * PAGE_SIZE, products.length)
            return (
              <button key={i} type="button" className="chip num" aria-pressed={i === pageIndex} aria-label={`Results ${start} to ${end}`} onClick={() => goToPage(i)}>
                {start} to {end}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}
