'use client'
import Link from 'next/link'
import ProductImage from '@/components/common/ProductImage'
import type { OutfitItem, SearchResultItem } from '@/lib/types'

type Item = OutfitItem | SearchResultItem

interface Props {
  items: Item[]
  title?: string
  subtitle?: string
  /** When set, the subtitle becomes a link (e.g. to more results in this category). */
  subtitleHref?: string
}

export default function CompleteTheLook({ items, title = 'Complete the Look', subtitle = 'Curated pairings', subtitleHref }: Props) {
  if (!items.length) return null
  return (
    <div className="page-gutter" style={{ padding: '56px 56px 80px', borderTop: '1px solid var(--border-hard)', background: 'var(--bg-primary)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '36px' }}>
        <h2 style={{ fontFamily: "'Georgia', serif", fontSize: '26px', fontWeight: 300, color: 'var(--text-primary)' }}>
          {title}
        </h2>
        {subtitleHref ? (
          <Link href={subtitleHref} className="text-link" style={{ fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-secondary)', textDecoration: 'none' }}>
            {subtitle}
          </Link>
        ) : (
          <span style={{ fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            {subtitle}
          </span>
        )}
      </div>
      <div className="product-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '20px' }}>
        {items.slice(0, 5).map(item => (
          <Link key={item.sku} href={`/products/${item.sku}`} className="card-link">
            <div className="card" style={{ background: 'var(--bg-card)', cursor: 'pointer', height: '100%' }}>
              <div style={{
                width: '100%', aspectRatio: '3/4',
                background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <ProductImage src={item.image_url} alt={item.name} />
              </div>
              <div style={{ padding: '12px 10px 10px' }}>
                <div style={{ fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '4px' }}>
                  {item.brand}
                </div>
                <div className="clamp-2" style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: '6px', fontWeight: 300 }}>
                  {item.name}
                </div>
                <div className="num" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  &#163;{item.price.toFixed(2)}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
