import '@fontsource/anton/400.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import './globals.css'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Thi Chau, Senior QA Engineer',
  description: 'An interactive 3D portfolio. Click the laptop, the server, the broken rice bowl and the bug spray to see how Thi Chau tests software.',
}
export const viewport: Viewport = { themeColor: '#f0c245', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
