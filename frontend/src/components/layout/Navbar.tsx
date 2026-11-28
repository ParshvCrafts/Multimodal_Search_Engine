'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from '@/hooks/useTheme'

const NAV_LINKS = [
  { label: 'Collections', href: '/search' },
  { label: 'About', href: '/#about' },
  { label: 'Technology', href: '/#features' },
]

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const pathname = usePathname()
  const onSearch = pathname === '/search'

  return (
    <nav aria-label="Main" className="site-nav" style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 56px', height: '68px',
      background: 'var(--nav-bg)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border-hard)',
      transition: 'background 0.3s',
    }}>
      <Link href="/" aria-label="Interlace home" style={{
        fontFamily: "'Georgia', serif",
        fontSize: '17px',
        letterSpacing: '0.45em',
        textTransform: 'uppercase',
        fontWeight: 300,
        color: 'var(--text-primary)',
        textDecoration: 'none',
        padding: '10px 0',
      }}>
        Interlace
      </Link>

      <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: '28px' }}>
        {NAV_LINKS.map(({ label, href }) => (
          <Link key={label} href={href} className="nav-link" style={{
            fontSize: '13px',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            transition: 'color 0.2s',
          }}>
            {label}
          </Link>
        ))}

        <Link
          href="/search"
          className="btn-solid"
          aria-current={onSearch ? 'page' : undefined}
          style={{
            fontSize: '13px',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: 'var(--bg-primary)',
            background: 'var(--text-primary)',
            padding: '10px 24px',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          Search
        </Link>

        <button
          type="button"
          onClick={toggle}
          className="theme-toggle"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'var(--surface-raised)',
            border: '1px solid var(--border-strong)',
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'background 0.3s, border-color 0.3s',
            flexShrink: 0,
          }}
        >
          {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
        </button>
      </div>
    </nav>
  )
}
