'use client'
import { useEffect, useRef, useState } from 'react'
import { CloseIcon, PhotoIcon, SearchIcon } from '@/components/common/Icons'
import s from './SearchField.module.css'

interface Props {
  query: string
  onQueryChange: (q: string) => void
  photo: File | null
  onPhotoChange: (f: File | null) => void
  onSubmit: () => void
  loading?: boolean
  placeholder?: string
}

/** The one search box: words, a photo (pick, drop or paste), or both. */
export default function SearchField({ query, onQueryChange, photo, onPhotoChange, onSubmit, loading = false, placeholder }: Props) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const empty = !query.trim() && !photo

  // One object URL per chosen file, revoked when it changes or on unmount.
  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    // Mirrors the external object URL into state; cleanup revokes it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(url)
    return () => { URL.revokeObjectURL(url); setPreviewUrl(null) }
  }, [photo])

  const choose = (file: File | undefined | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setFileError('That file is not a photo. Use a JPEG, PNG or WebP.')
      return
    }
    setFileError(null)
    onPhotoChange(file)
    inputRef.current?.focus()
  }

  const clearPhoto = () => {
    onPhotoChange(null)
    // Reset the input so choosing the same file again still fires onChange.
    if (fileRef.current) fileRef.current.value = ''
    inputRef.current?.focus()
  }

  return (
    <div>
      <form
        role="search"
        className={s.field}
        data-dragging={dragging || undefined}
        onSubmit={e => {
          e.preventDefault()
          if (empty) inputRef.current?.focus()
          else if (!loading) onSubmit()
        }}
        onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }}
        onDrop={e => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]) }}
      >
        {photo && previewUrl && (
          <div className={s.preview}>
            <img src={previewUrl} alt={`Your photo: ${photo.name}`} />
            <button type="button" onClick={clearPhoto} aria-label="Remove photo"><CloseIcon /></button>
          </div>
        )}
        <input
          ref={inputRef}
          className={s.input}
          type="search"
          value={query}
          maxLength={500}
          onChange={e => onQueryChange(e.target.value)}
          onPaste={e => {
            const file = Array.from(e.clipboardData.files).find(f => f.type.startsWith('image/'))
            if (file) { e.preventDefault(); choose(file) }
          }}
          aria-label="Describe what you want"
          enterKeyHint="search"
          placeholder={photo ? 'Add words, like "in pink"' : placeholder ?? 'Describe it, or drop a photo here'}
        />
        <button type="button" className={s.photoBtn} onClick={() => fileRef.current?.click()}>
          <PhotoIcon /><span>{photo ? 'Change photo' : 'Add photo'}</span>
        </button>
        <input
          ref={fileRef} type="file" accept="image/*" hidden tabIndex={-1}
          onChange={e => choose(e.target.files?.[0])}
        />
        <button type="submit" className={`btn btn-dye ${s.submit}`} disabled={loading}>
          <SearchIcon /><span>{loading ? 'Searching' : 'Search'}</span>
        </button>
        {dragging && <div className={s.drop}>Drop the photo to search with it</div>}
      </form>
      {fileError && <p role="alert" className={s.error}>{fileError}</p>}
    </div>
  )
}
