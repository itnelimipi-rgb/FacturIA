import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import {parseBankCsv} from '../src/lib/bankCsvParser';
import {createProvisionalDocument, suggestDocumentFields, validateDocumentFile, validateDocumentSignature} from '../src/lib/documentExtraction';
import {MatchingEngineService} from '../src/lib/MatchingEngineService';
import {FacturiaStore, FacturiaStoreError} from '../src/lib/mockStore';
import type {CfdiRecord, Profile} from '../src/lib/types';
import {cfdiSchema} from '../src/lib/validation';
import {createWorkspaceBackup} from '../src/lib/workspaceExport';
import {XmlCfdiParser} from '../src/lib/xmlParser';

const directory = new URL('../docs/prueba-usuario/archivos/', import.meta.url);
const profile: Profile = {id: 'synthetic-user-test', rfc: 'XAXX010101000', businessName: 'Negocio sintético de prueba', regimeCode: '601', createdAt: '2026-10-19T12:00:00Z'};
const bankContext = {userId: profile.id, accountId: 'synthetic-bank-test'};
const readText = (filename: string) => readFileSync(new URL(filename, directory), 'utf8');
function loadDocument(filename: string): CfdiRecord {
  const rawXml = readText(filename);
  const parsed = XmlCfdiParser.parse(rawXml, profile.id);
  assert.equal(parsed.success, true, `${filename}: ${parsed.error}`);
  assert.ok(parsed.cfdi);
  return cfdiSchema.parse({...parsed.cfdi, rawXml});
}
function namedDocument(number: number): CfdiRecord {
  const filename = readdirSync(directory).find(name => name.startsWith(`${String(number).padStart(2, '0')}-`) && name.endsWith('.xml'));
  assert.ok(filename);
  return loadDocument(filename);
}

test('user pack XML fixtures satisfy the real parser and schema without asserting fiscal validity', () => {
  const filenames = readdirSync(directory).filter(name => name.endsWith('.xml'));
  assert.equal(filenames.length, 9);
  const documents = filenames.map(loadDocument);
  assert.equal(new Set(documents.map(document => document.uuidSat)).size, 9);
  assert.deepEqual(documents.map(document => document.tipoComprobante).sort(), ['E', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'P']);
  for (const document of documents) {
    assert.equal(document.userId, profile.id);
    assert.equal(document.statusSat, 'no_verificado');
    assert.equal(document.isEfos, false);
    assert.equal(document.satVerification, undefined);
    assert.ok([document.rfcEmisor, document.rfcReceptor].includes(profile.rfc));
    assert.match(document.rawXml!, /SIN VALIDEZ FISCAL/);
  }
  assert.equal(namedDocument(1).rfcReceptor, profile.rfc);
  assert.equal(namedDocument(2).rfcEmisor, profile.rfc);
});

test('user pack has one repairable CSV error and exactly seven stable movements', () => {
  const invalid = readText('banco-con-error.csv');
  const correct = readText('banco-corregido.csv');
  // El archivo con error imita un export bancario (DD/MM/AAAA): arreglar solo su fecha imposible da los mismos movimientos que el corregido.
  assert.match(invalid, /^30-02-2026,/m);
  const repaired = parseBankCsv(invalid.replace('30-02-2026', '04/10/2026'), bankContext);
  assert.deepEqual(repaired.errors, []);
  assert.deepEqual(repaired.transactions, parseBankCsv(correct, bankContext).transactions);
  const failed = parseBankCsv(invalid, bankContext);
  assert.equal(failed.errors.length, 1);
  assert.equal(failed.errors[0].row, 5);
  assert.deepEqual(failed.transactions, []);
  const parsed = parseBankCsv(correct, bankContext);
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.transactions.length, 7);
  assert.equal(new Set(parsed.transactions.map(transaction => transaction.id)).size, 7);
  assert.deepEqual(parsed.transactions, parseBankCsv(correct, bankContext).transactions);
  const metrics = MatchingEngineService.calculateCashFlowShieldMetrics(parsed.transactions, []);
  assert.equal(metrics.totalIncome, 2320);
  assert.equal(metrics.totalExpense, 2062);
  assert.equal(metrics.totalBankBalance, 258);
});

test('user pack supports the documented import, resolve, contested document and undo sequence', () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const values = new Map<string, string>();
  const storage = {getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key)};
  Object.defineProperty(globalThis, 'window', {configurable: true, value: {localStorage: storage}});
  try {
    FacturiaStore.saveProfile(profile);
    FacturiaStore.saveTransactions([]);
    FacturiaStore.saveCfdis([]);
    const documents = new Map(Array.from({length: 9}, (_, index) => [index + 1, namedDocument(index + 1)]));
    const add = (number: number) => FacturiaStore.addCfdi(documents.get(number)!);
    const counts = () => {
      const metrics = FacturiaStore.getMetrics();
      return [metrics.conciliadoCount, metrics.ambiguoCount, metrics.discrepanciaCount];
    };
    add(1); add(2); add(3); add(4);
    assert.equal(FacturiaStore.getTransactions().length, 0);
    const parsed = parseBankCsv(readText('banco-corregido.csv'), bankContext);
    FacturiaStore.addTransactions(parsed.transactions);
    FacturiaStore.addTransactions(parsed.transactions);
    assert.equal(FacturiaStore.getTransactions().length, 7);
    assert.deepEqual(counts(), [2, 1, 4]);
    add(5);
    assert.deepEqual(counts(), [3, 1, 3]);
    add(6);
    assert.deepEqual(counts(), [3, 3, 1]);
    const findMovement = (description: string) => {
      const transaction = FacturiaStore.getTransactions().find(transaction => transaction.description.includes(description));
      assert.ok(transaction);
      return transaction;
    };
    const advertising = findMovement('ALFA');
    assert.deepEqual(new Set(advertising.candidateCfdiIds), new Set([documents.get(3)!.id, documents.get(4)!.id]));
    FacturiaStore.resolveAmbiguous(advertising.id, documents.get(3)!.id);
    const transfer = findMovement('TRANSFERENCIA');
    const card = findMovement('CARGO TARJETA');
    assert.deepEqual(transfer.candidateCfdiIds, [documents.get(6)!.id]);
    assert.deepEqual(card.candidateCfdiIds, [documents.get(6)!.id]);
    FacturiaStore.resolveAmbiguous(transfer.id, documents.get(6)!.id);
    assert.throws(() => FacturiaStore.resolveAmbiguous(card.id, documents.get(6)!.id), FacturiaStoreError);
    assert.deepEqual(counts(), [5, 0, 2]);
    const stationery = findMovement('Papeleria');
    FacturiaStore.unmatchTransaction(stationery.id);
    assert.equal(findMovement('Papeleria').reconciliationLocked, true);
    assert.deepEqual(counts(), [4, 0, 3]);
    assert.equal(FacturiaStore.getCfdis().length, 6);
    FacturiaStore.resumeReconciliation(stationery.id);
    assert.equal(findMovement('Papeleria').matchedCfdiId, documents.get(1)!.id);
    const bankBefore = FacturiaStore.getTransactions();
    add(7); add(8); add(9);
    assert.deepEqual(FacturiaStore.getTransactions(), bankBefore);
    assert.deepEqual(counts(), [5, 0, 2]);
    assert.equal(FacturiaStore.getCfdis().length, 9);
    const backup = createWorkspaceBackup({profile, transactions: bankBefore, cfdis: FacturiaStore.getCfdis()}, {mode: 'workspace'});
    assert.equal(backup.cfdis.filter(document => document.rawXml).length, 9);
    assert.equal(backup.transactions.length, 7);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('user pack payment and credit note retain declared amounts and correct source references', () => {
  const payment = namedDocument(8);
  const declared = payment.paymentComplement!.payments[0];
  assert.equal(payment.total, 0);
  assert.equal(payment.currency, 'XXX');
  assert.equal(declared.amount, '580.00');
  assert.equal(declared.currency, 'MXN');
  assert.equal(declared.date.slice(0, 10), '2026-10-10');
  assert.equal(declared.relatedDocuments[0].uuid, namedDocument(7).uuidSat);
  assert.equal(declared.relatedDocuments[0].previousBalance, '1160.00');
  assert.equal(declared.relatedDocuments[0].paidAmount, '580.00');
  assert.equal(declared.relatedDocuments[0].remainingBalance, '580.00');
  assert.equal(namedDocument(7).metodoPago, 'PPD');
  const credit = namedDocument(9);
  assert.equal(credit.total, 23.2);
  assert.deepEqual(credit.relatedCfdis, [{type: '01', uuids: [namedDocument(1).uuidSat]}]);
});

test('user pack PDF is a bounded upload and its labeled data makes an explicitly provisional document', () => {
  const bytes = readFileSync(new URL('10-ticket-cafeteria.pdf', directory));
  assert.equal(validateDocumentFile({name: '10-ticket-cafeteria.pdf', type: 'application/pdf', size: bytes.length}), 'pdf');
  validateDocumentSignature(bytes, 'pdf');
  const text = 'Proveedor: CAFETERIA SINTETICA\nRFC Emisor: CAF010101AA1\nFecha: 2026-10-08\nMoneda: MXN\nSubtotal: 50.00\nIVA: 8.00\nRetenciones: 0.00\nTotal: 58.00';
  const suggestions = suggestDocumentFields(text);
  assert.equal(suggestions.detectedTotal, '58.00');
  const document = createProvisionalDocument({...suggestions.draft, nombreEmisor: 'Cafetería de prueba - revisado'}, {userId: profile.id, rfcReceptor: profile.rfc}, 'synthetic-provisional');
  assert.equal(document.total, 58);
  assert.equal(document.uuidSat, '');
  assert.equal(document.statusSat, 'no_verificado');
  assert.equal(document.nombreEmisor, 'Cafetería de prueba - revisado');
});
