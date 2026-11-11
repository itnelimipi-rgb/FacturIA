import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import DemoLayout from '../src/app/demo/layout';
import InvoicesPage from '../src/app/demo/facturas/page';
import DemoPage from '../src/app/demo/page';
import {ChatScreen} from '../src/components/demo/ChatScreen';
import {DemoProvider} from '../src/components/demo/DemoProvider';
import {InvoicesScreen} from '../src/components/demo/InvoicesScreen';
import {brand} from '../src/lib/brand';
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

test('both demo pages carry the example notice from the layout', () => {
  for (const page of [DemoPage, InvoicesPage]) {
    const markup = renderToStaticMarkup(h(DemoLayout, null, h(page)));
    assert.match(markup, /<div role="note"[^>]*>Demo con datos de ejemplo\. No emite facturas reales\.<\/div>/);
    assert.equal(brand.demoNotice, 'Demo con datos de ejemplo. No emite facturas reales.');
  }
});

test('the start screen offers the three phrases, the input and the link to Mis facturas', () => {
  const markup = chat(initialDemoState());
  assert.match(text(markup), /¿Qué vendiste hoy\? Escríbelo como en un mensaje\. Yo armo la factura y te pregunto lo que falte\./);
  for (const sale of SALES) assert.ok(markup.includes(sale.prompt), sale.prompt);
  assert.ok(markup.includes(SHOW_INVOICES_PROMPT));
  assert.match(markup, /<a[^>]*href="\/demo\/facturas"[^>]*>(?:(?!<\/a>)[\s\S])*Mostrar mis facturas de este mes/);
  assert.match(markup, /Prueba con una frase/);
  assert.match(markup, /Escribe tu venta/);
  assert.match(markup, /placeholder="Ej\. Vendí 50 ramos de rosa a…"/);
  assert.match(markup, /aria-label="Enviar mensaje"/);
});

test('the data step says three data are missing, shows no invented value and keeps Continuar locked', () => {
  const markup = chat(play({type: 'chooseSale', saleId: 'clavel'}));
  const plain = text(markup);
  assert.match(plain, /Casi listo\. Para facturarle a Cliente Ejemplo me faltan 3 datos\. No los invento: escríbelos tú\./);
  assert.match(plain, /Faltan 3 datos para continuar/);
  assert.match(plain, /Los encuentras en su constancia de situación fiscal\./);
  assert.match(markup, /<input[^>]*id="field-rfc"[^>]*value=""/);
  assert.match(markup, /<input[^>]*id="field-postalCode"[^>]*value=""/);
  assert.match(markup, /<select[^>]*id="field-regime"[^>]*>\s*<option value="" selected="">Elige una opción<\/option>/);
  assert.match(markup, /<button[^>]*disabled=""[^>]*>(?:(?!<\/button>)[\s\S])*Continuar/);
  assert.ok(markup.includes('Importes de ejemplo'));
  const draft = chat(play({type: 'completeDraft', invoiceId: 'inv-borrador-1'}));
  assert.match(text(draft), /Para facturarle a Cliente Ejemplo 2 me faltan 3 datos/);
  assert.equal(draft.includes('Vendí'), false, 'un borrador no muestra la frase de una venta');
});

test('the summary step shows what was typed, the example totals and both actions', () => {
  const plain = text(chat(play({type: 'chooseSale', saleId: 'clavel'}, ...fillClient, {type: 'continue'})));
  assert.match(plain, /Ya tengo todo\. Revisa el resumen y, si está bien, confirma\./);
  assert.match(plain, /Resumen de la factura/);
  assert.match(plain, /Cliente Ejemplo, S\.A\. de C\.V\. RFC XXXX000000XXX · CP 00000/);
  assert.match(plain, /Concepto 200 ramos de clavel/);
  assert.match(plain, /Forma de pago Transferencia/);
  assert.match(plain, /Subtotal \$18,000\.00/);
  assert.match(plain, /IVA \$2,880\.00/);
  assert.match(plain, /Total \$20,880\.00/);
  assert.match(plain, /Importes de ejemplo\. El IVA es ilustrativo\./);
  assert.match(plain, /Corregir/);
  assert.match(plain, /Confirmar/);
  const second = text(chat(play({type: 'chooseSale', saleId: 'rosa'}, ...fillClient, {type: 'continue'})));
  assert.match(second, /Concepto 50 cajas de rosa/);
  assert.match(second, /Total \$11,020\.00/);
});

test('the final step shows the example folio, the saved notice and the four actions', () => {
  const plain = text(chat(play({type: 'chooseSale', saleId: 'clavel'}, ...fillClient, {type: 'continue'}, {type: 'confirm'})));
  assert.match(plain, /Tu factura está lista/);
  assert.match(plain, /Folio de ejemplo: EJ-0005/);
  assert.match(plain, /200 ramos de clavel · Transferencia/);
  assert.match(plain, /Total \$20,880\.00 Importes de ejemplo\./);
  assert.match(plain, /Guardada en Mis facturas La encuentras por cliente o por fecha\./);
  for (const action of ['Descargar PDF', 'Descargar XML', 'Enviar al cliente', 'Hacer otra factura']) assert.match(plain, new RegExp(action), action);
});

test('free text shows the fixed reply and, for the third phrase, a link instead of inventing a list', () => {
  const unknown = chat(play({type: 'submitText', text: 'Hola, ¿qué tal?'}));
  assert.match(text(unknown), /Tú Hola, ¿qué tal\?/);
  assert.ok(unknown.includes(UNKNOWN_REPLY));
  assert.ok(unknown.includes('Prueba con una frase'), 'las frases siguen visibles');
  const list = chat(play({type: 'submitText', text: SHOW_INVOICES_PROMPT}));
  assert.ok(list.includes(SHOW_INVOICES_REPLY));
  assert.match(list, /<a[^>]*href="\/demo\/facturas"[^>]*>(?:(?!<\/a>)[\s\S])*Ver mis facturas/);
});

test('Mis facturas lists the six sample invoices with example amounts and no real download', () => {
  const markup = invoices(initialDemoState());
  const plain = text(markup);
  assert.match(plain, /6 facturas · Importes de ejemplo/);
  assert.match(plain, /Mis facturas/);
  assert.equal((plain.match(/Borrador: faltan datos/g) ?? []).length, 4, 'dos borradores, en lista móvil y en tabla');
  for (const total of ['$20,880.00', '$11,600.00', '$34,800.00', '$8,700.00', '$29,000.00', '$14,500.00']) assert.ok(plain.includes(total), total);
  assert.match(markup, /aria-label="Descargar PDF de Cliente Ejemplo, S\.A\. de C\.V\."/);
  assert.match(markup, /aria-label="Completar datos de Cliente Ejemplo 2, S\. de R\.L\. de C\.V\."/);
  assert.equal(/<a[^>]*\bdownload\b/.test(markup), false);
  assert.equal(/href="[^"]*\.(pdf|xml)"/i.test(markup), false);
  assert.match(markup, /<ul role="list"/);
  assert.match(markup, /role="table"/);
  assert.match(plain, /Nueva factura/);
});

test('opening the list from the third phrase starts on the demo month', () => {
  const plain = text(invoices(play({type: 'openInvoices', month: DEMO_MONTH})));
  assert.match(plain, /2 facturas · Importes de ejemplo/);
  assert.equal(plain.includes('$34,800.00'), false, 'el mes de octubre queda fuera');
  assert.match(text(invoices(play({type: 'openInvoices', month: ''}))), /6 facturas/);
});

// --- el demo no sale del navegador ---

const root = fileURLToPath(new URL('../', import.meta.url));
const scanned = ['src/lib/demo', 'src/components/demo', 'src/components/landing', 'src/components/ui', 'src/app/demo', 'src/app/page.tsx', 'src/lib/brand.ts', 'src/lib/contact.ts'];
const sourcesIn = (path: string): string[] => {
  const full = join(root, path);
  return statSync(full).isFile() ? [full] : readdirSync(full, {withFileTypes: true}).flatMap(entry => sourcesIn(join(path, entry.name)));
};
const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const forbidden: [RegExp, string][] = [
  [/\bfetch\s*\(/, 'fetch()'], [/XMLHttpRequest/, 'XMLHttpRequest'], [/\bWebSocket\b/, 'WebSocket'], [/\bEventSource\b/, 'EventSource'], [/sendBeacon/, 'sendBeacon'],
  [/['"`]\/api\//, 'una ruta /api/'], [/@anthropic-ai/, 'el SDK de Anthropic'], [/\/server\//, 'código de servidor'],
  [/\b(localStorage|sessionStorage|indexedDB)\b/, 'almacenamiento del navegador'],
];

test('no landing, demo or brand source reaches the network, the server or browser storage', () => {
  const files = scanned.flatMap(sourcesIn);
  assert.ok(files.length > 25, `se esperaban los archivos del demo y la landing, hay ${files.length}`);
  for (const file of files) {
    const source = withoutComments(readFileSync(file, 'utf8'));
    for (const [pattern, name] of forbidden) assert.equal(pattern.test(source), false, `${file} usa ${name}`);
  }
});

test('the whole script and every screen run without touching fetch', () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (() => { calls++; throw new Error('el demo no debe llamar a fetch'); }) as typeof fetch;
  try {
    const states = [
      play(),
      play({type: 'chooseSale', saleId: 'clavel'}),
      play({type: 'chooseSale', saleId: 'rosa'}, ...fillClient, {type: 'continue'}),
      play({type: 'chooseSale', saleId: 'clavel'}, ...fillClient, {type: 'continue'}, {type: 'confirm'}),
      play({type: 'submitText', text: 'cualquier cosa'}),
    ];
    for (const state of states) {
      assert.ok(chat(state).length > 0);
      assert.ok(invoices(state).length > 0);
    }
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});
