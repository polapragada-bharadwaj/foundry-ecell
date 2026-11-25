import type { Metadata } from 'next'
import { Schibsted_Grotesk, Newsreader } from 'next/font/google'
import './globals.css'

// Self-hosted at build time by next/font (no runtime request to Google).
// Schibsted Grotesk: headings and body. Newsreader italic: the gold accent phrases.
const sans = Schibsted_Grotesk({
  subsets: ['latin'],
  variable: '--font-schibsted',
  display: 'swap',
})

const serif = Newsreader({
  subsets: ['latin'],
  style: ['italic'],
  variable: '--font-newsreader',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Foundry — IIM Trichy E-Cell Network',
  description: 'The stakeholder collaboration platform for the Entrepreneurship Cell at IIM Tiruchirappalli.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  )
}
