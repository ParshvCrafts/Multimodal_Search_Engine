'use client'
import { createContext, useContext, useSyncExternalStore } from 'react'

type Theme = 'dark' | 'light'

interface ThemeContextValue {
  theme: Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'dark', toggle: () => {} })

// The source of truth is the `light` class on <html>, set before paint by the
// inline script in app/layout.tsx from localStorage. Reading it through
// useSyncExternalStore avoids a hydration mismatch (server snapshot is 'dark')
// and never overwrites the stored preference on load.
const EVENT = 'interlace-theme-change'
const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}
const getSnapshot = (): Theme => (document.documentElement.classList.contains('light') ? 'light' : 'dark')
const getServerSnapshot = (): Theme => 'dark'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('light', next === 'light')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#f5f0e8' : '#080808')
    try { localStorage.setItem('interlace-theme', next) } catch { /* storage blocked */ }
    window.dispatchEvent(new Event(EVENT))
  }

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
