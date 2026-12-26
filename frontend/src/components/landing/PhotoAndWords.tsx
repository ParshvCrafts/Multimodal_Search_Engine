'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ProductImage from '@/components/common/ProductImage'
import ProductCard from '@/components/search/ProductCard'
import { SAMPLE, toDye } from '@/lib/dye'
import { photoAsFile, setPendingPhoto } from '@/lib/photo'
import { PHOTO_SEARCHES, PHOTO_SOURCE } from '@/lib/showcase'
import s from './Landing.module.css'

export default function PhotoAndWords() {
  const router = useRouter()
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const search = PHOTO_SEARCHES[active]

  // Load the example photo as a real upload, then run the same search live.
  const tryLive = async () => {
    setBusy(true)
    setError(false)
    try {
      setPendingPhoto(await photoAsFile(PHOTO_SOURCE.image_url, 'cream-cable-knit-jumper.jpg'))
      router.push(`/search?q=${encodeURIComponent(search.query)}`)
    } catch {
      setError(true)
      setBusy(false)
    }
  }

  return (
    <section className={`wrap ${s.section}`} data-dye={toDye(search.color)}>
      <div className={s.sectionHead}>
        <h2>This jumper, but <span className={s.dyed}>{search.query}</span></h2>
        <p>Add a photo and say what to change. The photo sets the garment, your words set the color.</p>
      </div>
      <div className={s.edit}>
        <div className={s.source}>
          <div className={`photo ${s.sourcePhoto}`}>
            <ProductImage src={PHOTO_SOURCE.image_url} alt="Search photo: a woman in sunglasses wearing a cream cable-knit jumper" sizes="(max-width: 64rem) 90vw, 32vw" />
          </div>
          <div className={s.dyes} role="group" aria-label="Change the color">
            {PHOTO_SEARCHES.map((p, i) => (
              <button key={p.query} type="button" className="chip" aria-pressed={i === active} onClick={() => setActive(i)}>
                <span className="swatch" style={{ '--sample': SAMPLE[toDye(p.color)] } as React.CSSProperties} />{p.query}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className={`${s.editGrid} rail-in`} key={search.query}>
            {search.results.slice(0, 6).map((p, i) => (
              <ProductCard key={p.sku} product={p} index={i} sizes="(max-width: 48rem) 44vw, 20vw" />
            ))}
          </div>
          <div className={s.editCta}>
            <button type="button" className="btn btn-dye" onClick={tryLive} disabled={busy}>{busy ? 'Loading the photo' : 'Run this search live'}</button>
            {error && <p role="alert">The example photo did not load. Upload any photo on the search page instead.</p>}
          </div>
        </div>
      </div>
    </section>
  )
}
