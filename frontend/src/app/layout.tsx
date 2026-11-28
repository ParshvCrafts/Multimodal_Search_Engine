import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ThemeProvider } from '@/context/ThemeContext'
import Navbar from '@/components/layout/Navbar'

export const metadata: Metadata = {
  title: 'Interlace - Multimodal Fashion Search',
  description: 'Find exactly what you want. Describe it, photograph it, or just feel it.',
}

// Dark is the default theme; the init script and toggle keep this in sync with light mode.
export const viewport: Viewport = { themeColor: '#080808' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Theme initialiser — runs before page paints, prevents flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('interlace-theme');if(t==='light'){document.documentElement.classList.add('light');var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content','#f5f0e8');}}catch(e){}`
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <Navbar />
          <div style={{ paddingTop: '68px' }}>
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
