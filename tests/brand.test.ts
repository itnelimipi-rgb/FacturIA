import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {brand, brandCssVariables, colorVariables, cssVariableName, faviconLetter, splitWordmark, type BrandColors} from '../src/lib/brand';

const hex = /^#[0-9a-f]{6}$/i;
const luminance = (color: string) => {
  const value = parseInt(color.slice(1), 16);
  const [red, green, blue] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(channel => {
    const scaled = channel / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrast = (a: string, b: string) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
};

test('the wordmark splits the provisional name into head and closing letters', () => {
  assert.deepEqual(splitWordmark('FacturIA'), {head: 'Factur', tail: 'IA'});
  assert.deepEqual(splitWordmark(brand.name), splitWordmark('FacturIA'), 'el nombre provisional es FacturIA');
  const spaced = splitWordmark('Flor Fácil');
  assert.equal(spaced.tail, 'Fácil');
  assert.equal(spaced.head.startsWith('Flor'), true);
  assert.equal(spaced.head.endsWith(' '), true, 'un espacio que no parte línea');
  assert.deepEqual(splitWordmark('Ramo'), {head: 'Ramo', tail: ''});
  assert.deepEqual(splitWordmark('   '), {head: 'Factur', tail: 'IA'}, 'un nombre vacío cae al provisional');
  assert.equal(faviconLetter('FacturIA'), 'F');
  assert.equal(faviconLetter(''), 'F');
});

test('the name, tagline and example notice are the approved texts', () => {
  assert.equal(brand.name, 'FacturIA');
  assert.equal(brand.tagline, 'Escribe lo que vendiste. Recibe tu factura lista.');
  assert.equal(brand.tagline.match(/[^.]+\./g)?.length, 2, 'dos frases: una por línea en el héroe');
  assert.equal(brand.audience, 'florícolas de Villa Guerrero y Tenancingo');
  assert.equal(brand.demoNotice, 'Demo con datos de ejemplo. No emite facturas reales.');
});

test('the contact address is empty, never a placeholder, or a plausible address', () => {
  assert.equal(brand.contactEmail.includes('['), false);
  assert.ok(brand.contactEmail === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brand.contactEmail), brand.contactEmail);
});

test('light and dark palettes define the same roles, all as six-digit hex colours', () => {
  const light = Object.keys(brand.colors.light);
  assert.deepEqual(Object.keys(brand.colors.dark), light);
  assert.equal(light.length, 19);
  for (const scheme of [brand.colors.light, brand.colors.dark]) {
    for (const [role, value] of Object.entries(scheme)) assert.match(value, hex, role);
  }
  assert.match(brand.favicon.background, hex);
  assert.match(brand.favicon.color, hex);
});

test('the key colour pairs stay readable in both schemes', () => {
  const minimum: [text: keyof BrandColors, ground: keyof BrandColors, ratio: number][] = [
    ['ink', 'bg', 7], ['ink', 'paper', 7], ['inkMuted', 'bg', 4.5], ['inkMuted', 'paper', 4.5],
    ['cyanDeep', 'bg', 4.5], ['cyanDeep', 'paper', 4.5],
    ['onCyan', 'cyan', 7], ['onCyan', 'cyanHover', 4.5], ['onCyan', 'cyanPressed', 4.5],
    ['ink', 'cyanTint', 7], ['onBubble', 'bubble', 7],
    ['violet', 'violetTint', 4.5], ['green', 'greenTint', 4.5],
    ['edge', 'paper', 3], ['edge', 'bg', 3],
  ];
  for (const [scheme, colors] of [['claro', brand.colors.light], ['oscuro', brand.colors.dark]] as const) {
    for (const [text, ground, ratio] of minimum) {
      assert.ok(contrast(colors[text], colors[ground]) >= ratio, `${scheme}: ${text} sobre ${ground} = ${contrast(colors[text], colors[ground]).toFixed(2)}, mínimo ${ratio}`);
    }
  }
});

test('the published CSS carries every role in the light scheme and again in the dark one', () => {
  const css = brandCssVariables();
  const [light, dark] = css.split('@media (prefers-color-scheme:dark)');
  assert.ok(dark, 'hay un bloque oscuro');
  for (const [name, value] of colorVariables(brand.colors.light)) assert.ok(light.includes(`${name}:${value}`), name);
  for (const [name, value] of colorVariables(brand.colors.dark)) assert.ok(dark.includes(`${name}:${value}`), name);
  assert.match(light, /color-scheme:light dark/);
  assert.equal(cssVariableName('cyanDeep'), '--cyan-deep');
  assert.equal(cssVariableName('inkMuted'), '--ink-muted');
  assert.equal(cssVariableName('bg'), '--bg');
});

test('globals.css exposes exactly the brand roles to Tailwind and drops its default palette', () => {
  const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /--color-\*:\s*initial;/);
  const roles = colorVariables(brand.colors.light).map(([name]) => name);
  const mapped = [...css.matchAll(/--color-([a-z-]+):\s*var\((--[a-z-]+)\);/g)].map(match => [`--${match[1]}`, match[2]]);
  assert.deepEqual(mapped.map(([name]) => name).sort(), roles.sort(), 'cada rol tiene su clase y no sobra ninguna');
  for (const [name, variable] of mapped) assert.equal(variable, name, `${name} apunta a ${variable}`);
  assert.match(css, /\.blueprint > \.corner/);
});
