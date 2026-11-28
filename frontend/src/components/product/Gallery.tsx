'use client'
import { useState } from 'react'

interface Props {
  imageUrls: string[]
  imageUrl?: string
  score?: number
  productName: string
}

export default function Gallery({ imageUrls, imageUrl, score, productName }: Props) {
  const [activeThumb, setActiveThumb] = useState(0)
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const thumbs = (imageUrl
    ? [imageUrl, ...imageUrls.filter(u => u && u !== imageUrl)]
    : imageUrls.filter(Boolean)
  ).slice(0, 4)
  const markFailed = (url: string) => setFailed(prev => new Set(prev).add(url))
  const activeUrl = thumbs[activeThumb]

  return (
    <div className="page-gutter" style={{ padding: '40px 40px 40px 56px', background: 'var(--bg-primary)' }}>
      {/* Main image: 86% width, 3/4 aspect ratio */}
      <div style={{
        width: '86%',
        aspectRatio: '3/4',
        background: 'var(--bg-card)',
        position: 'relative',
        border: '1px solid var(--border-hard)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {activeUrl && !failed.has(activeUrl) ? (
          <img
            src={activeUrl}
            alt={productName}
            onError={() => markFailed(activeUrl)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <span style={{ fontSize: '11px', letterSpacing: '0.18em', color: 'var(--text-dim)', textTransform: 'uppercase' }}>No Image</span>
        )}

        {/* Match score badge - top left */}
        {score !== undefined && (
          <div style={{
            position: 'absolute', top: '16px', left: '16px',
            fontSize: '10px', letterSpacing: '0.12em', textTransform: 'uppercase',
            background: 'color-mix(in srgb, var(--bg-primary) 88%, transparent)', color: 'var(--accent)',
            padding: '5px 10px', border: '1px solid var(--accent-line)', zIndex: 2,
            pointerEvents: 'none',
          }}>
            {Math.round(score * 100)}% match
          </div>
        )}
      </div>

      {/* Thumbnails (real images only) */}
      {thumbs.length > 1 && (
        <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
          {thumbs.map((url, i) => (
            <button
              type="button"
              key={url}
              aria-label={`Show image ${i + 1}`}
              aria-pressed={activeThumb === i}
              onClick={() => setActiveThumb(i)}
              style={{
                // Shrinks on narrow screens instead of overflowing the page.
                width: '92px',
                minWidth: 0,
                flex: '0 1 92px',
                aspectRatio: '3/4',
                background: 'var(--bg-card)',
                border: `1px solid ${activeThumb === i ? 'var(--accent)' : 'var(--border-hard)'}`,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'border-color 0.2s',
                overflow: 'hidden',
                padding: 0,
              }}
            >
              {!failed.has(url) && (
                <img src={url} alt="" onError={() => markFailed(url)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
