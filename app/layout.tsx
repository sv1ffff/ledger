import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/700.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/latin-400.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ledger — quotes that print clean',
  description: 'Write a quote with line items and tax, save it to the database, send a link, and print it as a clean A4 sheet.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon.svg' }
}

export const viewport: Viewport = {
  themeColor: '#EDE3D2',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" data-theme="light">
      <body>{children}</body>
    </html>
  )
}
