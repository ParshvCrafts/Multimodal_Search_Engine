'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'
import Link from 'next/link'

// Shown when a page throws, most often because the free-tier backend is asleep
// (cold start takes 3-5 minutes). Server error messages are redacted in
// production, so the copy explains the likely cause instead of echoing it.
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main style={{ minHeight: '60vh', padding: '96px 24px', background: 'var(--bg-primary)', color: 'var(--text-primary)', textAlign: 'center' }}>
      <h1 style={{ fontFamily: "'Georgia', serif", fontWeight: 300, fontSize: '32px', marginBottom: '16px' }}>
        Something went wrong
      </h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.7, maxWidth: '480px', margin: '0 auto 32px' }}>
        The search engine may be waking up. Free hosting sleeps when idle and takes a few minutes to start.
      </p>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => unstable_retry()}
          style={{ padding: '12px 28px', background: 'var(--accent)', color: 'var(--bg-primary)', border: 'none', fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', cursor: 'pointer' }}
        >
          Try again
        </button>
        <Link
          href="/"
          style={{ padding: '12px 28px', border: '1px solid var(--border-soft)', color: 'var(--text-primary)', fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', textDecoration: 'none' }}
        >
          Home
        </Link>
      </div>
    </main>
  )
}
