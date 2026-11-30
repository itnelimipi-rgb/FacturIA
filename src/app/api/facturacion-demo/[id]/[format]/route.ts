import {z} from 'zod';
import {requireUser} from '../../../../../server/auth';
import {getPool} from '../../../../../server/db';
import {HttpError, errorResponse} from '../../../../../server/http';
import {invoiceDemoPdf, invoiceDemoXml} from '../../../../../server/invoiceDemoFiles';
import {InvoiceDemoRepository} from '../../../../../server/invoiceDemoRepository';
import {enforceAccountLimit} from '../../../../../server/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request, {params}: {params: Promise<{id: string; format: string}>}) {
  try {
    const user = await requireUser(request);
    const route = z.object({id: z.uuid(), format: z.enum(['pdf', 'xml'])}).parse(await params);
    await enforceAccountLimit(user.id, 'invoice-demo-download', 25, 60);
    const draft = await new InvoiceDemoRepository(getPool()).find(user.id, route.id);
    if (!draft?.output || draft.status === 'draft') throw new HttpError(404, 'No hay un documento guardado para descargar.');
    const pdf = route.format === 'pdf';
    const body = pdf
      ? new Uint8Array(await invoiceDemoPdf(draft.output, draft.status, draft.createdAt))
      : invoiceDemoXml(draft.output, draft.status);
    return new Response(body, {headers: {
      'Content-Type': pdf ? 'application/pdf' : 'application/xml; charset=utf-8',
      'Content-Disposition': 'attachment; filename="FacturIA-' + draft.output.folioInterno + '.' + route.format + '"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    }});
  } catch (error) {
    return errorResponse(error);
  }
}
