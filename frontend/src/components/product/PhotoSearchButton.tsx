'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PhotoIcon } from '@/components/common/Icons'
import { photoAsFile, setPendingPhoto } from '@/lib/photo'
import s from './Product.module.css'

/** Start a photo search from this product, so the visitor can add "in pink" and go. */
export default function PhotoSearchButton({ imageUrl, sku }: { imageUrl: string; sku: string }) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')

  const go = async () => {
    setState('busy')
    try {
      setPendingPhoto(await photoAsFile(imageUrl, `${sku}.jpg`))
      router.push('/search')
    } catch (err) {
      console.error('[interlace] product photo could not be loaded for search', sku, err)
      setState('failed')
    }
  }

  return (
    <>
      <button type="button" className="btn btn-line" onClick={go} disabled={state === 'busy'}>
        <PhotoIcon />{state === 'busy' ? 'Loading photo' : 'Search with this photo'}
      </button>
      {state === 'failed' && <p role="alert" className={s.alert}>That photo did not load. Try again in a moment.</p>}
    </>
  )
}
