import type {Metadata, Viewport} from 'next';
import './globals.css';
import {brand, brandCssVariables} from '../lib/brand';
import {inter, sora} from './fonts';

export const metadata: Metadata = {
  title: {default: `${brand.name} · ${brand.tagline}`, template: `%s · ${brand.name}`},
  description: `${brand.description} ${brand.demoNotice}`,
  applicationName: brand.name,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    {media: '(prefers-color-scheme: light)', color: brand.colors.light.bg},
    {media: '(prefers-color-scheme: dark)', color: brand.colors.dark.bg},
  ],
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="es" className={`${sora.variable} ${inter.variable}`}>
      <head>
        {/* Valores constantes de src/lib/brand.ts, sin entrada de usuario. */}
        <style dangerouslySetInnerHTML={{__html: brandCssVariables()}} />
      </head>
      <body className="min-h-dvh bg-bg font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
