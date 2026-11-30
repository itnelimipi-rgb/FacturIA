import assert from 'node:assert/strict';
import {test} from 'node:test';
import {emptyFields, fromClient, invoiceOutput, reviewInvoice, SAMPLE_CLIENT, SAMPLE_ISSUER, SAMPLE_SALE} from '../src/lib/invoiceDemo';
import {evidenceDraft} from '../src/server/invoiceDemoExtraction';

const ready = fromClient(evidenceDraft(SAMPLE_SALE).fields, SAMPLE_CLIENT);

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
  const missingPrice = reviewInvoice({...ready, quantity: '3', subtotal: '10.00'}, SAMPLE_ISSUER);
  assert.ok(missingPrice.missing.includes('unitPrice'));
  assert.equal(invoiceOutput({...ready, tax: ''}, SAMPLE_ISSUER, 'DEMO-0001'), null);
});

test('conflicting tax values and a multi-product message do not produce a ready item', () => {
  const conflict = evidenceDraft(SAMPLE_SALE + ' IVA 0%.');
  assert.equal(conflict.fields.tax, '');
  const multiple = evidenceDraft(SAMPLE_SALE + ' Incluye 2 cajas de margaritas.');
  assert.equal(multiple.fields.quantity, '');
  assert.equal(multiple.fields.subtotal, '');
});
