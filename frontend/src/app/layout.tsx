import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/context/ThemeContext'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { SITE_URL } from '@/lib/links'

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' })

const description = 'Search 29,971 ASOS products with words, a photo, or both. An open-source fashion search engine built on FashionCLIP.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Interlace: fashion search by words, photo, or both', template: '%s | Interlace' },
  description,
  openGraph: { type: 'website', siteName: 'Interlace', title: 'Interlace: fashion search by words, photo, or both', description, url: SITE_URL },
  twitter: { card: 'summary_large_image' },
}

// Light is the default theme; the init script and toggle keep this in sync with dark mode.
export const viewport: Viewport = { themeColor: '#eceeed' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        {/* Theme initialiser: runs before the page paints, prevents a flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('interlace-theme')==='dark'){document.documentElement.classList.add('dark');var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content','#17191b');}}catch(e){}`
          }}
        />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <ThemeProvider>
          <Navbar />
          {children}
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
