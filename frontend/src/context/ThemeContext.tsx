'use client'
import { createContext, useContext, useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'light', toggle: () => {} })

export const THEME_COLOR: Record<Theme, string> = { light: '#eceeed', dark: '#17191b' }

// The source of truth is the `dark` class on <html>, set before paint by the
// inline script in app/layout.tsx from localStorage. Reading it through
// useSyncExternalStore avoids a hydration mismatch (server snapshot is 'light')
// and never overwrites the stored preference on load.
const EVENT = 'interlace-theme-change'
const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}
const getSnapshot = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')
const getServerSnapshot = (): Theme => 'light'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[next])
    try { localStorage.setItem('interlace-theme', next) } catch { /* storage blocked */ }
    window.dispatchEvent(new Event(EVENT))
  }

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
