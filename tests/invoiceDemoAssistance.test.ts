import assert from 'node:assert/strict';
import {test} from 'node:test';
import {XMLParser} from 'fast-xml-parser';
import {buyerName, emptyFields, fromClient, invoiceOutput, SAMPLE_CLIENT, SAMPLE_ISSUER, SAMPLE_SALE} from '../src/lib/invoiceDemo';
import {classifyHelp, looksLikeTransferReceipt, matchClient, proposals, readTransfer, SAMPLE_TRANSFER} from '../src/lib/invoiceDemoHelp';
import {evidenceDraft} from '../src/server/invoiceDemoExtraction';
import {invoiceDemoPdf, invoiceDemoXml} from '../src/server/invoiceDemoFiles';

test('the reported message preserves roses and quantity without mistaking an anonymous transfer for a buyer', () => {
  const text = 'vendi 5 ramos de flores a un cliente en transferencia que necesitas para la factura';
  const draft = evidenceDraft(text, {
    customer: {value: 'un cliente en transferencia que necesitas para la factura', quote: text},
    quantity: {value: '5', quote: '5 ramos'}, unit: {value: 'ramos', quote: '5 ramos'}, description: {value: 'flores', quote: 'ramos de flores'},
  });
  assert.equal(draft.fields.customer, '');
  assert.equal(draft.fields.quantity, '5');
  assert.equal(draft.fields.description, 'flores');
  assert.equal(draft.fields.paymentForm, '03');
  assert.equal(classifyHelp(text), 'requirements');
  const advice = proposals(emptyFields, draft, SAMPLE_ISSUER, classifyHelp(text));
  assert.equal(advice.lists.length, 1);
  assert.match(advice.lists[0].items.join(' '), /precio por unidad o subtotal/);
  assert.doesNotMatch(advice.lists[0].items.join(' '), /cantidad|forma de pago/);
  assert.equal(buyerName('Flores del Valle'), true);
});

test('FacturIA splits an empty request into two concise lists and uses a saved sale to interpret a follow-up', () => {
  const question = '¿Qué necesito para facturar?';
  const advice = proposals(emptyFields, evidenceDraft(question), SAMPLE_ISSUER, classifyHelp(question));
  assert.deepEqual(advice.lists.map(list => list.title), ['1. Venta y pago', '2. Datos fiscales']);
  assert.ok(advice.lists.every(list => list.items.length <= 3));
  const paused = evidenceDraft('¿Qué necesito para facturar 4 ramos?').fields;
  const followUp = evidenceDraft('Son de girasol', undefined, paused);
  const resumed = proposals(paused, followUp, SAMPLE_ISSUER, 'sale');
  assert.equal(resumed.changes.description, 'girasol');
  assert.equal(resumed.lists.length, 1);
  assert.match(resumed.lists[0].items.join(' '), /precio por unidad/);
  assert.doesNotMatch(resumed.lists[0].items.join(' '), /producto,/);
  assert.equal(evidenceDraft('Son de girasol').fields.description, '');
});

test('the assistant identifies a named client with real evidence and asks for a price on a partial question', () => {
  const text = 'A Cliente Ejemplo 4 le entregué 4 ramos de rosa. ¿Qué necesitas para facturar?';
  const result = evidenceDraft(text, {
    customer: {value: 'Cliente Ejemplo 4', quote: 'Cliente Ejemplo 4'},
    description: {value: 'rosa', quote: '4 ramos de rosa'}, quantity: {value: '4', quote: '4 ramos'}, unit: {value: 'ramos', quote: '4 ramos'},
  });
  assert.equal(result.fields.customer, 'Cliente Ejemplo 4');
  assert.equal(result.fields.quantity, '4');
  assert.equal(result.fields.description, 'rosa');
  assert.equal(matchClient(result.fields, [SAMPLE_CLIENT])?.rfc, SAMPLE_CLIENT.rfc);
  assert.equal(matchClient({...result.fields, customer: 'Cliente Ejemplo'}, [SAMPLE_CLIENT]), undefined);
  assert.equal(matchClient(emptyFields, [SAMPLE_CLIENT], 'Emite la factura para el cliente Ejemplo 4')?.rfc, SAMPLE_CLIENT.rfc);
  assert.equal(matchClient(emptyFields, [SAMPLE_CLIENT], 'No es para Cliente Ejemplo 4'), undefined);
  assert.equal(matchClient(result.fields, [SAMPLE_CLIENT, {...SAMPLE_CLIENT, rfc: 'ABC260101EA1'}]), undefined);
});

test('assistance suggests supplemental values without overwriting or mixing different fiscal identities', () => {
  const supplement = evidenceDraft('Cliente: Cliente Ejemplo 4; RFC CEC2107013M8; CP 51965; regimen 601; uso G01; subtotal 900 MXN');
  const base = {...emptyFields, customer: 'Flores del Valle'};
  const advice = proposals(base, supplement, SAMPLE_ISSUER, 'sale');
  assert.equal(advice.changes.subtotal, '900');
  assert.equal(advice.changes.rfc, undefined);
  assert.ok(advice.conflicts.includes('customer'));
  assert.match(proposals(emptyFields, evidenceDraft('No conozco al comprador'), SAMPLE_ISSUER, 'buyer').reply, /público en general/);
});

test('payment receipts yield only payment evidence and leave ambiguous amounts empty', () => {
  const text = SAMPLE_TRANSFER + '\nOrdenante: Persona de Prueba\nCLABE: 000000000000000000';
  assert.equal(looksLikeTransferReceipt(text), true);
  assert.equal(looksLikeTransferReceipt('¿Cómo uso un comprobante de pago para facturar 4 ramos?'), false);
  assert.deepEqual(readTransfer(text), {recognized: true, amount: '1160.00', currency: 'MXN', date: '28/11/2026'});
  assert.equal(readTransfer(text + '\nImporte: 1000.00').amount, undefined);
  assert.equal(readTransfer(text + '\nEstado: rechazada').recognized, false);
});

test('PDF and XML downloads are demo documents from the saved output', async () => {
  const sample = proposals(emptyFields, evidenceDraft(SAMPLE_SALE), SAMPLE_ISSUER, 'sale');
  const invoice = invoiceOutput(fromClient({...emptyFields, ...sample.changes}, {...SAMPLE_CLIENT, name: 'Flores & Ramos'}), SAMPLE_ISSUER, 'DEMO-0001');
  assert.ok(invoice);
  const xml = invoiceDemoXml(invoice, 'saved');
  const parsed = new XMLParser({ignoreAttributes: false, parseTagValue: false}).parse(xml).FacturaDemo;
  assert.equal(parsed['@_xmlns'], 'urn:facturia:demo:1');
  assert.equal(parsed['@_validezFiscal'], 'false');
  assert.equal(parsed.Receptor.name, 'Flores & Ramos');
  assert.equal(parsed.Importes.total, '20880.00');
  assert.doesNotMatch(xml, /cfdi:Comprobante|TimbreFiscalDigital/);
  const pdf = await invoiceDemoPdf(invoice, 'saved', '2026-11-29T00:00:00.000Z');
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.match(pdf.subarray(-32).toString(), /%%EOF/);
});
