import assert from 'node:assert/strict';
import {test} from 'node:test';
import {candidateComparison, documentCardLabel, pendingExplanation, reconciliationExplanation} from '../src/lib/reconciliationPresentation';
import type {BankTransaction, CfdiRecord, Profile} from '../src/lib/types';

const profile: Profile = {id: 'user-1', rfc: 'BBB010101BBB', businessName: 'Ejemplo', regimeCode: '626', createdAt: '2026-10-12T00:00:00Z'};
const document = (overrides: Partial<CfdiRecord> = {}): CfdiRecord => ({
  id: 'document-1', userId: profile.id, uuidSat: '550E8400-E29B-41D4-A716-446655440001',
  rfcEmisor: 'AAA010101AAA', rfcReceptor: profile.rfc, nombreEmisor: 'Proveedor de ejemplo',
  total: 116, subtotal: 100, iva: 16, retenciones: 0, fechaEmision: '2026-10-12T12:00:00',
  tipoComprobante: 'I', statusSat: 'no_verificado', isEfos: false, sourceType: 'xml', currency: 'MXN', ...overrides,
});
const transaction = (overrides: Partial<BankTransaction> = {}): BankTransaction => ({
  id: 'transaction-1', userId: profile.id, accountId: 'account-1', amount: -116,
  currency: 'MXN', date: '2026-10-12', description: 'Compra de ejemplo', status: 'discrepancia', ...overrides,
});

test('comparison never equates amounts across currencies and respects written dates across offsets', () => {
  const compared = candidateComparison(transaction(), document({currency: 'USD', fechaEmision: '2026-10-09T23:59:59-06:00'}));
  assert.match(compared.amount, /Monedas distintas \(MXN y USD\)/);
  assert.match(compared.amount, /no se convierten/);
  assert.equal(compared.date, 'Emitida 3 días antes del movimiento.');
  assert.equal(candidateComparison(transaction({date: 'invalid'}), document()).date, 'Compara la fecha de la factura y del movimiento.');
});

test('received and issued invoices are oriented by profile RFC and never by the income document type', () => {
  assert.equal(documentCardLabel(document(), profile.rfc), 'Factura recibida');
  assert.equal(documentCardLabel(document({rfcEmisor: profile.rfc, rfcReceptor: 'AAA010101AAA'}), profile.rfc), 'Factura emitida');
  assert.equal(documentCardLabel(document(), undefined), 'Factura');
  assert.equal(documentCardLabel(document({rfcEmisor: profile.rfc}), profile.rfc), 'Factura');
  assert.equal(documentCardLabel(document(), 'CCC010101CCC'), 'Factura');
  assert.equal(documentCardLabel(document({sourceType: 'manual', uuidSat: ''}), profile.rfc), 'Gasto anotado sin factura');
  assert.equal(documentCardLabel(document({sourceType: 'manual', uuidSat: '', attachment: {contentType: 'application/pdf', bytes: 10, sha256: 'a'.repeat(64), source: 'pdf'}}), profile.rfc), 'Gasto de un ticket o foto');
});

test('old tax claims never become a tax judgment', () => {
  const flagged = reconciliationExplanation(transaction({alertReason: 'Alerta EFOS en el comprobante candidato del RFC AAA010101AAA; requiere revisión'}));
  assert.match(flagged, /proveedor con una alerta registrada/);
  assert.doesNotMatch(flagged, /fraude|no deducible|SAT confirmó/);
});

test('a movement whose invoice is linked elsewhere says so instead of claiming no invoice exists', () => {
  const linked = transaction({id: 'transfer', description: 'Mantenimiento TRANSFERENCIA', status: 'conciliado', matchedCfdiId: 'document-1'});
  const card = transaction({id: 'card', description: 'Mantenimiento CARGO TARJETA'});
  assert.match(pendingExplanation(card, [linked, card], [document()]), /ya está vinculada a «Mantenimiento TRANSFERENCIA»/);
  assert.match(pendingExplanation(card, [linked, card], [document({total: 200})]), /No hay una factura cargada/);
  assert.match(pendingExplanation(transaction({id: 'income', amount: 116}), [linked], [document()]), /No hay una factura cargada/);
});

test('missing or invalid comparison data does not manufacture matching evidence', () => {
  assert.match(candidateComparison(transaction({amount: Number.NaN}), document()).amount, /Compara el importe/);
  assert.match(reconciliationExplanation(transaction({status: 'ambiguo', candidateCfdiIds: []})), /Hay una factura posible/);
  assert.match(reconciliationExplanation(transaction({alertReason: 'Falta el perfil, RFC o moneda para evaluar la conciliación'})), /Faltan tu RFC/);
  assert.match(reconciliationExplanation(transaction({alertReason: 'El movimiento tiene fecha, monto o dirección inválidos'})), /Revisa la fecha/);
});
