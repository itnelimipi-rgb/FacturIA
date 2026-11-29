import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import {brand, brandCssVariables} from '../src/lib/brand';

function luminance(color: string) {
  const value = parseInt(color.slice(1), 16);
  const [red, green, blue] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(channel => {
    const scaled = channel / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(a: string, b: string) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

test('the approved mark, tagline and example notice remain', () => {
  assert.equal(brand.name, 'FacturIA');
  assert.equal(brand.tagline, 'Escribe lo que vendiste. Recibe tu factura lista.');
  assert.equal(brand.audience, 'florícolas de Villa Guerrero y Tenancingo');
  assert.equal(brand.demoNotice, 'Demo con datos de ejemplo. No emite facturas reales.');
  assert.ok(brand.contactEmail === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brand.contactEmail));
});

test('the palettes share roles and keep text, controls and statuses readable', () => {
  const {light, dark} = brand.colors;
  assert.deepEqual(Object.keys(dark), Object.keys(light));
  assert.equal(light.bg, '#FFFFFF');
  assert.equal(dark.bg, '#000000');
  for (const colors of [light, dark]) {
    for (const color of Object.values(colors)) assert.match(color, /^#[0-9a-f]{6}$/i);
    for (const surface of [colors.bg, colors.surface]) {
      assert.ok(contrast(colors.ink, surface) >= 7);
      assert.ok(contrast(colors.muted, surface) >= 4.5);
      assert.ok(contrast(colors.edge, surface) >= 3);
    }
    for (const [text, back] of [[colors.success, colors.successBg], [colors.warning, colors.warningBg], [colors.danger, colors.dangerBg]]) {
      assert.ok(contrast(text, back) >= 4.5);
    }
  }
});

test('the theme follows the system until explicitly selected and publishes all roles', () => {
  const css = brandCssVariables();
  assert.match(css, /prefers-color-scheme:dark\)\{:root:not\(\[data-theme\]\)/);
  assert.match(css, /:root\[data-theme="dark"\]/);
  for (const colors of Object.values(brand.colors)) {
    for (const [key, value] of Object.entries(colors)) {
      const cssKey = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
      assert.ok(css.includes(`--${cssKey}:${value}`), key);
    }
  }
});

test('Hanken Grotesk weights and their license are bundled locally', () => {
  for (const name of ['hanken-grotesk-400.woff2', 'hanken-grotesk-500.woff2', 'hanken-grotesk-600.woff2', 'hanken-grotesk-700.woff2', 'OFL-HankenGrotesk.txt']) {
    assert.ok(existsSync(new URL(`../src/app/fonts/${name}`, import.meta.url)), name);
  }
});
