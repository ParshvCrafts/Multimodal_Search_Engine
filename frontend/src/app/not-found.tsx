import Link from 'next/link'

export default function NotFound() {
  return (
    <main style={{ minHeight: '60vh', padding: '96px 24px', background: 'var(--bg-primary)', color: 'var(--text-primary)', textAlign: 'center' }}>
      <h1 style={{ fontFamily: "'Georgia', serif", fontWeight: 300, fontSize: '32px', marginBottom: '16px' }}>
        Not found
      </h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.7, marginBottom: '32px' }}>
        This product or page does not exist in the catalog.
      </p>
      <Link
        href="/search"
        style={{ padding: '12px 28px', background: 'var(--accent)', color: 'var(--bg-primary)', fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', textDecoration: 'none' }}
      >
        Search products
      </Link>
    </main>
  )
}
