import assert from 'node:assert/strict';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import LandingPage from '../src/app/page';
import {brand} from '../src/lib/brand';
import {centsToMoney, totalCents} from '../src/lib/demo/money';
import {SALES} from '../src/lib/demo/script';

const landing = renderToStaticMarkup(React.createElement(LandingPage));

test('the landing leads with the tagline, preview images and actions', () => {
  assert.match(landing, /<h1><span>Escribe lo que vendiste\.<\/span><span>Recibe tu factura lista\.<\/span><\/h1>/);
  assert.match(landing, /Para florícolas de Villa Guerrero y Tenancingo/);
  assert.match(landing, /href="\/demo"[^>]*>(?:(?!<\/a>)[\s\S])*Probar demo/);
  assert.match(landing, /href="\/crear-cuenta"/);
  assert.match(landing, /href="\/iniciar-sesion"/);
  assert.match(landing, /ramo-en-preparacion\.webp/);
  assert.match(landing, /florista\.webp/);
  assert.match(landing, /creativecommons\.org\/licenses\/by\/2\.0/);
  assert.ok(landing.includes(brand.demoNotice));
});

test('all reference sections and fiscal-data safeguards are present', () => {
  for (const name of ['como', 'floricolas', 'preguntas']) {
    assert.ok(landing.includes(`href="#${name}"`));
    assert.ok(landing.includes(`id="${name}"`));
  }
  for (const heading of ['Escribes la venta', 'Revisas la hoja', 'Confirmas y la envías', 'Si no lo dijiste, no lo inventa. Te lo pregunta.', 'Lo que necesitas para facturar. Nada más.', 'Menos vueltas por cada factura.']) {
    assert.ok(landing.includes(heading), heading);
  }
  for (const field of ['RFC del cliente', 'Código postal', 'Régimen fiscal']) assert.ok(landing.includes(field), field);
  assert.match(landing, /Borrador: faltan datos/);
  assert.match(landing, /<details>/);
});

test('the front-page example uses the same sale and total as the demo', () => {
  const sale = SALES[0];
  assert.ok(landing.includes(sale.prompt));
  assert.ok(landing.includes(centsToMoney(totalCents(sale.subtotalCents))));
});

test('the footer links to the preview terms and publishes only a configured contact email', () => {
  assert.match(landing, /href="\/terminos"/);
  assert.match(landing, /href="\/aviso-de-privacidad"/);
  assert.equal(landing.includes('[CORREO'), false);
  if (brand.contactEmail) assert.ok(landing.includes(`mailto:${brand.contactEmail}`));
  else assert.equal(landing.includes('mailto:'), false);
});
