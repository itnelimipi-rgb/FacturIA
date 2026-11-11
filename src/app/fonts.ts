import {Inter, Sora} from 'next/font/google';

// Solo lo importa layout.tsx: las funciones de next/font únicamente corren dentro del compilador de Next,
// así que nada que se pruebe con node:test debe importar este archivo.
export const sora = Sora({subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-sora', display: 'swap'});
export const inter = Inter({subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-inter', display: 'swap'});
