import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import DemoLayout from '../src/app/demo/layout';
import ClientsPage from '../src/app/demo/clientes/page';
import SettingsPage from '../src/app/demo/ajustes/page';
import InvoicesPage from '../src/app/demo/facturas/page';
import DemoPage from '../src/app/demo/page';
import {ChatScreen} from '../src/components/demo/ChatScreen';
import {DemoProvider} from '../src/components/demo/DemoProvider';
import {InvoicesScreen} from '../src/components/demo/InvoicesScreen';
import {DEMO_MONTH, REGIMES, SALES, SHOW_INVOICES_PROMPT, SHOW_INVOICES_REPLY, UNKNOWN_REPLY} from '../src/lib/demo/script';
import {demoReducer, initialDemoState, type DemoAction, type DemoState} from '../src/lib/demo/state';

const h = React.createElement;
const play = (...actions: DemoAction[]): DemoState => actions.reduce(demoReducer, initialDemoState());
const chat = (state: DemoState) => renderToStaticMarkup(h(DemoProvider, {initial: state, children: h(ChatScreen)}));
const invoices = (state: DemoState) => renderToStaticMarkup(h(DemoProvider, {initial: state, children: h(InvoicesScreen)}));
const fillClient: DemoAction[] = [
  {type: 'edit', field: 'rfc', value: 'xxxx000000xxx'},
  {type: 'edit', field: 'postalCode', value: '00000'},
  {type: 'edit', field: 'regime', value: REGIMES[0]},
];
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('each demo route carries the notice and shared navigation', () => {
  for (const page of [DemoPage, InvoicesPage, ClientsPage, SettingsPage]) {
    const markup = renderToStaticMarkup(h(DemoLayout, null, h(page)));
    assert.match(markup, /<div class="demo-note" role="note">Demo con datos de ejemplo\. No emite facturas reales\.<\/div>/);
    for (const route of ['/demo', '/demo/facturas', '/demo/clientes', '/demo/ajustes']) assert.ok(markup.includes(`href="${route}"`), route);
    assert.match(markup, /aria-label="Abrir menú"/);
  }
});

test('the start screen offers phrases, a message field and the invoice link', () => {
  const markup = chat(initialDemoState());
  assert.match(text(markup), /¿Qué vendiste hoy\? Escríbelo como en un mensaje\./);
  for (const sale of SALES) assert.ok(markup.includes(sale.prompt), sale.prompt);
  assert.match(markup, /<a[^>]*href="\/demo\/facturas"[^>]*>(?:(?!<\/a>)[\s\S])*Mostrar mis facturas de este mes/);
  assert.ok(markup.includes(SHOW_INVOICES_PROMPT));
  assert.match(markup, /placeholder="Escribe tu venta"/);
  assert.match(markup, /aria-label="Enviar mensaje"/);
});

test('the data step marks missing fields and keeps invoice review locked', () => {
  const markup = chat(play({type: 'chooseSale', saleId: 'clavel'}));
  const plain = text(markup);
  assert.match(plain, /Me faltan 3 datos de Cliente Ejemplo 4\. No los invento: escríbelos tú\./);
  assert.match(plain, /Los encuentras en su constancia de situación fiscal\./);
  assert.match(markup, /<input[^>]*id="field-rfc"[^>]*value=""/);
  assert.match(markup, /<input[^>]*id="field-postalCode"[^>]*value=""/);
  assert.match(markup, /<select[^>]*id="field-regime"[^>]*>\s*<option value="" selected="">Elige uno<\/option>/);
  assert.match(markup, /<button[^>]*disabled=""[^>]*>(?:(?!<\/button>)[\s\S])*Revisar factura/);
  assert.match(plain, /Así va tu factura/);
  assert.match(plain, /RFC Falta Código postal Falta Régimen fiscal Falta/);
  const draft = chat(play({type: 'completeDraft', invoiceId: 'inv-borrador-1'}));
  assert.match(text(draft), /Me faltan 3 datos de Cliente Ejemplo 2/);
});

test('review shows the entered values, illustrative totals and correction controls', () => {
  const plain = text(chat(play({type: 'chooseSale', saleId: 'clavel'}, ...fillClient, {type: 'continue'})));
  assert.match(plain, /Ya tengo todo\. Revísala y, si está bien, confírmala\./);
  assert.match(plain, /Cliente Ejemplo 4 RFC XXXX000000XXX Código postal 00000/);
  assert.match(plain, /200 ramos de clavel/);
  assert.match(plain, /Subtotal \$18,000\.00 IVA \$2,880\.00 Total \$20,880\.00/);
  assert.match(plain, /Importes de ejemplo\. El IVA es ilustrativo\./);
  assert.match(plain, /Corregir Confirmar/);
  const second = text(chat(play({type: 'chooseSale', saleId: 'rosa'}, {type: 'continue'})));
  assert.match(second, /50 cajas de rosa/);
  assert.match(second, /Total \$11,020\.00/);
});

test('the final step shows the example folio, saved invoice and file actions', () => {
  const markup = chat(play({type: 'chooseSale', saleId: 'clavel'}, ...fillClient, {type: 'continue'}, {type: 'confirm'}));
  assert.match(text(markup), /Tu factura está lista Folio de ejemplo EJ-0005/);
  assert.match(text(markup), /200 ramos de clavel \$20,880\.00 Guardada en Mis facturas/);
  for (const action of ['Descargar PDF', 'Descargar XML', 'Enviar al cliente', 'Nueva factura']) assert.ok(markup.includes(action), action);
});

test('free text still displays the fixed fallback and the list request has a working link', () => {
  const unknown = chat(play({type: 'submitText', text: 'Hola, ¿qué tal?'}));
  assert.match(text(unknown), /Tú Hola, ¿qué tal\?/);
  assert.ok(unknown.includes(UNKNOWN_REPLY));
  const list = chat(play({type: 'submitText', text: SHOW_INVOICES_PROMPT}));
  assert.ok(list.includes(SHOW_INVOICES_REPLY));
  assert.match(list, /<a[^>]*href="\/demo\/facturas"[^>]*>(?:(?!<\/a>)[\s\S])*Ver mis facturas/);
});

test('invoice history has six fixtures, status filters and detail actions in responsive views', () => {
  const markup = invoices(initialDemoState());
  const plain = text(markup);
  assert.match(plain, /6 facturas · Importes de ejemplo/);
  for (const total of ['$20,880.00', '$11,600.00', '$34,800.00', '$8,700.00', '$29,000.00', '$14,500.00']) assert.ok(plain.includes(total), total);
  assert.match(markup, /Buscar por cliente o folio/);
  assert.match(plain, /Todas Emitidas Borradores Canceladas/);
  assert.match(markup, /aria-label="Ver factura EJ-0004"/);
  assert.match(plain, /Completar datos/);
  assert.doesNotMatch(markup, /<a[^>]*\bdownload\b|href="[^"]*\.(pdf|xml)"/i);
  assert.match(markup, /<ul role="list"/);
  assert.match(markup, /<table class="invoice-table"/);
  assert.match(plain, /Nueva factura/);
});

test('opening the list from the third phrase starts on the demo month', () => {
  const plain = text(invoices(play({type: 'openInvoices', month: DEMO_MONTH})));
  assert.match(plain, /2 facturas · Importes de ejemplo/);
  assert.equal(plain.includes('$34,800.00'), false);
});

const root = fileURLToPath(new URL('../', import.meta.url));
const scanned = [
  'src/lib/demo', 'src/components/demo', 'src/components/landing', 'src/components/ui', 'src/components/auth',
  'src/app/demo', 'src/app/page.tsx', 'src/app/iniciar-sesion', 'src/app/crear-cuenta', 'src/app/recuperar-contrasena',
];
const sourcesIn = (path: string): string[] => {
  const full = join(root, path);
  return statSync(full).isFile() ? [full] : readdirSync(full, {withFileTypes: true}).flatMap(entry => sourcesIn(join(path, entry.name)));
};
const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

test('the previews keep credentials on the server and only appearance touches browser storage', () => {
  const network = /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|['"`]\/api\/|@anthropic-ai|\/server\//;
  const storage = /\b(localStorage|sessionStorage|indexedDB)\b/;
  for (const path of scanned.flatMap(sourcesIn)) {
    const source = withoutComments(readFileSync(path, 'utf8'));
    const integrated = ['ConnectedProvider.tsx', 'ConnectedRecords.tsx', 'ConnectedChat.tsx', 'AuthScreen.tsx'].some(file => path.endsWith(file));
    if (integrated) {
      assert.doesNotMatch(source, /ANTHROPIC_API_KEY|@anthropic-ai|\/server\/|https?:\/\//, path);
      const routes = [...source.matchAll(/['"](?:\/api\/)([^'"]+)['"]/g)].map(match => match[1]);
      assert.ok(routes.every(route => ['facturacion-demo', 'facturacion-demo/', 'auth/', 'auth/sign-out'].includes(route)), path);
    } else assert.doesNotMatch(source, network, path);
    if (!path.endsWith('Theme.tsx')) assert.doesNotMatch(source, storage, path);
  }
});
