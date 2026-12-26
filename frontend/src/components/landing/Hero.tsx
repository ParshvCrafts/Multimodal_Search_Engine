'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ProductCard from '@/components/search/ProductCard'
import SearchField from '@/components/search/SearchField'
import { dyePage, SAMPLE, toDye } from '@/lib/dye'
import { setPendingPhoto } from '@/lib/photo'
import { CAPTURED, TEXT_SEARCHES } from '@/lib/showcase'
import s from './Landing.module.css'

export default function Hero() {
  const router = useRouter()
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const search = TEXT_SEARCHES[active]

  // The page wears the colour the engine read from the shown search.
  useEffect(() => { dyePage(search.color) }, [search.color])

  const submit = () => {
    setPendingPhoto(photo)
    const q = query.trim()
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
  }

  return (
    <section className={s.hero}>
      <div className="wrap">
        <h1 className={s.title}><span>Say it.</span> <span>Show it.</span> <span>Find it.</span></h1>
        <p className={s.lede}>Search 29,971 ASOS products with words, a photo, or both.</p>
        <div className={s.heroField}>
          <SearchField query={query} onQueryChange={setQuery} photo={photo} onPhotoChange={setPhoto} onSubmit={submit} />
        </div>

        <div className={s.examples} role="group" aria-label="Example searches">
          {TEXT_SEARCHES.map((t, i) => (
            <button key={t.query} type="button" className="chip" aria-pressed={i === active} onClick={() => setActive(i)}>
              <span className="swatch" style={{ '--sample': SAMPLE[toDye(t.color)] } as React.CSSProperties} />
              {t.query}
            </button>
          ))}
        </div>
      </div>

      <div className={`wrap ${s.railHead}`}>
        <p aria-live="polite">Results for <strong>{search.query}</strong></p>
        <Link href={`/search?q=${encodeURIComponent(search.query)}`} className={s.more}>See all</Link>
      </div>
      <div className={`wrap ${s.rail} rail-in`} key={search.query} data-qa-scroll>
        {search.results.slice(0, 5).map((p, i) => (
          <ProductCard key={p.sku} product={p} index={i} priority sizes="(max-width: 48rem) 44vw, 19vw" />
        ))}
      </div>
      <p className={`wrap ${s.provenance}`}>Real results from the live engine, saved {CAPTURED}.</p>
    </section>
  )
}
