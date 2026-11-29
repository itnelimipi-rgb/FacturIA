import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FIELD_ERRORS, invalidFields, isFieldValid, matchPhrase, missingCount, normalizeField, shortClientName} from '../src/lib/demo/chat';
import {centsToMoney, ivaCents, totalCents} from '../src/lib/demo/money';
import {DEMO_MONTH, DEMO_TODAY, NOTHING_SENT_NOTICE, REGIMES, SALES, SHOW_INVOICES_PROMPT, SHOW_INVOICES_REPLY, UNKNOWN_REPLY} from '../src/lib/demo/script';
import {demoReducer, initialDemoState, type DemoAction, type DemoState} from '../src/lib/demo/state';

const run = (actions: DemoAction[], from: DemoState = initialDemoState()): DemoState => actions.reduce(demoReducer, from);
// Los valores se escriben «sucios» a propósito: el demo los normaliza.
const fillClient: DemoAction[] = [
  {type: 'edit', field: 'rfc', value: ' xxxx000000xxx '},
  {type: 'edit', field: 'postalCode', value: '00a000'},
  {type: 'edit', field: 'regime', value: REGIMES[0]},
];
const atReview = (from: DemoState = run([{type: 'chooseSale', saleId: 'clavel'}])) => run([...fillClient, {type: 'continue'}], from);

test('the fixed script keeps the phrases and replies approved in the design', () => {
  assert.deepEqual(SALES.map(sale => sale.prompt), [
    'Vendí 200 ramos de clavel a Cliente Ejemplo 4 por 18,000 más IVA, pago por transferencia',
    'Factura a Cliente Ejemplo: 50 cajas de rosa por 9,500 más IVA, pago por transferencia',
  ]);
  assert.equal(SHOW_INVOICES_PROMPT, 'Mostrar mis facturas de este mes');
  assert.equal(UNKNOWN_REPLY, 'Este demo solo entiende las frases de ejemplo. Toca una para verla en acción.');
  assert.equal(SHOW_INVOICES_REPLY, 'Aquí las tienes.');
  assert.equal(NOTHING_SENT_NOTICE, 'En el demo no se genera ni se envía nada.');
  assert.deepEqual([...REGIMES], ['General de Ley Personas Morales', 'Personas Morales con Fines no Lucrativos', 'Régimen Simplificado de Confianza']);
});

test('amounts are whole cents with an illustrative 16 percent IVA', () => {
  assert.equal(ivaCents(1_800_000), 288_000);
  assert.equal(centsToMoney(totalCents(1_800_000)), '$20,880.00');
  assert.equal(centsToMoney(ivaCents(950_000)), '$1,520.00');
  assert.equal(centsToMoney(totalCents(950_000)), '$11,020.00');
  assert.equal(totalCents(0), 0);
  for (const sale of SALES) assert.equal(Number.isInteger(sale.subtotalCents), true);
});

test('choosing a sale asks for the three client data and never invents them', () => {
  const state = run([{type: 'chooseSale', saleId: 'clavel'}]);
  assert.equal(state.chat.step, 'missing');
  assert.equal(state.chat.subject?.client, 'Cliente Ejemplo 4');
  assert.equal(state.chat.subject?.concept, '200 ramos de clavel');
  assert.deepEqual(state.chat.data, {rfc: '', postalCode: '', regime: ''});
  assert.deepEqual(invalidFields(state.chat.data), ['rfc', 'postalCode', 'regime']);
  assert.equal(missingCount(state.chat.data), 3);
  assert.equal(run([{type: 'continue'}], state).chat.step, 'missing', 'sin datos no se puede continuar');
  assert.equal(shortClientName(state.chat.subject!.client), 'Cliente Ejemplo 4');
});

test('continue unlocks only with a valid RFC, a five-digit postal code and a listed regime', () => {
  assert.equal(isFieldValid('rfc', 'XXXX000000XXX'), true);
  assert.equal(isFieldValid('rfc', 'XXX000000XXX'), true);
  for (const rfc of ['', 'ABC', 'XXXX000000XX', 'XXXX00000XXXX', '1234567890123']) assert.equal(isFieldValid('rfc', rfc), false, rfc);
  assert.equal(isFieldValid('postalCode', '00000'), true);
  for (const code of ['', '1234', '123456', 'abcde']) assert.equal(isFieldValid('postalCode', code), false, code);
  assert.equal(isFieldValid('regime', REGIMES[2]), true);
  assert.equal(isFieldValid('regime', 'Otro régimen'), false);
  assert.equal(normalizeField('rfc', ' xx xx000000xxx99 '), 'XXXX000000XXX');
  assert.equal(normalizeField('postalCode', '0a1-2 3456'), '01234');

  let state = run([{type: 'chooseSale', saleId: 'clavel'}]);
  const counts: number[] = [];
  for (const action of fillClient) {
    state = run([action], state);
    counts.push(missingCount(state.chat.data));
    assert.equal(run([{type: 'continue'}], state).chat.step, counts.at(-1) === 0 ? 'review' : 'missing');
  }
  assert.deepEqual(counts, [2, 1, 0]);
  assert.deepEqual(state.chat.data, {rfc: 'XXXX000000XXX', postalCode: '00000', regime: REGIMES[0]});
});

test('a field error is shown only after the person leaves the field', () => {
  const state = run([{type: 'chooseSale', saleId: 'rosa'}, {type: 'edit', field: 'rfc', value: 'ABC'}]);
  assert.equal(state.chat.touched.rfc, false);
  const touched = run([{type: 'touch', field: 'rfc'}], state);
  assert.equal(touched.chat.touched.rfc, true);
  assert.equal(isFieldValid('rfc', touched.chat.data.rfc), false);
  assert.match(FIELD_ERRORS.rfc, /12 o 13 caracteres/);
  assert.match(FIELD_ERRORS.postalCode, /5 dígitos/);
});

test('the summary keeps what was typed and correct goes back to the data without losing it', () => {
  const review = atReview();
  assert.equal(review.chat.step, 'review');
  assert.equal(review.chat.data.rfc, 'XXXX000000XXX');
  const back = run([{type: 'correct'}], review);
  assert.equal(back.chat.step, 'missing');
  assert.deepEqual(back.chat.data, review.chat.data);
  assert.equal(run([{type: 'continue'}], back).chat.step, 'review');
});

test('confirming issues the next free folio, dates it with the fixed demo day and lists it first', () => {
  const before = initialDemoState();
  const done = run([{type: 'confirm'}], atReview());
  assert.equal(done.chat.step, 'done');
  assert.deepEqual(done.chat.issued, {folio: 'EJ-0005', client: 'Cliente Ejemplo 4', concept: '200 ramos de clavel', paymentMethod: 'Transferencia', totalCents: 2_088_000});
  assert.equal(done.invoices.length, before.invoices.length + 1);
  assert.deepEqual({...done.invoices[0], id: ''}, {id: '', folio: 'EJ-0005', client: 'Cliente Ejemplo 4', concept: '200 ramos de clavel', date: DEMO_TODAY, subtotalCents: 1_800_000, status: 'emitida', clientData: atReview().chat.data, clientId: 'client-4'});
  const another = run([{type: 'reset'}, {type: 'chooseSale', saleId: 'rosa'}, ...fillClient, {type: 'continue'}, {type: 'confirm'}], done);
  assert.equal(another.chat.issued?.folio, 'EJ-0006');
  assert.equal(another.chat.issued?.totalCents, 1_102_000);
  assert.equal(another.invoices.length, before.invoices.length + 2);
  assert.equal(new Set(another.invoices.map(invoice => invoice.id)).size, another.invoices.length, 'ids únicos');
});

test('another invoice starts over without losing the ones already issued', () => {
  const done = run([{type: 'confirm'}], atReview());
  const fresh = run([{type: 'reset'}], done);
  assert.equal(fresh.chat.step, 'start');
  assert.equal(fresh.chat.issued, undefined);
  assert.deepEqual(fresh.chat.data, {rfc: '', postalCode: '', regime: ''});
  assert.equal(fresh.invoices.length, done.invoices.length);
});

test('completing a draft reuses its client and amounts and turns it into an issued invoice', () => {
  const start = initialDemoState();
  const draft = start.invoices.find(invoice => invoice.status === 'borrador')!;
  const missing = run([{type: 'completeDraft', invoiceId: draft.id}]);
  assert.equal(missing.chat.step, 'missing');
  assert.equal(missing.chat.subject?.client, draft.client);
  assert.equal(missing.chat.subject?.prompt, undefined, 'un borrador no tiene frase de venta');
  const done = run([...fillClient, {type: 'continue'}, {type: 'confirm'}], missing);
  const completed = done.invoices.find(invoice => invoice.id === draft.id)!;
  assert.equal(completed.status, 'emitida');
  assert.equal(completed.folio, 'EJ-0005');
  assert.equal(completed.date, draft.date, 'conserva su fecha');
  assert.equal(done.invoices.length, start.invoices.length, 'no se crea otra factura');
  assert.equal(done.chat.issued?.totalCents, totalCents(draft.subtotalCents));
  assert.equal(run([{type: 'completeDraft', invoiceId: 'inv-ej-0001'}]).chat.step, 'start', 'solo los borradores se completan');
});

test('free text: example phrases work, any other text gets the fixed reply and an empty one does nothing', () => {
  const start = initialDemoState();
  const typed = run([{type: 'submitText', text: `  ${SALES[1].prompt.toUpperCase()}.  `}]);
  assert.equal(typed.chat.step, 'missing');
  assert.equal(typed.chat.subject?.concept, '50 cajas de rosa');
  const unknown = run([{type: 'submitText', text: '  Vendí rosas a mi tía  '}]);
  assert.equal(unknown.chat.step, 'start');
  assert.deepEqual(unknown.chat.exchange, {text: 'Vendí rosas a mi tía', reply: 'unknown'});
  assert.equal(unknown.invoices.length, start.invoices.length, 'un texto desconocido no crea nada');
  const invoices = run([{type: 'submitText', text: SHOW_INVOICES_PROMPT.toLowerCase()}]);
  assert.deepEqual(invoices.chat.exchange, {text: SHOW_INVOICES_PROMPT.toLowerCase(), reply: 'invoices'});
  assert.equal(run([{type: 'submitText', text: '   '}], start), start);
  assert.deepEqual(matchPhrase('').kind, 'empty');
  assert.equal(matchPhrase(SALES[0].prompt).kind, 'sale');
});

test('actions that do not belong to the current step are ignored', () => {
  const start = initialDemoState();
  for (const action of [{type: 'confirm'}, {type: 'continue'}, {type: 'correct'}, {type: 'edit', field: 'rfc', value: 'XXXX000000XXX'}, {type: 'touch', field: 'rfc'}] as DemoAction[]) {
    assert.equal(run([action], start), start, action.type);
  }
  const review = atReview();
  assert.equal(run([{type: 'edit', field: 'rfc', value: 'AAA010101AAA'}], review), review);
  assert.equal(run([{type: 'submitText', text: SALES[0].prompt}], review), review);
});

test('opening Mis facturas from the third phrase selects the demo month and any other entry shows all', () => {
  assert.equal(initialDemoState().invoicesMonth, '');
  assert.equal(run([{type: 'openInvoices', month: DEMO_MONTH}]).invoicesMonth, '2026-11');
  assert.equal(run([{type: 'openInvoices', month: DEMO_MONTH}, {type: 'openInvoices', month: ''}]).invoicesMonth, '');
});

test('the reducer is pure: the same actions give the same state and never change the previous one', () => {
  const start = initialDemoState();
  const snapshot = JSON.stringify(start);
  const actions: DemoAction[] = [{type: 'chooseSale', saleId: 'clavel'}, ...fillClient, {type: 'continue'}, {type: 'confirm'}, {type: 'reset'}];
  assert.deepEqual(run(actions, start), run(actions, initialDemoState()));
  assert.equal(JSON.stringify(start), snapshot);
});

test('saved client data is reused and matching a written example keeps its buyer', () => {
  const selected = run([{type: 'chooseClient', clientId: 'client-2'}]);
  const written = run([{type: 'submitText', text: SALES[0].prompt}], selected);
  assert.equal(written.chat.subject?.client, 'Cliente Ejemplo 4');
  assert.equal(missingCount(written.chat.data), 3);
  const suggested = run([{type: 'chooseSale', saleId: 'clavel'}], selected);
  assert.equal(suggested.chat.subject?.clientId, 'client-2');
  assert.equal(missingCount(suggested.chat.data), 0);
  assert.match(suggested.chat.subject?.prompt ?? '', /Cliente Ejemplo 2 por/);
  const issued = run([{type: 'confirm'}], atReview());
  const reused = run([{type: 'chooseSale', saleId: 'clavel'}], issued);
  assert.equal(reused.chat.data.rfc, 'XXXX000000XXX');
  assert.equal(issued.clients.length, 4);
});

test('a failed preview can save multiple distinct drafts without allocating any folio', () => {
  const failed = run([{type: 'setCertificate', certificate: 'unavailable'}, {type: 'confirm'}, {type: 'saveDraft'}], atReview());
  assert.equal(failed.chat.step, 'review');
  const again = run([{type: 'saveDraft'}], failed);
  assert.equal(again.invoices.length, failed.invoices.length, 'saving the same draft updates it');
  const other = run([{type: 'saveDraft'}], atReview(run([{type: 'chooseSale', saleId: 'clavel'}], again)));
  assert.equal(other.invoices.length, failed.invoices.length + 1);
  assert.equal(new Set(other.invoices.map(invoice => invoice.id)).size, other.invoices.length);
  const done = run([{type: 'setCertificate', certificate: 'sample'}, {type: 'confirm'}], other);
  assert.equal(done.chat.issued?.folio, 'EJ-0005');
  assert.equal(done.invoices.length, other.invoices.length);
});

test('canceling keeps the historical folio and prevents reissuing a canceled invoice', () => {
  const canceled = run([{type: 'cancelInvoice', invoiceId: 'inv-ej-0004', reason: '02'}]);
  assert.equal(canceled.invoices[0].status, 'cancelada');
  assert.equal(canceled.invoices[0].folio, 'EJ-0004');
  assert.equal(canceled.invoices[0].cancellationReason, '02');
  assert.equal(run([{type: 'completeDraft', invoiceId: 'inv-ej-0004'}], canceled), canceled);
});