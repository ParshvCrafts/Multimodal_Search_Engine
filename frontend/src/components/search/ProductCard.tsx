'use client'
import Link, { useLinkStatus } from 'next/link'
import ProductImage from '@/components/common/ProductImage'
import s from './Search.module.css'

/** The fields every product list has (search results, outfit items, showcase data). */
export interface CardProduct {
  sku: string
  name: string
  brand: string
  price: number
  image_url: string
  category?: string
  color?: string
  in_stock?: boolean
}

interface Props {
  product: CardProduct
  view?: 'grid' | 'list'
  sizes?: string
  priority?: boolean
  /** Position in the row, for the staggered entrance. */
  index?: number
}

// Product pages render on the server, so a click can take a moment: say so on the card.
function Opening() {
  const { pending } = useLinkStatus()
  return pending ? <span className={s.opening} role="status">Opening</span> : null
}

const GRID_SIZES = '(max-width: 40rem) 46vw, (max-width: 64rem) 30vw, 19vw'

export default function ProductCard({ product, view = 'grid', sizes = GRID_SIZES, priority, index = 0 }: Props) {
  const meta = [product.color, product.category].filter(Boolean).join(', ')
  return (
    <Link
      href={`/products/${product.sku}`}
      prefetch={false}
      className={view === 'list' ? s.row : s.card}
      style={{ '--i': index } as React.CSSProperties}
    >
      <div className={`photo ${s.cardPhoto}`}>
        <ProductImage src={product.image_url} alt="" sizes={view === 'list' ? '120px' : sizes} priority={priority} />
        <Opening />
      </div>
      <div className={s.cardBody}>
        <span className={`num ${s.price}`}>£{product.price.toFixed(2)}{product.in_stock === false && <span className={s.sold}>Sold out</span>}</span>
        <span className={s.name}>{product.name}</span>
        {view === 'list' && meta && <span className={s.meta}>{meta}</span>}
      </div>
    </Link>
  )
}
