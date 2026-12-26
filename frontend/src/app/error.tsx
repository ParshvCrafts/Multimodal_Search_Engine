'use client'
import { useEffect } from 'react'
import Link from 'next/link'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('[interlace] page error', error.digest ?? '', error) }, [error])
  return (
    <main id="main" className="wrap page-note">
      <h1>This page did not load</h1>
      <p>The free server sleeps when nobody uses it and takes a few minutes to wake. Try again shortly.</p>
      <div>
        <button type="button" className="btn btn-dye" onClick={reset}>Try again</button>
        <Link className="btn btn-line" href="/">Go to the home page</Link>
      </div>
    </main>
  )
}
