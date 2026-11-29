import {z} from 'zod';
import {clientSchema, emptyFields, invoiceFieldsSchema, issuerSchema} from '../../../lib/invoiceDemo';
import {aiConfigured, enforceDailyAiBudget} from '../../../server/ai';
import {getAuth, requireUser} from '../../../server/auth';
import {databaseConfigured, getPool} from '../../../server/db';
import {mailConfigured} from '../../../server/mail';
import {assertSameOrigin, errorResponse, HttpError, readJson} from '../../../server/http';
import {evidenceDraft, extractInvoiceDemo} from '../../../server/invoiceDemoExtraction';
import {InvoiceDemoRepository} from '../../../server/invoiceDemoRepository';
import {enforceAccountLimit} from '../../../server/rateLimit';

export const dynamic = 'force-dynamic';
const headers = {'Cache-Control': 'no-store'};
const draftId = z.uuid();
const version = z.number().int().min(1).max(1_000_000);
const action = z.discriminatedUnion('kind', [
  z.object({kind: z.literal('analyze'), id: draftId, text: z.string().trim().min(3).max(1600), effort: z.enum(['medium', 'high']).default('medium')}),
  z.object({kind: z.literal('manual'), id: draftId}),
  z.object({kind: z.literal('update'), id: draftId, version, fields: invoiceFieldsSchema}),
  z.object({kind: z.literal('confirm'), id: draftId, version, issuer: issuerSchema}),
  z.object({kind: z.literal('cancel'), id: draftId}),
  z.object({kind: z.literal('saveIssuer'), issuer: issuerSchema}),
  z.object({kind: z.literal('saveClient'), client: clientSchema, originalRfc: clientSchema.shape.rfc.optional()}),
  z.object({kind: z.literal('examples')}),
]);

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
    let notice: string | undefined;
    switch (input.kind) {
      case 'analyze': {
        draft = await repo.find(user.id, input.id);
        if (draft) {
          if (draft.text !== input.text) throw new HttpError(409, 'Ese intento corresponde a otra venta.');
          break;
        }
        let payload = evidenceDraft(input.text);
        if (aiConfigured()) {
          try {
            await enforceAccountLimit(user.id, 'invoice-demo-ai', 15, 3600);
            await enforceDailyAiBudget();
            payload = await extractInvoiceDemo(input.text, input.effort);
          } catch (error) {
            if (!(error instanceof HttpError) || error.status < 429) throw error;
            notice = 'Claude no respondió. Puedes revisar lo detectado y completar el borrador.';
          }
        }
        draft = await repo.createDraft(user.id, input.id, input.text, payload);
        break;
      }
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
    return Response.json({demo: true, workspace: await repo.workspace(user.id, user.name, aiConfigured()), draft, notice}, {headers});
  } catch (error) {
    return errorResponse(error);
  }
}
