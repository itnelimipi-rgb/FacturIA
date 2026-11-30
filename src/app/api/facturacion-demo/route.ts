import {z} from 'zod';
import {clientSchema, emptyFields, invoiceFieldsSchema, issuerSchema} from '../../../lib/invoiceDemo';
import {classifyHelp, labels, looksLikeTransferReceipt, proposals, readTransfer, type Advice, type Transfer} from '../../../lib/invoiceDemoHelp';
import {aiConfigured, enforceDailyAiBudget} from '../../../server/ai';
import {getAuth, requireUser} from '../../../server/auth';
import {databaseConfigured, getPool} from '../../../server/db';
import {mailConfigured} from '../../../server/mail';
import {assertSameOrigin, errorResponse, HttpError, readJson} from '../../../server/http';
import {evidenceDraft, extractInvoiceDemo, type Analysis} from '../../../server/invoiceDemoExtraction';
import {InvoiceDemoRepository} from '../../../server/invoiceDemoRepository';
import {enforceAccountLimit} from '../../../server/rateLimit';

export const dynamic = 'force-dynamic';
const headers = {'Cache-Control': 'no-store'};
const draftId = z.uuid();
const version = z.number().int().min(1).max(1_000_000);
const message = z.string().trim().min(3).max(1600);
const effort = z.enum(['medium', 'high']).default('medium');
const action = z.discriminatedUnion('kind', [
  z.object({kind: z.literal('analyze'), id: draftId, text: message, effort}),
  z.object({kind: z.literal('manual'), id: draftId}),
  z.object({kind: z.literal('assist'), id: draftId, text: message, effort, fields: invoiceFieldsSchema}),
  z.object({kind: z.literal('deleteDraft'), id: draftId, version}),
  z.object({kind: z.literal('update'), id: draftId, version, fields: invoiceFieldsSchema}),
  z.object({kind: z.literal('confirm'), id: draftId, version, issuer: issuerSchema}),
  z.object({kind: z.literal('cancel'), id: draftId}),
  z.object({kind: z.literal('saveIssuer'), issuer: issuerSchema}),
  z.object({kind: z.literal('saveClient'), client: clientSchema, originalRfc: clientSchema.shape.rfc.optional()}),
  z.object({kind: z.literal('examples')}),
]);

async function analyzeMessage(text: string, level: 'medium' | 'high', userId: string): Promise<Analysis> {
  const fallback = {...evidenceDraft(text), topic: classifyHelp(text)};
  if (!aiConfigured()) return fallback;
  try {
    await enforceAccountLimit(userId, 'invoice-demo-ai', 25, 3600);
    await enforceDailyAiBudget();
    return await extractInvoiceDemo(text, level);
  } catch (error) {
    if (!(error instanceof HttpError) || error.status < 429) throw error;
    return fallback;
  }
}

export async function GET(request: Request) {
  try {
    if (!databaseConfigured()) return Response.json({available: false, workspace: null}, {headers});
    const session = await getAuth().api.getSession({headers: request.headers});
    const workspace = session ? await new InvoiceDemoRepository(getPool()).workspace(session.user.id, session.user.name, aiConfigured()) : null;
    return Response.json({available: true, signup: process.env.ALLOW_SIGNUP === 'true', emailDelivery: mailConfigured(), workspace}, {headers});
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(request);
    const input = action.parse(await readJson(request, 24_000));
    await enforceAccountLimit(user.id, 'invoice-demo-write', 50, 60);
    const repo = new InvoiceDemoRepository(getPool());
    let draft;
    let advice: Advice | undefined;
    let transfer: Transfer | undefined;
    let notice: string | undefined;
    switch (input.kind) {
      case 'analyze':
      case 'assist': {
        const existing = await repo.find(user.id, input.id);
        if (input.kind === 'assist' && existing?.status !== 'draft') throw new HttpError(404, 'Vuelve a abrir un borrador para continuar.');
        if (input.kind === 'analyze' && existing && existing.text !== input.text) throw new HttpError(409, 'Ese intento corresponde a otra venta.');
        if (looksLikeTransferReceipt(input.text)) {
          transfer = readTransfer(input.text);
          advice = {reply: labels.payment, changes: {}, conflicts: [], evidence: {}};
          break;
        }
        const analysis = input.kind === 'analyze' && existing
          ? {...existing.payload, topic: classifyHelp(input.text)}
          : await analyzeMessage(input.text, input.effort, user.id);
        const base = input.kind === 'assist' ? input.fields : emptyFields;
        const payload = await repo.reuseClient(user.id, analysis, input.text);
        const issuer = await repo.issuer(user.id);
        advice = proposals(base, payload, issuer, analysis.topic);
        if (input.kind === 'analyze' && (existing || Object.values(payload.fields).some(Boolean))) {
          const {fields, evidence, mode} = payload;
          draft = existing ?? await repo.createDraft(user.id, input.id, input.text, {fields, evidence, mode});
          advice.changes = {};
        }
        if (analysis.mode !== 'claude' && aiConfigured()) notice = 'La lectura de Claude no estuvo disponible. Revisa las sugerencias disponibles y sigue por el chat.';
        break;
      }
      case 'deleteDraft':
        await repo.deleteDraft(user.id, input.id, input.version);
        break;
      case 'manual':
        draft = await repo.createDraft(user.id, input.id, 'Captura manual', {fields: emptyFields, evidence: {}, mode: 'manual'});
        break;
      case 'update':
        draft = await repo.updateDraft(user.id, input.id, input.version, input.fields);
        break;
      case 'confirm':
        draft = await repo.confirm(user.id, input.id, input.version, input.issuer);
        break;
      case 'cancel':
        draft = await repo.cancel(user.id, input.id);
        break;
      case 'saveIssuer':
        await repo.setIssuer(user.id, input.issuer);
        break;
      case 'saveClient':
        await repo.saveClient(user.id, input.client, input.originalRfc);
        break;
      case 'examples':
        await repo.loadExamples(user.id);
        break;
    }
    return Response.json({demo: true, workspace: await repo.workspace(user.id, user.name, aiConfigured()), draft, notice, advice, transfer}, {headers});
  } catch (error) {
    return errorResponse(error);
  }
}
