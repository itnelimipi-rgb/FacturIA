import localFont from 'next/font/local';

export const hanken = localFont({
  src: [
    {path: './fonts/hanken-grotesk-400.woff2', weight: '400'},
    {path: './fonts/hanken-grotesk-500.woff2', weight: '500'},
    {path: './fonts/hanken-grotesk-600.woff2', weight: '600'},
    {path: './fonts/hanken-grotesk-700.woff2', weight: '700'},
  ],
  variable: '--font-hanken',
  display: 'swap',
});
