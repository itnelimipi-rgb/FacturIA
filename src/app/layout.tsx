import type {Metadata, Viewport} from 'next';
import './globals.css';
import {brand, brandCssVariables} from '../lib/brand';
import {ThemeProvider} from '../components/ui/Theme';
import {hanken} from './fonts';

export const metadata: Metadata = {
  title: {default: `${brand.name} · Facturas por chat para florícolas`, template: `%s · ${brand.name}`},
  description: brand.description,
  applicationName: brand.name,
};

export const viewport: Viewport = {width: 'device-width', initialScale: 1};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="es-MX" className={hanken.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{__html: brandCssVariables()}} />
      </head>
      <body><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
