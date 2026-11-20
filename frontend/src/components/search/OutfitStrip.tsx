'use client'
import Link from 'next/link'
import ProductImage from '@/components/common/ProductImage'
import type { SearchResultItem } from '@/lib/types'

interface Props {
  items: SearchResultItem[]
}

export default function OutfitStrip({ items }: Props) {
  if (!items.length) return null

  return (
    <div className="page-gutter" style={{ marginTop: '44px', borderTop: '1px solid var(--border-hard)', padding: '28px 56px 80px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '24px' }}>
        <span style={{ fontFamily: "'Georgia', serif", fontSize: '24px', fontWeight: 300, color: 'var(--text-primary)' }}>
          Complete the Look
        </span>
        <span style={{ fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-dim)' }}>
          Curated pairings
        </span>
      </div>
      <div className="product-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '20px' }}>
        {items.slice(0, 5).map(item => (
          <Link key={item.sku} href={`/products/${item.sku}`} style={{ textDecoration: 'none' }}>
            <div style={{
              background: 'var(--bg-card)',
              cursor: 'pointer',
              border: '1px solid transparent',
              transition: 'border-color 0.2s, transform 0.3s',
            }}>
              <div style={{
                width: '100%',
                aspectRatio: '3/4',
                background: 'var(--bg-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <ProductImage src={item.image_url} alt={item.name} />
              </div>
              <div style={{ padding: '12px 2px 4px' }}>
                <div style={{ fontSize: '10px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '4px' }}>
                  {item.brand}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: '6px', fontWeight: 300 }}>
                  {item.name}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  £{item.price.toFixed(2)}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
