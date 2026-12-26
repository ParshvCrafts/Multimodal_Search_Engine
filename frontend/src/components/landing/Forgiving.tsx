'use client'
import { useState } from 'react'
import ProductCard from '@/components/search/ProductCard'
import { SAMPLE, toDye } from '@/lib/dye'
import { FORGIVING_SEARCHES } from '@/lib/showcase'
import s from './Landing.module.css'

const LABEL: Record<string, string> = { 'pinc blazr': 'Typos', 'robe rouge': 'French', 'vestido rojo': 'Spanish', 'kleid rot': 'German' }

export default function Forgiving() {
  const [active, setActive] = useState(0)
  const search = FORGIVING_SEARCHES[active]
  const dye = toDye(search.color)

  return (
    <section className={`wrap ${s.section} ${s.forgive}`} data-dye={dye}>
      <h2>Spelling is optional. <span>So is English.</span></h2>
      <div className={s.forgiving}>
        <div>
          <div className={s.phrases} role="group" aria-label="Try a misspelled or foreign search">
            {FORGIVING_SEARCHES.map((f, i) => (
              <button key={f.query} type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
                <span className={s.phrase}>{f.query}</span><span className={s.lang}>{LABEL[f.query]}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className={s.understood} aria-live="polite">
            Understood as <span className="swatch" style={{ '--sample': SAMPLE[dye] } as React.CSSProperties} /><strong>{search.color}</strong> in <strong>{search.category}</strong>
          </p>
          <div className={`${s.trio} rail-in`} key={search.query}>
            {search.results.slice(0, 3).map((p, i) => (
              <ProductCard key={p.sku} product={p} index={i} sizes="(max-width: 48rem) 30vw, 20vw" />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
