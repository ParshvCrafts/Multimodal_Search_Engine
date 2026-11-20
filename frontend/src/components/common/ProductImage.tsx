'use client'
import { useState } from 'react'

interface Props {
  src?: string
  alt: string
  style?: React.CSSProperties
}

// Raw <img> for ASOS CDN images (D-11) with a placeholder when the URL is
// empty or the CDN returns an error (hot-linked URLs can rotate).
export default function ProductImage({ src, alt, style }: Props) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div role="img" aria-label={alt} style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-secondary)' }}>
        <span style={{ fontSize: '10px', letterSpacing: '0.18em', color: 'var(--text-dim)', textTransform: 'uppercase' }}>No Image</span>
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }}
    />
  )
}
