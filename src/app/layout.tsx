import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/400.css'
import 'lenis/dist/lenis.css'
import './globals.css'
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { catalog, initialLocale, site } from '@/config/site'

const siteBase = /^https?:\/\/[^/]+/.test(site.url) ? new URL(site.url) : undefined
const deploymentHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
const metadataBase =
  siteBase ??
  new URL(
    deploymentHost ? 'https://' + deploymentHost : 'http://localhost:' + (process.env.PORT || 3000),
  )
const socialImage = siteBase
  ? new URL('/stills/wide-city.webp', siteBase).href
  : '/stills/wide-city.webp'

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: site.name + '™ — ' + catalog.en.title,
    template: '%s — ' + site.name + '™',
  },
  description: catalog.en.description,
  alternates: siteBase ? { canonical: '/' } : undefined,
  openGraph: {
    title: site.name + '™ — ' + catalog.en.title,
    description: catalog.en.description,
    type: 'website',
    siteName: site.name + '™',
    images: [{ url: socialImage, alt: 'Strata creative studio, Impossible Geometry' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: site.name + '™ — ' + catalog.en.title,
    description: catalog.en.description,
    images: [socialImage],
  },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const isProduction = process.env.VERCEL_ENV === 'production'

  return (
    <html lang={initialLocale}>
      <body>
        {children}

        {/* Collect analytics and performance metrics only in production. */}
        {isProduction && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  )
}
