import { ExternalIcon } from '@/components/common/Icons'
import { SAMPLE, toDye } from '@/lib/dye'
import type { ProductDetail } from '@/lib/types'
import PhotoSearchButton from './PhotoSearchButton'
import s from './Product.module.css'

// The catalog stores details as one run-on line ("Crew neck Drop shoulders").
// A capitalised word after a plain lowercase one starts a new point, unless a
// joining word shows it is a name ("by Topshop").
function detailLines(text: string, brand: string): string[] {
  // The line opens with "Dresses by BRAND", already on the page.
  const lead = text.indexOf(` by ${brand}`)
  const rest = lead > 0 && lead < 40 ? text.slice(lead + brand.length + 4) : text
  const lines = rest.trim().split(/(?<=\b(?!(?:by|in|from|with|the|and|for|of|x)\s)[a-z][a-z-]*[.,!]?)\s+(?=[A-Z][a-z])/).filter(Boolean)
  return [...new Set(lines)]
}

/** UK 4, UK 6, ... or XS, S, M ...: the order a shopper expects. */
const LETTER_SIZES = ['2XS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL']
function sizeRank(size: string): number {
  const letter = LETTER_SIZES.indexOf(size.split(' ')[0].toUpperCase())
  if (letter !== -1) return letter
  const n = size.match(/\d+(\.\d+)?/)
  return n ? 100 + Number(n[0]) : 1000
}

// Everything here comes from the catalog; a missing field hides its row.
export default function ProductInfo({ product }: { product: ProductDetail }) {
  // The sample shows the colour family, so only next to a colour it really matches
  // (an emerald dot beside "sage green" would be wrong).
  const sample = product.color.toLowerCase() === product.color_family.toLowerCase() ? SAMPLE[toDye(product.color_family)] : undefined
  const facts: [string, React.ReactNode][] = [
    ['Color', product.color && <>{sample && <span className="swatch" style={{ '--sample': sample } as React.CSSProperties} />}{product.color}</>],
    ['Material', [...new Set(product.materials)].join(', ')],
    ['Style', product.style_tags.join(', ')],
    ['For', product.gender],
  ]
  const sizes = [
    ...product.available_sizes.map(size => ({ size, sold: false })),
    ...product.unavailable_sizes.map(size => ({ size, sold: true })),
  ].sort((a, b) => sizeRank(a.size) - sizeRank(b.size))
  const named = product.name.toLowerCase().startsWith(product.brand.toLowerCase())

  return (
    <div className={s.info}>
      {!named && <p className={s.brand}>{product.brand}</p>}
      <h1>{product.name}</h1>
      <p className={`num ${s.price}`}>£{product.price.toFixed(2)}{!product.in_stock && <span>Sold out in this data</span>}</p>

      <div className={s.actions}>
        {product.url && (
          <a className="btn btn-dye" href={product.url} target="_blank" rel="noopener noreferrer">View on ASOS<ExternalIcon /></a>
        )}
        {product.image_url && <PhotoSearchButton imageUrl={product.image_url} sku={product.sku} />}
      </div>

      <dl className={s.facts}>
        {facts.filter(([, value]) => value).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>

      {sizes.length > 0 && (
        <section className={s.block}>
          <h2>Sizes</h2>
          <ul className={s.sizes}>
            {sizes.map(({ size, sold }) => (
              <li key={size} data-sold={sold || undefined}>{size}{sold && <span className="sr-only">, sold out</span>}</li>
            ))}
          </ul>
        </section>
      )}

      {product.product_details && (
        <section className={s.block}>
          <h2>Details</h2>
          <ul className={s.details}>{detailLines(product.product_details, product.brand).map(line => <li key={line}>{line}</li>)}</ul>
        </section>
      )}
      <p className={s.note}>Prices and stock are from a saved copy of the catalog. ASOS has the current ones.</p>
    </div>
  )
}
