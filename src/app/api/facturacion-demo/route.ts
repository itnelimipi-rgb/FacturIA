import {z} from 'zod';
import {clientSchema, draftTurns, emptyFields, invoiceFieldsSchema, issuerProfileSchema, issuerSchema, transferSchema, type InvoiceFields, type Transfer} from '../../../lib/invoiceDemo';
import {classifyHelp, looksLikeTransferReceipt, proposals, readTransfer, suggestedConcept, type Advice} from '../../../lib/invoiceDemoHelp';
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
  z.object({kind: z.literal('assist'), id: draftId, version, text: message, effort, fields: invoiceFieldsSchema}),
  z.object({kind: z.literal('transfer'), id: draftId, version: version.optional(), transfer: transferSchema, fields: invoiceFieldsSchema.optional()}),
  z.object({kind: z.literal('deleteDraft'), id: draftId, version}),
  z.object({kind: z.literal('update'), id: draftId, version, fields: invoiceFieldsSchema}),
  z.object({kind: z.literal('confirm'), id: draftId, version, issuer: issuerSchema}),
  z.object({kind: z.literal('cancel'), id: draftId}),
  z.object({kind: z.literal('saveIssuer'), issuer: issuerProfileSchema}),
  z.object({kind: z.literal('saveClient'), client: clientSchema, originalRfc: clientSchema.shape.rfc.optional()}),
  z.object({kind: z.literal('examples')}),
]);

async function analyzeMessage(text: string, level: 'medium' | 'high', userId: string, base: InvoiceFields): Promise<Analysis> {
  const fallback = {...evidenceDraft(text, undefined, base), topic: classifyHelp(text)};
  const shortReply = /^(?:RFC\s*[:=]?\s*)?[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/iu.test(text)
    || (text.length <= 65 && !!(fallback.inclusivePrice || fallback.fields.unitPrice || fallback.fields.subtotal || fallback.evidence.description === text)
      && !/\b(?:vend[ií]|vendimos|entregu[eé]|a nombre de|cliente\s*:|para\s+)\b|[;\n]/iu.test(text));
  const straightforward = /^(?:[¿¡]\s*)?(?:qu[eé] (?:necesito|necesitas|falta)|(?:revisa|verifica) (?:el total|la factura)|no (?:conozco al (?:comprador|cliente)|tengo (?:sus datos|datos fiscales)))/iu.test(text)
    && !/\b(?:vend[ií]|entregu[eé]|a nombre de|para (?!facturar\b|hacer la factura\b)|cliente\s*:)|[;\n]/iu.test(text);
  if (!aiConfigured() || (level === 'medium' && (straightforward || shortReply))) return fallback;
  try {
    await enforceAccountLimit(userId, 'invoice-demo-ai', 25, 3600);
    await enforceDailyAiBudget();
    return await extractInvoiceDemo(text, level, undefined, base);
  } catch (error) {
    if (!(error instanceof HttpError) || error.status < 429) throw error;
    return fallback;
  }
}

const receiptMessage = 'Comprobante de transferencia';
const historyLimit = 20;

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
    switch (input.kind) {
      case 'analyze':
      case 'assist':
      case 'transfer': {
        const existing = await repo.find(user.id, input.id);
        const version = 'version' in input ? input.version : undefined;
        if (version !== undefined) {
          if (existing?.status !== 'draft') throw new HttpError(404, 'Vuelve a abrir un borrador para continuar.');
          if (existing.version !== version) throw new HttpError(409, 'El borrador cambió. Vuelve a abrirlo desde Mis facturas.');
        }
        const raw = 'text' in input ? input.text : '';
        const payment = input.kind === 'transfer' ? input.transfer : looksLikeTransferReceipt(raw) ? readTransfer(raw) : undefined;
        const text = payment ? receiptMessage : raw;
        if (existing && version === undefined) {
          if (existing.text !== text) throw new HttpError(409, 'Ese intento corresponde a otra venta.');
          draft = existing;
          break;
        }
        const base = ('fields' in input ? input.fields : undefined) ?? existing?.payload.fields ?? emptyFields;
        const previous = existing?.payload;
        const extractionBase = previous?.evidence.description === suggestedConcept && previous.fields.description === base.description
          ? {...base, description: ''} : base;
        const analysis = payment
          ? {fields: emptyFields, evidence: {}, mode: 'local', topic: 'payment'} as const
          : await analyzeMessage(text, 'effort' in input ? input.effort : 'medium', user.id, extractionBase);
        const payload = payment ? analysis : await repo.reuseClient(user.id, analysis, text, base);
        const issuer = await repo.issuer(user.id);
        transfer = payment?.recognized ? payment : existing?.payload.transfer;
        advice = proposals(base, payload, issuer, analysis.topic, payment ?? transfer, previous);
        const progress = {
          turns: [...draftTurns(existing).slice(-(historyLimit - 2)), {role: 'user' as const, text},
            {role: 'assistant' as const, text: advice.reply, lists: advice.lists}],
          transfer,
          evidence: advice.evidence,
          inclusivePrice: advice.inclusivePrice,
        };
        const fields = {...base, ...advice.changes};
        if (version === undefined) {
          draft = await repo.createDraft(user.id, input.id, text, {...progress, fields, mode: analysis.mode});
        } else {
          draft = await repo.updateDraft(user.id, input.id, version, fields, progress);
        }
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
    return Response.json({demo: true, workspace: await repo.workspace(user.id, user.name, aiConfigured()), draft, advice, transfer}, {headers});
  } catch (error) {
    return errorResponse(error);
  }
}
