const light = {
  bg: '#FFFFFF', surface: '#F5F5F5', ink: '#000000', muted: '#525252', line: '#E0E0E0', edge: '#8A8A8A',
  success: '#15803D', successBg: '#F0FDF4', warning: '#B45309', warningBg: '#FFFBEB', danger: '#B91C1C', dangerBg: '#FEF2F2',
};

type BrandColors = Record<keyof typeof light, string>;

const dark: BrandColors = {
  bg: '#000000', surface: '#141414', ink: '#FFFFFF', muted: '#A3A3A3', line: '#2A2A2A', edge: '#6B6B6B',
  success: '#4ADE80', successBg: '#12271A', warning: '#FBBF24', warningBg: '#2B2111', danger: '#F87171', dangerBg: '#301717',
};

export const brand = {
  name: 'FacturIA',
  tagline: 'Escribe lo que vendiste. Recibe tu factura lista.',
  description: 'Vista previa de FacturIA, facturación por chat para florícolas de Villa Guerrero y Tenancingo.',
  audience: 'florícolas de Villa Guerrero y Tenancingo',
  demoNotice: 'Demo con datos de ejemplo. No emite facturas reales.',
  contactEmail: '',
  favicon: {background: dark.bg, color: dark.ink},
  colors: {light, dark},
};

export function brandCssVariables() {
  const block = (colors: BrandColors) => Object.entries(colors)
    .map(([key, value]) => `--${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}:${value}`)
    .join(';');
  return `:root{color-scheme:light;${block(light)}}@media(prefers-color-scheme:dark){:root:not([data-theme]){color-scheme:dark;${block(dark)}}}:root[data-theme="dark"]{color-scheme:dark;${block(dark)}}`;
}
