import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Urbanist } from 'next/font/google'
import './globals.css'

// Self-hosted at build time by next/font; exposed as --font-urbanist and used via the --font-sans token.
const urbanist = Urbanist({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-urbanist',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: "Eventloop — what's on in Madrid tonight", template: '%s · Eventloop' },
  description:
    'Find small events in Madrid by vibe: tonight, tomorrow or this weekend.',
  icons: {
    icon: [
      { url: '/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#fefbfc',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={urbanist.variable}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
