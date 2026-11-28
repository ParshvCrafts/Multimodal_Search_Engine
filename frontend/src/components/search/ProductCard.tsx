import Link from 'next/link'
import ProductImage from '@/components/common/ProductImage'
import type { SearchResultItem } from '@/lib/types'

interface Props {
  product: SearchResultItem
  showScore?: boolean
  view?: 'grid' | 'list'
}

export default function ProductCard({ product, showScore, view = 'grid' }: Props) {
  // ── List layout ─────────────────────────────────────────────────────────────
  if (view === 'list') {
    return (
      <Link href={`/products/${product.sku}`} className="list-link" style={{ textDecoration: 'none', display: 'block' }}>
        <div
          className="list-row"
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'stretch',
            background: 'transparent',
            borderBottom: '1px solid var(--border-hard)',
            cursor: 'pointer',
            transition: 'background 0.2s',
            minHeight: '176px',
          }}
        >
          {/* Image */}
          <div style={{
            width: '160px',
            flexShrink: 0,
            background: 'var(--bg-secondary)',
            overflow: 'hidden',
            position: 'relative',
          }}>
            <ProductImage src={product.image_url} alt={product.name} />
          </div>

          {/* Info */}
          <div style={{
            flex: 1,
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            minWidth: 0,
          }}>
            {/* Brand */}
            <div style={{ fontSize: '10px', letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--accent)' }}>
              {product.brand}
            </div>

            {/* Name */}
            <div style={{
              fontSize: '15px',
              color: 'var(--text-primary)',
              fontWeight: 300,
              lineHeight: 1.45,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {product.name}
            </div>

            {/* Attributes row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
              {product.color && (
                <span style={{ fontSize: '11px', letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>
                  {product.color}
                </span>
              )}
              {product.color && product.category && (
                <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>·</span>
              )}
              {product.category && (
                <span style={{ fontSize: '11px', letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                  {product.category}
                </span>
              )}
              {product.gender && (
                <>
                  <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>·</span>
                  <span style={{ fontSize: '11px', letterSpacing: '0.08em', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                    {product.gender}
                  </span>
                </>
              )}
            </div>

            {/* Style tags */}
            {product.style_tags?.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                {product.style_tags.slice(0, 3).map(tag => (
                  <span key={tag} style={{
                    fontSize: '10px',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-soft)',
                    padding: '3px 8px',
                  }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right column: price + score */}
          <div style={{
            flexShrink: 0,
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            minWidth: '130px',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
              <span className="num" style={{ fontSize: '17px', fontWeight: 300, color: 'var(--text-primary)', letterSpacing: '0.01em' }}>
                £{product.price.toFixed(2)}
              </span>
              {showScore && (
                <span className="num" style={{
                  fontSize: '10px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent-line)',
                  padding: '2px 7px',
                }}>
                  {Math.round(product.score * 100)}% match
                </span>
              )}
              {!product.in_stock && (
                <span style={{ fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                  Out of stock
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // ── Grid layout ─────────────────────────────────────────────────────────────
  return (
    <Link href={`/products/${product.sku}`} className="card-link">
      <div
        className="card"
        style={{
          position: 'relative',
          background: 'var(--bg-card)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        {/* Image */}
        <div style={{
          width: '100%',
          aspectRatio: '3/4',
          background: 'var(--bg-secondary)',
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <ProductImage src={product.image_url} alt={product.name} />

          {/* Score badge */}
          {showScore && (
            <div className="num" style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              fontSize: '10px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              background: 'color-mix(in srgb, var(--bg-primary) 85%, transparent)',
              color: 'var(--accent)',
              padding: '3px 7px',
              border: '1px solid var(--accent-line)',
              pointerEvents: 'none',
            }}>
              {Math.round(product.score * 100)}% match
            </div>
          )}

        </div>

        {/* Card body */}
        <div style={{ padding: '12px 10px 10px', display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '5px' }}>
            {product.brand}
          </div>
          <div className="clamp-2" title={product.name} style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.45, fontWeight: 300, marginBottom: '10px' }}>
            {product.name}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingBottom: '2px' }}>
            <span className="num" style={{ fontSize: '13px', color: 'var(--text-primary)' }}>£{product.price.toFixed(2)}</span>
            <span style={{ fontSize: '10px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginLeft: '8px' }}>
              {product.category}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
