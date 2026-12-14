import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/400.css'
import 'lenis/dist/lenis.css'
import './globals.css'
import { initialLocale } from '@/config/site'
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={initialLocale}>
      <body>{children}</body>
    </html>
  )
}
