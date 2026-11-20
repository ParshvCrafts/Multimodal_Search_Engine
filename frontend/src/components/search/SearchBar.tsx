'use client'
import { useRef, useState } from 'react'
import type { SearchMode } from '@/lib/types'

interface Props {
  onSearch: (query: string, imageFile?: File) => void
  loading: boolean
  initialQuery?: string
}

export default function SearchBar({ onSearch, loading, initialQuery = '' }: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const hasText = query.trim().length > 0
  const mode: SearchMode = hasText && imageFile ? 'multimodal' : imageFile ? 'image' : 'text'

  const modeDotColor = {
    text: 'var(--accent)',
    image: 'var(--text-secondary)',
    multimodal: 'var(--accent-soft)',
  }[mode]

  const modeLabel = { text: 'Text', image: 'Image', multimodal: 'Multimodal' }[mode]

  const handleSubmit = () => {
    if (loading || (!hasText && !imageFile)) return
    onSearch(query.trim(), imageFile ?? undefined)
  }

  const clearImage = () => {
    setImageFile(null)
    // Reset the input so choosing the same file again still fires onChange.
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="page-gutter" style={{ padding: '48px 56px 32px', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-hard)' }}>
      <div style={{ fontSize: '11px', letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '18px' }}>
        Search
      </div>
      <h1 style={{
        fontFamily: "'Georgia', serif",
        fontSize: '32px',
        fontWeight: 300,
        color: 'var(--text-primary)',
        marginBottom: '28px',
        letterSpacing: '-0.01em',
      }}>
        Find it with <em style={{ fontStyle: 'italic', color: 'var(--accent-soft)' }}>words, images,</em> or both.
      </h1>

      <div className="searchbar-row" style={{
        display: 'flex',
        width: '100%',
        border: '1px solid var(--border-soft)',
        background: 'var(--bg-card)',
      }}>
        {/* Text input */}
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) handleSubmit() }}
          aria-label="Search query"
          placeholder="Describe what you are looking for..."
          style={{
            flex: 1,
            minWidth: 0,
            padding: '18px 24px',
            fontFamily: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
            fontStyle: 'italic',
            fontSize: '17px',
            color: 'var(--text-primary)',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            letterSpacing: '0.01em',
          }}
        />

        {/* Mode indicator */}
        <div aria-live="polite" style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: '7px',
          fontSize: '11px',
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: 'var(--text-dim)',
          borderLeft: '1px solid var(--border-hard)',
          flexShrink: 0,
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: modeDotColor,
            flexShrink: 0,
            transition: 'background 0.3s',
          }} />
          {modeLabel}
        </div>

        <div style={{ width: '1px', background: 'var(--border-hard)', flexShrink: 0 }} />

        {/* Image upload button */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label={imageFile ? `Change image (${imageFile.name})` : 'Upload an image to search with'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '18px 22px',
            fontSize: '12px',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: imageFile ? 'var(--accent)' : 'var(--text-dim)',
            cursor: 'pointer',
            border: 'none',
            background: 'transparent',
            whiteSpace: 'nowrap',
            transition: 'color 0.2s',
          }}
        >
          {imageFile ? `${imageFile.name.slice(0, 14)}...` : 'Upload Image'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={e => setImageFile(e.target.files?.[0] ?? null)}
        />

        {/* Clear image button */}
        {imageFile && (
          <button
            type="button"
            onClick={clearImage}
            aria-label="Remove image"
            style={{
              padding: '0 12px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-dim)',
              cursor: 'pointer',
              fontSize: '14px',
              transition: 'color 0.2s',
            }}
          >
            x
          </button>
        )}

        {/* Submit */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          style={{
            padding: '18px 32px',
            background: loading ? 'var(--text-dim)' : 'var(--text-primary)',
            fontSize: '12px',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: 'var(--bg-primary)',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            whiteSpace: 'nowrap',
            transition: 'background 0.2s',
          }}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

    </div>
  )
}
