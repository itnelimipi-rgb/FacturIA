import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {XmlCfdiParser} from '../src/lib/xmlParser';
import {buildHomeSummary} from '../src/lib/homeSummary';
import {MatchingEngineService} from '../src/lib/MatchingEngineService';
import {SEED_CFDIS, SEED_PROFILE, SEED_TRANSACTIONS} from '../src/lib/seed';
import type {CfdiRecord} from '../src/lib/types';

test('the parser exposes who issued and received a CFDI with their declared regimes', () => {
  const parsed = XmlCfdiParser.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'sample-cfdi40.xml'), 'utf8'), 'user-1');
  assert.ok(parsed.success, parsed.error);
  assert.deepEqual(parsed.parties, {
    emisor: {rfc: 'AAA010101AAA', name: 'PROVEEDOR SINTETICO DE PRUEBAS', regime: '601'},
    receptor: {rfc: 'XAXX010101000', name: 'PUBLICO EN GENERAL', regime: '616'},
  });
  assert.equal(XmlCfdiParser.parse('<xml/>', 'user-1').parties, undefined);
});

test('home summary orders pending work by the decision it needs and only counts XML invoices as matchable', () => {
  const movements = MatchingEngineService.evaluateBatch(SEED_TRANSACTIONS, SEED_CFDIS, SEED_PROFILE);
  const summary = buildHomeSummary(movements, SEED_CFDIS, SEED_PROFILE.rfc);
  assert.equal(summary.stage, 'ready');
  assert.equal(summary.linked, 3);
  assert.deepEqual(summary.pending.map(item => item.action), ['choose', 'upload']);
  const paused = {...movements.find(item => item.status === 'discrepancia')!, id: 'paused', reconciliationLocked: true};
  assert.deepEqual(buildHomeSummary([paused, ...movements], SEED_CFDIS, SEED_PROFILE.rfc).pending.map(item => item.action), ['choose', 'upload', 'resume']);
  assert.equal(buildHomeSummary([], [], SEED_PROFILE.rfc).stage, 'empty');
  assert.equal(buildHomeSummary([], SEED_CFDIS, SEED_PROFILE.rfc).stage, 'documents-only');
  assert.equal(buildHomeSummary(movements, [], SEED_PROFILE.rfc).stage, 'movements-only');
  const notMatchable: CfdiRecord[] = [{...SEED_CFDIS[0], sourceType: 'manual', uuidSat: ''}, {...SEED_CFDIS[1], tipoComprobante: 'P', total: 0, currency: 'XXX'}, {...SEED_CFDIS[2], statusSat: 'cancelado'}];
  assert.equal(buildHomeSummary(movements, notMatchable, SEED_PROFILE.rfc).matchableInvoices, 0);
});
