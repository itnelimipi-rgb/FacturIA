import assert from 'node:assert/strict';
import {test} from 'node:test';
import {emptyFields, fromClient, invoiceOutput, reviewInvoice, SAMPLE_CLIENT, SAMPLE_ISSUER, SAMPLE_SALE} from '../src/lib/invoiceDemo';
import {evidenceDraft} from '../src/server/invoiceDemoExtraction';
import {proposals} from '../src/lib/invoiceDemoHelp';

const sample = evidenceDraft(SAMPLE_SALE);
const ready = fromClient({...emptyFields, ...proposals(emptyFields, sample, SAMPLE_ISSUER, 'sale').changes}, SAMPLE_CLIENT);

test('an explicit sample creates a calculation with an internal folio and demo marker', () => {
  const output = invoiceOutput(ready, SAMPLE_ISSUER, 'DEMO-0001');
  assert.ok(output);
  assert.equal(output.demo, true);
  assert.equal(output.validezFiscal, false);
  assert.deepEqual(output.importes, {subtotal: '18000.00', iva: '2880.00', total: '20880.00'});
  assert.equal(output.conceptos[0].valorUnitario, '90.00');
  assert.equal(output.pago.forma, '03');
  assert.equal(Object.hasOwn(output, 'uuid'), false);
});

test('ambiguous prices, payment and unmentioned fiscal fields stay empty', () => {
  const draft = evidenceDraft('Vendí 24 cajas de rosa a Cliente Ficticio por 900 pesos mexicanos, con IVA incluido.');
  assert.equal(draft.fields.customer, 'Cliente Ficticio');
  assert.equal(draft.fields.quantity, '24');
  for (const field of ['rfc', 'postalCode', 'regime', 'subtotal', 'tax', 'unitCode', 'paymentForm', 'paymentMethod'] as const) assert.equal(draft.fields[field], '');
  assert.equal(reviewInvoice(draft.fields, null).ready, false);
  assert.equal(reviewInvoice(draft.fields, SAMPLE_ISSUER).total, null);
});

test('the model cannot supply nonverbatim values or take its quantity from the price', () => {
  const parsed = evidenceDraft('Entregué 14 tallos por 70 pesos mexicanos.', {
    customer: {value: 'Comprador inventado', quote: 'Comprador inventado'},
    quantity: {value: '70', quote: 'por 70 pesos mexicanos'},
    description: {value: 'rosas', quote: 'Entregué 14 tallos'},
    unit: {value: 'tallos', quote: '14 tallos'},
  });
  assert.deepEqual(parsed.fields, {...emptyFields, currency: 'MXN', unit: 'tallos', quantity: '14'});
  assert.ok(parsed.evidence.unit);
});

test('the backend refuses contradictory amounts and incompatible payment codes', () => {
  const mismatch = reviewInvoice({...ready, unitPrice: '91.00', paymentMethod: 'PPD'}, SAMPLE_ISSUER);
  assert.ok(mismatch.errors.subtotal);
  assert.ok(mismatch.errors.paymentForm);
  assert.equal(mismatch.ready, false);
  const fractional = invoiceOutput({...ready, quantity: '3', subtotal: '10.00'}, SAMPLE_ISSUER, 'DEMO-0001');
  assert.equal(fractional?.conceptos[0].valorUnitario, '3.333333');
  assert.equal(invoiceOutput({...ready, tax: ''}, SAMPLE_ISSUER, 'DEMO-0001'), null);
});

test('an inclusive line total is kept until IVA is known and calculates editable pre-tax amounts', () => {
  const initial = evidenceDraft('2 ramos para Cliente Ejemplo 4. Son 140 con IVA incluido y me pagó en efectivo de contado.');
  const draft = proposals(emptyFields, initial, SAMPLE_ISSUER, 'sale');
  const known = {...emptyFields, ...draft.changes};
  assert.equal(known.unitPrice, '');
  assert.equal(known.subtotal, '');
  assert.equal(known.description, 'Venta de flores');
  assert.equal(known.paymentForm, '01');
  assert.equal(known.paymentMethod, 'PUE');
  assert.equal(known.currency, 'MXN');
  assert.equal(known.productCode, '10326000');
  assert.equal(known.unitCode, 'H87');
  assert.equal(draft.inclusivePrice?.amount, '140');
  const tax = evidenceDraft('El IVA es del 16%. Son de girasol', undefined, known);
  const result = proposals(known, tax, SAMPLE_ISSUER, 'sale', undefined, {...initial, ...draft, fields: known});
  assert.equal(result.changes.subtotal, '120.69');
  assert.equal(result.changes.unitPrice, '60.345');
  const full = fromClient({...known, ...result.changes}, SAMPLE_CLIENT);
  assert.deepEqual(invoiceOutput(full, SAMPLE_ISSUER, 'DEMO-0001', result.inclusivePrice)?.importes, {subtotal: '120.69', iva: '19.31', total: '140.00'});
  assert.equal(invoiceOutput({...full, unitPrice: '70', subtotal: '140'}, SAMPLE_ISSUER, 'DEMO-0001', result.inclusivePrice), null);
});

test('an explicit gross unit price uses the number of sold units and supports natural dropdown values', () => {
  const extracted = evidenceDraft('Vendí 2 ramos de girasol en 140 pesos cada ramo con IVA incluido al 16%, en un solo pago con tarjeta de débito.');
  const result = proposals(emptyFields, extracted, SAMPLE_ISSUER, 'sale');
  assert.equal(result.inclusivePrice?.perUnit, true);
  assert.equal(result.changes.subtotal, '241.38');
  assert.equal(result.changes.unitPrice, '120.69');
  assert.equal(result.changes.paymentForm, '28');
  assert.equal(result.changes.paymentMethod, 'PUE');
  assert.equal(result.changes.tax, '16');
});

test('conflicting tax values and a multi-product message do not produce a ready item', () => {
  const conflict = evidenceDraft(SAMPLE_SALE + ' IVA 0%.');
  assert.equal(conflict.fields.tax, '');
  const multiple = evidenceDraft(SAMPLE_SALE + ' Incluye 2 cajas de margaritas.');
  assert.equal(multiple.fields.quantity, '');
  assert.equal(multiple.fields.subtotal, '');
});
