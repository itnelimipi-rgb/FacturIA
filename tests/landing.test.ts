import assert from 'node:assert/strict';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import LandingPage from '../src/app/page';
import {Contact} from '../src/components/landing/Contact';
import {SiteHeader} from '../src/components/landing/SiteHeader';
import {brand} from '../src/lib/brand';
import {buildContactMailto} from '../src/lib/contact';
import {centsToMoney, totalCents} from '../src/lib/demo/money';
import {SALES} from '../src/lib/demo/script';

const h = React.createElement;
const landing = renderToStaticMarkup(h(LandingPage));

test('the landing leads with the tagline in two lines, the demo button and the example notice', () => {
  assert.match(landing, /<h1[^>]*><span class="block">Escribe lo que vendiste\.<\/span><span class="block">Recibe tu factura lista\.<\/span><\/h1>/);
  assert.match(landing, /Para florícolas de Villa Guerrero y Tenancingo/);
  assert.match(landing, /<a[^>]*href="\/demo"[^>]*>(?:(?!<\/a>)[\s\S])*Probar demo/);
  assert.match(landing, /href="#como"/);
  assert.equal(landing.split(brand.demoNotice).length - 1, 2, 'la nota del héroe y el pie');
  assert.match(landing, /Factura electrónica CFDI 4\.0\. Importes de ejemplo\./);
});

test('the three steps and the fiscal-data section say the assistant asks instead of inventing', () => {
  for (const heading of ['Escribes lo que vendiste', 'Confirmas', 'Descargas y se guarda', 'De tu mensaje a tu factura, en tres pasos', 'Si no lo dijiste, no lo inventa. Te lo pregunta.']) {
    assert.ok(landing.includes(heading), heading);
  }
  assert.match(landing, /id="como"/);
  assert.match(landing, /id="datos"/);
  for (const item of ['RFC del cliente', 'Código postal', 'Régimen fiscal']) assert.ok(landing.includes(item), item);
  assert.match(landing, /Borrador: faltan datos/);
  assert.match(landing, /Si falta uno, el asistente se detiene y te lo pregunta\./);
});

test('the landing example is the same sale the demo simulates', () => {
  const sale = SALES[0];
  assert.ok(landing.includes(sale.prompt), 'el chat del héroe usa la frase 1 del demo');
  assert.ok(landing.includes(`Vendí 200 ramos de clavel a Cliente Ejemplo…`));
  assert.ok(landing.includes(sale.client));
  assert.ok(landing.includes(centsToMoney(totalCents(sale.subtotalCents))), 'el total de ejemplo coincide con el del demo');
});

test('without a contact address the landing never publishes Hablemos or a placeholder', () => {
  assert.equal(landing.includes('[CORREO'), false);
  if (brand.contactEmail.trim() === '') {
    assert.equal(landing.includes('Hablemos'), false);
    assert.equal(landing.includes('id="hablemos"'), false);
    assert.equal(landing.includes('mailto:'), false);
  } else {
    assert.match(landing, /id="hablemos"/);
    assert.ok(landing.includes(`mailto:${brand.contactEmail.trim()}`));
    assert.match(landing, /Quiero que me escriban/);
  }
});

test('the header links to the sections and shows Hablemos only when there is somewhere to write', () => {
  const without = renderToStaticMarkup(h(SiteHeader, {showContact: false}));
  const withContact = renderToStaticMarkup(h(SiteHeader, {showContact: true}));
  for (const markup of [without, withContact]) {
    assert.match(markup, /href="#como"[^>]*>Cómo funciona</);
    assert.match(markup, /href="#datos"[^>]*>Datos fiscales</);
  }
  assert.equal(without.includes('Hablemos'), false);
  assert.match(withContact, /href="#hablemos"[^>]*>Hablemos</);
});

test('the contact section is a mailto form: nothing is posted to a server', () => {
  const markup = renderToStaticMarkup(h(Contact, {email: 'hola@ejemplo.mx'}));
  assert.match(markup, /Hablemos de tu florícola/);
  assert.match(markup, /Déjanos tu correo y te escribimos para mostrarte cómo se vería con tus ventas\./);
  assert.match(markup, /<form(?![^>]*\baction=)/, 'el formulario no tiene action');
  assert.match(markup, /href="mailto:hola@ejemplo\.mx"/);
  const link = buildContactMailto(' hola@ejemplo.mx ', ' ana@correo.com ');
  assert.ok(link.startsWith('mailto:hola@ejemplo.mx?subject='));
  const body = decodeURIComponent(new URL(link).searchParams.get('body') ?? '');
  assert.match(body, /Mi correo: ana@correo\.com$/);
});
