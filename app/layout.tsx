import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Caveat, Urbanist } from 'next/font/google'
import './globals.css'

// Self-hosted at build time by next/font; exposed as --font-urbanist and used via the --font-sans token.
const urbanist = Urbanist({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-urbanist',
  display: 'swap',
})

// Handwriting, only for the Explore title (--font-hand).
const caveat = Caveat({
  subsets: ['latin', 'latin-ext'],
  weight: '700',
  variable: '--font-caveat',
  display: 'swap',
})

export const metadata: Metadata = {
  title: "Eventloop — what's on in Madrid tonight",
  description:
    'Find small events in Madrid by vibe: tonight, tomorrow or this weekend.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f6f5f4',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${urbanist.variable} ${caveat.variable}`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
