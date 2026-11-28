'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Props { name: string; category: string; gender: string }

export default function Breadcrumb({ name, category, gender }: Props) {
  const router = useRouter()
  return (
    <div className="page-gutter" style={{
      padding: '20px 56px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      borderBottom: '1px solid var(--border-hard)',
      background: 'var(--bg-primary)',
      flexWrap: 'wrap',
    }}>
      <button
        type="button"
        onClick={() => {
          let sameOrigin = false
          try { sameOrigin = !!document.referrer && new URL(document.referrer).origin === window.location.origin } catch {}
          if (window.history.length <= 1 || !sameOrigin) router.push('/search')
          else router.back()
        }}
        style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          fontSize: '12px', letterSpacing: '0.15em', textTransform: 'uppercase',
          color: 'var(--text-secondary)', cursor: 'pointer', background: 'none', border: 'none',
          transition: 'color 0.2s', padding: 0,
        }}
      >
        <span style={{ fontSize: '14px' }}>&#8592;</span> Back to results
      </button>
      {[
        { text: gender, href: `/search?q=${encodeURIComponent(gender)}` },
        { text: category, href: `/search?q=${encodeURIComponent(`${gender} ${category}`)}` },
        { text: name, href: null },
      ].map(({ text, href }, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span aria-hidden="true" style={{ color: 'var(--text-dim)', fontSize: '10px' }}>&#8250;</span>
          {href ? (
            <Link href={href} style={{
              fontSize: '12px', letterSpacing: '0.12em', textTransform: 'uppercase',
              color: 'var(--text-secondary)', textDecoration: 'none',
            }}>
              {text}
            </Link>
          ) : (
            <span style={{ fontSize: '12px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
              {text}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}
