import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CLIENTS, MONTHS, SAMPLE_INVOICES, filterInvoices, formatInvoiceDate, invoiceCountLabel, invoiceMonth, invoiceTotal, nextFolio} from '../src/lib/demo/invoices';
import {centsToMoney} from '../src/lib/demo/money';

const ids = (invoices: readonly {id: string}[]) => invoices.map(invoice => invoice.id);
const none = {query: '', month: '', client: ''};

test('the sample list matches the design: six rows with their folios, dates, totals and statuses', () => {
  assert.equal(SAMPLE_INVOICES.length, 6);
  assert.deepEqual(SAMPLE_INVOICES.map(invoice => invoice.folio), ['EJ-0004', '', 'EJ-0003', 'EJ-0002', 'EJ-0001', '']);
  assert.deepEqual(SAMPLE_INVOICES.map(invoice => formatInvoiceDate(invoice.date)), ['07 nov 2026', '06 nov 2026', '29 oct 2026', '21 oct 2026', '09 oct 2026', '03 oct 2026']);
  assert.deepEqual(SAMPLE_INVOICES.map(invoice => centsToMoney(invoiceTotal(invoice))), ['$20,880.00', '$11,600.00', '$34,800.00', '$8,700.00', '$29,000.00', '$14,500.00']);
  assert.deepEqual(SAMPLE_INVOICES.map(invoice => invoice.status), ['emitida', 'borrador', 'emitida', 'emitida', 'emitida', 'borrador']);
  assert.equal(SAMPLE_INVOICES.every(invoice => (invoice.status === 'emitida') === (invoice.folio !== '')), true, 'solo las emitidas tienen folio');
  assert.equal(new Set(ids(SAMPLE_INVOICES)).size, 6);
});

test('every total is its subtotal plus 16 percent IVA in whole cents', () => {
  for (const invoice of SAMPLE_INVOICES) {
    assert.equal((invoice.subtotalCents * 116) % 100, 0, invoice.id);
    assert.equal(invoiceTotal(invoice), (invoice.subtotalCents * 116) / 100, invoice.id);
  }
});

test('the list is ordered from the most recent and every month and client has a filter option', () => {
  const dates = SAMPLE_INVOICES.map(invoice => invoice.date);
  assert.deepEqual([...dates].sort().reverse(), dates);
  const months: readonly string[] = MONTHS.map(month => month.value);
  const clients: readonly string[] = CLIENTS;
  for (const invoice of SAMPLE_INVOICES) {
    assert.equal(months.includes(invoiceMonth(invoice)), true, invoice.id);
    assert.equal(clients.includes(invoice.client), true, invoice.id);
  }
  assert.equal(MONTHS.some(month => month.label === 'Septiembre 2026'), true);
});

test('search, month and client filters combine and ignore letter case', () => {
  assert.equal(filterInvoices(SAMPLE_INVOICES, none).length, 6);
  assert.deepEqual(ids(filterInvoices(SAMPLE_INVOICES, {...none, query: 'ej-0003'})), ['inv-ej-0003']);
  assert.deepEqual(ids(filterInvoices(SAMPLE_INVOICES, {...none, query: '  EJEMPLO 3 '})), ['inv-ej-0003', 'inv-borrador-2']);
  assert.equal(filterInvoices(SAMPLE_INVOICES, {...none, month: '2026-10'}).length, 4);
  assert.deepEqual(ids(filterInvoices(SAMPLE_INVOICES, {...none, client: CLIENTS[0]})), ['inv-ej-0004', 'inv-ej-0002']);
  assert.deepEqual(ids(filterInvoices(SAMPLE_INVOICES, {query: 'ej', month: '2026-10', client: CLIENTS[0]})), ['inv-ej-0002']);
  assert.deepEqual(filterInvoices(SAMPLE_INVOICES, {...none, month: '2026-09'}), []);
  assert.deepEqual(filterInvoices(SAMPLE_INVOICES, {...none, query: 'sin folio'}), [], 'el rótulo «Sin folio» no es un dato buscable');
});

test('the next folio follows the highest one and the count label agrees in number', () => {
  assert.equal(nextFolio(SAMPLE_INVOICES), 'EJ-0005');
  assert.equal(nextFolio([]), 'EJ-0001');
  assert.equal(nextFolio(SAMPLE_INVOICES.filter(invoice => invoice.folio === '')), 'EJ-0001');
  assert.deepEqual([0, 1, 2, 6].map(invoiceCountLabel), ['0 facturas', '1 factura', '2 facturas', '6 facturas']);
});

test('dates are written with fixed Spanish abbreviations and unknown values pass through', () => {
  assert.equal(formatInvoiceDate('2026-09-01'), '01 sep 2026');
  assert.equal(formatInvoiceDate('2026-12-31'), '31 dic 2026');
  assert.equal(formatInvoiceDate('no es fecha'), 'no es fecha');
  assert.equal(formatInvoiceDate('2026-13-01'), '2026-13-01');
});
