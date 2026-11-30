import assert from 'node:assert/strict';
import {randomBytes, randomUUID} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';

const base = new URL(process.env.BETTER_AUTH_URL ?? 'http://127.0.0.1:3000');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(base.hostname)) throw new Error('Usa una app local con base de pruebas.');
const file = '.facturia-local/cuenta-revision-demo.txt';
const publicRoute = '/api/facturacion-demo';

function account(name) {
  return {name, email: 'facturia-' + randomBytes(5).toString('hex') + '@example.test', password: randomBytes(24).toString('base64url')};
}

async function request(path, {body, cookie, status = 200, foreignOrigin} = {}) {
  const headers = {Origin: foreignOrigin ?? base.origin};
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(new URL(path, base), {method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined});
  const json = await response.json();
  assert.equal(response.status, status, path + (json.error ? ' · ' + json.error : ''));
  return {json, cookie: response.headers.getSetCookie().map(value => value.split(';', 1)[0]).join('; ')};
}

async function createSession(login, existing = false) {
  const {cookie} = await request(existing ? '/api/auth/sign-in/email' : '/api/auth/sign-up/email', {body: login});
  assert.ok(cookie, 'El registro o acceso debe establecer una sesión');
  return cookie;
}

async function demo(cookie, body, status = 200) {
  return (await request(publicRoute, {body, cookie, status})).json;
}

const issuer = {name: 'FLORÍCOLA EJEMPLO', rfc: 'FEJ190315AB1', postalCode: '51700', regime: '622'};
const mainText = 'A Cliente Ejemplo 4 le entregué 200 ramos de clavel; subtotal: 18000 MXN; IVA 16%; forma 03; PUE; clave producto 10161600; clave unidad H87.';
const existing = existsSync(file);
let credentials = account('Cuenta de revisión FacturIA');
let seed = randomUUID();
if (existing) {
  const saved = readFileSync(file, 'utf8');
  credentials = {...credentials, email: /^Correo: (.+)$/m.exec(saved)?.[1] ?? '', password: /^Contraseña: (.+)$/m.exec(saved)?.[1] ?? ''};
  seed = /^Borrador de ejemplo: (.+)$/m.exec(saved)?.[1] ?? seed;
}
const visitor = await demo();
assert.equal(visitor.available, true);
assert.equal(visitor.workspace, null);
await demo(undefined, {kind: 'analyze', id: seed, text: mainText}, 401);
const owner = await createSession(credentials, existing);
if (!existing) {
  mkdirSync('.facturia-local', {recursive: true});
  writeFileSync(file, [
    'FacturIA · Cuenta local para revisión del demo', '',
    'Abrir: ' + base.origin + '/iniciar-sesion',
    'Correo: ' + credentials.email, 'Contraseña: ' + credentials.password,
    'Borrador de ejemplo: ' + seed, '',
    'Usa solo datos ficticios. La cuenta vive en el PostgreSQL local.',
  ].join('\n'), {mode: 0o600, flag: 'wx'});
}
try {
  await demo(owner, {kind: 'examples'});
  const {draft} = await demo(owner, {kind: 'analyze', id: seed, text: mainText, effort: 'medium'});
  assert.equal(draft.payload.mode, 'claude', 'La venta libre debe usar Claude');
  assert.equal(draft.payload.fields.quantity, '200');
  assert.equal(draft.payload.fields.rfc, 'CEC2107013M8', 'El cliente se recupera de la ficha privada');
  const saved = (await demo(owner, {kind: 'confirm', id: seed, version: draft.version, issuer})).draft;
  assert.equal(saved.output.demo, true);
  assert.equal(saved.output.validezFiscal, false);
  assert.equal(saved.output.importes.total, '20880.00');
  assert.equal(saved.output.conceptos[0].valorUnitario, '90.00');
  const replay = (await demo(owner, {kind: 'confirm', id: seed, version: draft.version, issuer})).draft;
  assert.equal(replay.folio, saved.folio, 'El reintento conserva el folio');
  assert.ok((await demo(owner)).workspace.drafts.some(item => item.id === seed && item.output.importes.total === '20880.00'));
  for (const format of ['pdf', 'xml']) {
    const path = publicRoute + '/' + seed + '/' + format;
    const noSession = await fetch(new URL(path, base));
    assert.equal(noSession.status, 401);
    const download = await fetch(new URL(path, base), {headers: {Cookie: owner}});
    assert.equal(download.status, 200);
    assert.match(download.headers.get('content-disposition'), new RegExp('attachment;.*DEMO-.*\\.' + format));
    const bytes = Buffer.from(await download.arrayBuffer());
    if (format === 'pdf') assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    else assert.match(bytes.toString(), /FacturaDemo.*validezFiscal="false"/);
    if (process.argv.includes('--save-downloads')) {
      mkdirSync('.facturia-local/verify-downloads', {recursive: true});
      writeFileSync('.facturia-local/verify-downloads/facturia-demo.' + format, bytes);
    }
  }
  console.log('Cuenta de revisión lista. Venta libre con Claude, cliente guardado, estructura y reintento correctos. Folio ' + saved.folio);
} finally {
  await request('/api/auth/sign-out', {body: {}, cookie: owner});
}
const qaAccount = account('Prueba de aislamiento FacturIA');
let secondary = await createSession(qaAccount);
try {
  await demo(secondary, {kind: 'confirm', id: seed, version: 1, issuer}, 404);
  assert.equal((await demo(secondary)).workspace.drafts.length, 0);
  await request(publicRoute, {cookie: secondary, body: {kind: 'examples'}, status: 403, foreignOrigin: 'https://example.test'});
  const id = randomUUID();
  const {draft} = await demo(secondary, {kind: 'analyze', id, text: 'Vendí 24 cajas de rosa a Cliente Ficticio por 900 pesos mexicanos.', effort: 'high'});
  assert.equal(draft.payload.mode, 'claude', 'El modo alto debe usar Claude');
  for (const field of ['rfc', 'postalCode', 'regime', 'tax', 'subtotal', 'paymentMethod', 'paymentForm']) {
    assert.equal(draft.payload.fields[field], '', field + ' no estaba declarado');
  }
  await demo(secondary, {kind: 'confirm', id, version: draft.version, issuer}, 422);
  const updated = (await demo(secondary, {kind: 'update', id, version: draft.version, fields: {...draft.payload.fields, tax: '0'}})).draft;
  assert.equal(updated.payload.evidence.tax, 'Captura confirmada en el formulario');
  await demo(secondary, {kind: 'update', id, version: draft.version, fields: draft.payload.fields}, 409);
  await demo(secondary, {kind: 'examples'});
  const reported = await demo(secondary, {kind: 'analyze', id: randomUUID(), text: 'vendi 5 ramos de flores a un cliente en transferencia que necesitas para la factura'});
  assert.equal(reported.draft.payload.fields.customer, '');
  assert.equal(reported.draft.payload.fields.quantity, '5');
  assert.equal(reported.draft.payload.mode, 'claude');
  assert.match(reported.advice.lists[0].items.join(' '), /precio por unidad|subtotal/);
  const fromChat = await demo(secondary, {kind: 'assist', id: reported.draft.id, version: reported.draft.version, text: 'CEC2107013M8', fields: reported.draft.payload.fields});
  assert.equal(fromChat.advice.changes.rfc, 'CEC2107013M8');
  assert.equal(fromChat.draft.payload.fields.customer, 'CLIENTE EJEMPLO 4');
  assert.equal(fromChat.draft.payload.fields.postalCode, '51965');
  const priceMessage = {kind: 'assist', id: reported.draft.id, version: fromChat.draft.version, text: 'Son 100 pesos cada ramo', fields: fromChat.draft.payload.fields};
  const price = await demo(secondary, priceMessage);
  assert.equal(price.draft.payload.fields.unitPrice, '100');
  await demo(secondary, priceMessage, 409);
  const payment = await demo(secondary, {kind: 'assist', id: reported.draft.id, version: price.draft.version,
    text: 'Comprobante de transferencia SPEI; Monto: 500 MXN; CLABE: 012345678901234567', fields: price.draft.payload.fields});
  assert.equal(payment.transfer.amount, '500.00');
  assert.deepEqual(payment.advice.changes, {});
  const question = await demo(secondary, {kind: 'analyze', id: randomUUID(), text: '¿Qué necesito para facturar?'});
  assert.equal(question.draft.payload.mode, 'local');
  assert.equal(question.advice.lists.length, 2);
  await request('/api/auth/sign-out', {body: {}, cookie: secondary});
  secondary = await createSession(qaAccount, true);
  const {workspace} = await demo(secondary);
  const reopened = workspace.drafts.find(item => item.id === reported.draft.id);
  assert.equal(reopened.version, payment.draft.version);
  assert.equal(reopened.payload.fields.customer, 'CLIENTE EJEMPLO 4');
  assert.equal(reopened.payload.fields.unitPrice, '100');
  assert.equal(reopened.payload.fields.subtotal, '');
  assert.equal(reopened.payload.turns.length, 8);
  assert.match(JSON.stringify(reopened.payload.turns), /Son 100 pesos cada ramo/);
  assert.doesNotMatch(JSON.stringify(reopened), /012345678901234567|Claude/);
  assert.deepEqual(reopened.payload.transfer, {recognized: true, amount: '500.00', currency: 'MXN'});
  assert.equal(workspace.drafts.find(item => item.id === question.draft.id).payload.turns[1].lists.length, 2);
  const verification = await demo(secondary, {kind: 'assist', id: reopened.id, version: reopened.version, fields: reopened.payload.fields, text: 'Revisa la factura'});
  assert.doesNotMatch(verification.advice.lists[0].items.join(' '), /nombre fiscal|precio por unidad/);
  const inclusive = (await demo(secondary, {kind: 'analyze', id: randomUUID(),
    text: 'Factura para Cliente Ejemplo 4 por 2 ramos. Son 140 con IVA incluido. Pagaron de contado por SPEI.'})).draft;
  const initial = inclusive.payload.fields;
  assert.equal(inclusive.payload.mode, 'claude');
  assert.deepEqual([initial.customer, initial.rfc, initial.postalCode, initial.regime, initial.cfdiUse],
    ['CLIENTE EJEMPLO 4', 'CEC2107013M8', '51965', '601', 'G01']);
  assert.deepEqual([initial.currency, initial.paymentForm, initial.paymentMethod, initial.tax], ['MXN', '03', 'PUE', '']);
  assert.deepEqual([initial.description, initial.productCode, initial.unitCode, initial.subtotal, initial.unitPrice],
    ['Venta de flores', '10326000', 'H87', '', '']);
  const rated = (await demo(secondary, {kind: 'assist', id: inclusive.id, version: inclusive.version, fields: initial, text: 'El IVA es del 16%.'})).draft;
  const detailed = (await demo(secondary, {kind: 'assist', id: rated.id, version: rated.version, fields: rated.payload.fields, text: 'Son de girasol'})).draft;
  assert.deepEqual([detailed.payload.fields.tax, detailed.payload.fields.subtotal, detailed.payload.fields.unitPrice, detailed.payload.fields.description],
    ['16', '120.69', '60.345', 'girasol']);
  const invoice = (await demo(secondary, {kind: 'confirm', id: detailed.id, version: detailed.version, issuer})).draft;
  assert.deepEqual(invoice.output.importes, {subtotal: '120.69', iva: '19.31', total: '140.00'});
  await demo(secondary, {kind: 'deleteDraft', id: seed, version: 1}, 404);
  await demo(secondary, {kind: 'deleteDraft', id: reopened.id, version: verification.draft.version});
  assert.ok(!(await demo(secondary)).workspace.drafts.some(item => item.id === reported.draft.id));
  const otherDownload = await fetch(new URL(publicRoute + '/' + seed + '/pdf', base), {headers: {Cookie: secondary}});
  assert.equal(otherDownload.status, 404);
  console.log('Reapertura, cliente por nombre, claves del perfil e IVA incluido correctos. Total esperado y obtenido: $140.00.');
} finally {
  await request('/api/auth/sign-out', {body: {}, cookie: secondary});
}
