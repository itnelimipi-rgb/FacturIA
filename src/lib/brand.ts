/**
 * Marca de la landing y del demo: nombre, eslogan, contacto y colores viven solo aquí.
 *
 * - El nombre es provisional: cambiar `name` basta, el wordmark y el favicon se derivan de él.
 * - Los colores salen de docs/diseno/TOKENS.md. `brandCssVariables()` los publica como variables CSS
 *   (claro por defecto, oscuro con `prefers-color-scheme`) y `src/app/globals.css` los expone a Tailwind.
 * - Este módulo no importa nada de Next ni de React para que lo puedan usar las pruebas.
 */

export interface BrandColors {
  /** Fondo de página. */
  bg: string;
  /** Tarjetas, campos y superficies. */
  paper: string;
  /** Texto principal. */
  ink: string;
  /** Texto secundario. */
  inkMuted: string;
  /** Separadores suaves. */
  line: string;
  /** Marcos y separadores marcados. */
  frame: string;
  /** Bordes de controles. */
  edge: string;
  /** Burbuja del usuario y su texto. */
  bubble: string;
  onBubble: string;
  /** Color de acción: relleno del botón principal, su texto, hover y presionado. */
  cyan: string;
  cyanHover: string;
  cyanPressed: string;
  onCyan: string;
  /** El cian cuando es texto, enlace, foco o número; y su fondo suave. */
  cyanDeep: string;
  cyanTint: string;
  /** Rótulos «Demo», «Ejemplo» y «Borrador». */
  violet: string;
  violetTint: string;
  /** «Emitida» y confirmaciones. */
  green: string;
  greenTint: string;
}

export interface Brand {
  name: string;
  tagline: string;
  description: string;
  audience: string;
  demoNotice: string;
  /** Dirección que recibe el formulario «Hablemos». Vacía: la sección y su enlace no se muestran. */
  contactEmail: string;
  favicon: {background: string; color: string};
  colors: {light: BrandColors; dark: BrandColors};
}

export const brand: Brand = {
  name: 'FacturIA',
  tagline: 'Escribe lo que vendiste. Recibe tu factura lista.',
  description: 'Cuéntale tu venta al asistente como si mandaras un mensaje. Revisas, confirmas y la factura queda guardada.',
  audience: 'florícolas de Villa Guerrero y Tenancingo',
  demoNotice: 'Demo con datos de ejemplo. No emite facturas reales.',
  contactEmail: '',
  favicon: {background: '#102c5a', color: '#49d2ea'},
  colors: {
    light: {
      bg: '#f8fafd', paper: '#ffffff', ink: '#0b1d36', inkMuted: '#42546b',
      line: '#c4cfdb', frame: '#b0bfcf', edge: '#6e8398',
      bubble: '#102c5a', onBubble: '#ffffff',
      cyan: '#49d2ea', cyanHover: '#2dbed7', cyanPressed: '#17aac1', onCyan: '#0b1d36',
      cyanDeep: '#006a84', cyanTint: '#e0f7fb',
      violet: '#6443cc', violetTint: '#efedff',
      green: '#106c3e', greenTint: '#defae6',
    },
    dark: {
      bg: '#061226', paper: '#0d1d34', ink: '#edf2f8', inkMuted: '#abb9cb',
      line: '#25364f', frame: '#35496a', edge: '#5e738f',
      bubble: '#223f6f', onBubble: '#f1f6fa',
      cyan: '#49d2ea', cyanHover: '#5de2fb', cyanPressed: '#89f0ff', onCyan: '#0b1d36',
      cyanDeep: '#5fd8e9', cyanTint: '#00323e',
      violet: '#b6aaff', violetTint: '#2e2553',
      green: '#72d699', greenTint: '#0c341e',
    },
  },
};

/** Espacio que no parte línea, entre la cabeza y el cierre del wordmark (por código: ESLint rechaza el carácter literal). */
const NO_BREAK_SPACE = String.fromCharCode(160);

/**
 * Parte el nombre en «cabeza» y «cierre» para el wordmark: con las mayúsculas finales
 * («Factur» + «IA») o, si no las hay, con la última palabra.
 */
export function splitWordmark(name: string): {head: string; tail: string} {
  const trimmed = name.trim() || 'FacturIA';
  const capitals = trimmed.match(/^(.*?)([A-ZÁÉÍÓÚÑÜ]{2,})$/);
  if (capitals && capitals[1]) return {head: capitals[1], tail: capitals[2]};
  const words = trimmed.match(/^(.*\s)(\S+)$/);
  if (words) return {head: `${words[1].replace(/\s+$/, '')}${NO_BREAK_SPACE}`, tail: words[2]};
  return {head: trimmed, tail: ''};
}

/** Inicial del nombre, para el favicon. */
export function faviconLetter(name: string): string {
  return (name.trim() || 'F').charAt(0);
}

/** `cyanDeep` → `--cyan-deep`. */
export function cssVariableName(key: string): string {
  return `--${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
}

/** Variables CSS de una paleta, en el orden en que se declaran. */
export function colorVariables(colors: BrandColors): [name: string, value: string][] {
  return Object.entries(colors).map(([key, value]) => [cssVariableName(key), value]);
}

/** CSS que publica la paleta: claro por defecto y oscuro cuando el sistema lo pide. */
export function brandCssVariables(config: Brand = brand): string {
  const block = (colors: BrandColors) => colorVariables(colors).map(([name, value]) => `${name}:${value}`).join(';');
  return `:root{color-scheme:light dark;${block(config.colors.light)}}@media (prefers-color-scheme:dark){:root{${block(config.colors.dark)}}}`;
}
