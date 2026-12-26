'use client'
import { useState } from 'react'
import { photoSrcSet, photoUrl } from '@/lib/photo'

interface Props {
  src?: string
  alt: string
  /** CSS `sizes`: how wide the photo is shown, so the browser picks a small file. */
  sizes: string
  priority?: boolean
}

// Raw <img> for ASOS CDN images (D-11) with a placeholder when the URL is
// empty or the CDN returns an error (hot-linked URLs can rotate).
export default function ProductImage({ src, alt, sizes, priority }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return <div className="photo-missing" role="img" aria-label={alt || 'Photo unavailable'}>Photo unavailable</div>
  }
  return (
    <img
      // An image can fail before hydration attaches onError; check once mounted.
      ref={el => { if (el?.complete && el.naturalWidth === 0 && el.currentSrc) setFailedSrc(src) }}
      src={photoUrl(src, 640)}
      srcSet={photoSrcSet(src)}
      sizes={sizes}
      alt={alt}
      width={634}
      height={808}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  )
}
