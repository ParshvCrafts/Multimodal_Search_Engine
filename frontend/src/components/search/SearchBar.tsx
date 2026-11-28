'use client'
import { useEffect, useRef, useState } from 'react'
import type { SearchMode } from '@/lib/types'

interface Props {
  onSearch: (query: string, imageFile?: File) => void
  loading: boolean
  /** Text to show in the field; changes from outside (example chips, URL) replace it. */
  query: string
  onQueryChange: (q: string) => void
}

const MODE_LABEL: Record<SearchMode, string> = { text: 'Text', image: 'Image', multimodal: 'Text + image' }

export default function SearchBar({ onSearch, loading, query, onQueryChange }: Props) {
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const hasText = query.trim().length > 0
  const mode: SearchMode = hasText && imageFile ? 'multimodal' : imageFile ? 'image' : 'text'

  // One object URL per chosen file, revoked when it changes or on unmount.
  useEffect(() => {
    if (!imageFile) return
    const url = URL.createObjectURL(imageFile)
    // Mirrors the external object URL into state; cleanup revokes it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [imageFile])

  const chooseImage = (file: File | undefined | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setFileError('That file is not an image. Use a JPEG, PNG or WebP photo.')
      return
    }
    setFileError(null)
    setImageFile(file)
  }

  const clearImage = () => {
    setImageFile(null)
    setPreviewUrl(null)
    // Reset the input so choosing the same file again still fires onChange.
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleSubmit = () => {
    if (loading || (!hasText && !imageFile)) return
    onSearch(query.trim(), imageFile ?? undefined)
  }

  return (
    <div className="page-gutter" style={{ padding: '48px 56px 32px', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-hard)' }}>
      <h1 style={{
        fontFamily: "'Georgia', serif",
        fontSize: '32px',
        fontWeight: 300,
        color: 'var(--text-primary)',
        marginBottom: '28px',
        letterSpacing: '-0.01em',
        lineHeight: 1.2,
      }}>
        Find it with <em style={{ fontStyle: 'italic', color: 'var(--accent-soft)' }}>words, images,</em> or both.
      </h1>

      <form
        role="search"
        className={`searchbar-row${dragging ? ' dragging' : ''}`}
        onSubmit={e => { e.preventDefault(); handleSubmit() }}
        onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
        onDrop={e => { e.preventDefault(); setDragging(false); chooseImage(e.dataTransfer.files[0]) }}
        style={{
          display: 'flex',
          width: '100%',
          border: '1px solid var(--border-soft)',
          background: 'var(--bg-card)',
        }}
      >
        {/* Chosen image: thumbnail + remove, so the visitor sees what they are searching with */}
        {imageFile && previewUrl && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 4px 8px 10px', flexShrink: 0 }}>
            <img
              src={previewUrl}
              alt={`Search image: ${imageFile.name}`}
              style={{ width: '40px', height: '52px', objectFit: 'cover', display: 'block', border: '1px solid var(--border-soft)' }}
            />
            <button
              type="button"
              onClick={clearImage}
              aria-label="Remove image"
              title="Remove image"
              className="btn-ghost"
              style={{
                width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'transparent', border: '1px solid var(--border-soft)', borderRadius: '50%',
                color: 'var(--text-secondary)', cursor: 'pointer', padding: 0,
              }}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M1 1l8 8M9 1l-8 8" /></svg>
            </button>
          </div>
        )}

        <input
          type="search"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          onPaste={e => {
            const file = Array.from(e.clipboardData.files).find(f => f.type.startsWith('image/'))
            if (file) { e.preventDefault(); chooseImage(file) }
          }}
          aria-label="Search query"
          enterKeyHint="search"
          placeholder={imageFile ? 'Add words to refine, e.g. "in black"' : 'Describe it, or drop a photo here'}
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

        {/* Mode indicator: what the engine will embed */}
        <div aria-live="polite" style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: '7px',
          fontSize: '11px',
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: 'var(--text-secondary)',
          borderLeft: '1px solid var(--border-hard)',
          flexShrink: 0,
          whiteSpace: 'nowrap',
        }}>
          <span aria-hidden="true" style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: mode === 'text' ? 'var(--text-dim)' : 'var(--accent)',
            flexShrink: 0,
            transition: 'background 0.3s',
          }} />
          <span className="sr-only">Search mode: </span>{MODE_LABEL[mode]}
        </div>

        <div className="divider" style={{ width: '1px', background: 'var(--border-hard)', flexShrink: 0 }} />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="btn-ghost"
          aria-label={imageFile ? 'Change image' : 'Upload an image to search with'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '18px 22px',
            fontSize: '12px',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            border: 'none',
            background: 'transparent',
            whiteSpace: 'nowrap',
            transition: 'color 0.2s',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="15" rx="1" /><circle cx="9" cy="11" r="2" /><path d="M21 17l-5-5-9 8" />
          </svg>
          {imageFile ? 'Change' : 'Image'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden="true"
          style={{ display: 'none' }}
          onChange={e => chooseImage(e.target.files?.[0])}
        />

        <button
          type="submit"
          disabled={loading || (!hasText && !imageFile)}
          className="btn-solid"
          style={{
            padding: '18px 32px',
            background: 'var(--text-primary)',
            opacity: loading || (!hasText && !imageFile) ? 0.55 : 1,
            fontSize: '12px',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: 'var(--bg-primary)',
            border: 'none',
            cursor: loading ? 'progress' : (!hasText && !imageFile) ? 'not-allowed' : 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Searching' : 'Search'}
        </button>
      </form>

      {fileError && (
        <p role="alert" style={{ marginTop: '10px', fontSize: '13px', color: 'var(--danger)' }}>{fileError}</p>
      )}
    </div>
  )
}
