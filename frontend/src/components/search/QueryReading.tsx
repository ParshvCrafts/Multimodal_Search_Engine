import type { QueryInfo } from '@/lib/types'
import { SAMPLE, toDye } from '@/lib/dye'
import s from './Search.module.css'

const money = (n: number) => `£${Number.isInteger(n) ? n : n.toFixed(2)}`

function priceText([min, max]: QueryInfo['parsed_price_range']): string | null {
  if (min != null && max != null) return `${money(min)} to ${money(max)}`
  if (max != null) return `under ${money(max)}`
  if (min != null) return `over ${money(min)}`
  return null
}

/** What the engine understood, in the visitor's terms: the colour, garment and price it read. */
export default function QueryReading({ info, hasPhoto }: { info: QueryInfo; hasPhoto: boolean }) {
  const changed = info.processed_query.trim().toLowerCase() !== info.original_query.trim().toLowerCase()
  const dye = toDye(info.parsed_color)
  const price = priceText(info.parsed_price_range ?? [null, null])
  const parts: { key: string; node: React.ReactNode }[] = []
  if (info.parsed_color) {
    parts.push({ key: 'color', node: <>{SAMPLE[dye] && <span className="swatch" style={{ '--sample': SAMPLE[dye] } as React.CSSProperties} />}{info.parsed_color}</> })
  }
  if (info.parsed_category) {
    parts.push({ key: 'category', node: <>{info.parsed_category}{info.category_from_image && <span className={s.from}>from your photo</span>}</> })
  }
  if (info.parsed_material) parts.push({ key: 'material', node: info.parsed_material })
  if (info.parsed_gender) parts.push({ key: 'gender', node: info.parsed_gender })
  if (info.parsed_size) parts.push({ key: 'size', node: `size ${info.parsed_size}` })
  if (price) parts.push({ key: 'price', node: price })
  for (const x of info.parsed_exclusions ?? []) parts.push({ key: `not-${x}`, node: `not ${x}` })

  if (!parts.length && !changed && !hasPhoto) return null
  return (
    <div className={s.reading}>
      {changed && <span>Read as <strong>{info.processed_query}</strong></span>}
      {!parts.length && !changed && hasPhoto && <span>Matched to your photo</span>}
      {parts.length > 0 && (
        <ul aria-label="What the search understood">
          {parts.map(p => <li key={p.key}>{p.node}</li>)}
        </ul>
      )}
    </div>
  )
}
