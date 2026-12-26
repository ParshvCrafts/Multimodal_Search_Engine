'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MoonIcon, SunIcon } from '@/components/common/Icons'
import { useTheme } from '@/context/ThemeContext'
import { REPO_URL } from '@/lib/links'
import s from './Layout.module.css'

export default function Navbar() {
  const { theme, toggle } = useTheme()
  const onSearch = usePathname() === '/search'
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <header className={s.header}>
      <nav aria-label="Main" className={`wrap ${s.nav}`}>
        <Link href="/" className={s.brand} aria-label="Interlace home">Interlace</Link>
        <div className={s.links}>
          <Link href="/#how" className={s.link}>How it works</Link>
          <a href={REPO_URL} className={s.link} target="_blank" rel="noopener">GitHub</a>
          <Link href="/search" className={s.link} data-always aria-current={onSearch ? 'page' : undefined}>Search</Link>
          <button type="button" onClick={toggle} className={s.theme} aria-label={label} title={label}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </nav>
    </header>
  )
}
