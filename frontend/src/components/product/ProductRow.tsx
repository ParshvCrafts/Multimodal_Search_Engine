import ProductCard, { type CardProduct } from '@/components/search/ProductCard'
import s from './Product.module.css'

interface Props {
  title: string
  items: CardProduct[]
}

export default function ProductRow({ title, items }: Props) {
  // One or two cards under a big heading read as a mistake; show nothing instead.
  if (items.length < 3) return null
  return (
    <section className={`wrap ${s.rowSection}`}>
      <div className={s.rowHead}>
        <h2>{title}</h2>
      </div>
      <div className={s.productRow}>
        {items.slice(0, 5).map((item, i) => <ProductCard key={item.sku} product={item} index={i} />)}
      </div>
    </section>
  )
}
