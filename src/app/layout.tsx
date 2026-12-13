
import type { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SOLARIS — Explore Beyond What You Know',
  description:
    'Interactive mobile-first 3D Solar System planetarium with real Blender planetary models, scientific telemetry, light-year calculator, planet comparison, and astronomy quiz.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SOLARIS',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#03050d',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      style={{
        '--font-sans': 'Arial, Helvetica, sans-serif',
        '--font-display': 'Arial, Helvetica, sans-serif',
        '--font-mono': 'ui-monospace, SFMono-Regular, Menlo, monospace',
      } as React.CSSProperties}
    >
      <body className="bg-[#03050d] font-sans text-white antialiased">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
