import type {Pool} from 'pg';
import {clientSchema, folioLabel, fromClient, invoiceOutput, issuerSchema, normalizeFields, SAMPLE_CLIENT, SAMPLE_ISSUER, type Client, type DraftPayload, type InvoiceFields, type Issuer, type SaleDraft, type Workspace} from '../lib/invoiceDemo';
import {HttpError} from './http';

type DemoSaleRow = {id: string; version: number; status: SaleDraft['status']; description: string; payload: DraftPayload; folio: number | null; output: SaleDraft['output']; created_at: Date};
const readSale = (row: DemoSaleRow): SaleDraft => ({
  id: row.id, version: row.version, status: row.status, text: row.description, payload: row.payload,
  folio: row.folio === null ? null : folioLabel(row.folio), output: row.output, createdAt: row.created_at.toISOString(),
});

export class InvoiceDemoRepository {
  constructor(private readonly db: Pool) {}

  async workspace(userId: string, name: string, aiEnabled: boolean): Promise<Workspace> {
    const [settings, clients, drafts] = await Promise.all([
      this.db.query<{issuer: Issuer; next_folio: number}>('SELECT issuer, next_folio FROM app_invoice_demo_settings WHERE user_id=$1', [userId]),
      this.db.query<{details: Client}>('SELECT details FROM app_invoice_demo_clients WHERE user_id=$1 ORDER BY details->>\'name\', rfc', [userId]),
      this.db.query<DemoSaleRow>('SELECT * FROM app_invoice_demo_sales WHERE user_id=$1 ORDER BY created_at DESC, id LIMIT 100', [userId]),
    ]);
    return {name, aiEnabled, issuer: settings.rows[0]?.issuer ?? null, clients: clients.rows.map(row => row.details),
      drafts: drafts.rows.map(readSale), nextFolio: folioLabel(settings.rows[0]?.next_folio ?? 1)};
  }

  async find(userId: string, id: string) {
    const result = await this.db.query<DemoSaleRow>('SELECT * FROM app_invoice_demo_sales WHERE user_id=$1 AND id=$2', [userId, id]);
    return result.rows[0] ? readSale(result.rows[0]) : null;
  }

  async createDraft(userId: string, id: string, text: string, payload: DraftPayload) {
    const current = await this.find(userId, id);
    if (current) {
      if (current.text !== text) throw new HttpError(409, 'Ese intento corresponde a otra venta.');
      return current;
    }
    const entries = await this.db.query<{details: Client}>(
      'SELECT details FROM app_invoice_demo_clients WHERE user_id=$1 AND CASE WHEN $2<>\'\' THEN rfc=$2 ELSE lower(details->>\'name\')=lower($3) END LIMIT 2',
      [userId, payload.fields.rfc, payload.fields.customer],
    );
    // Reuse a client only when the match is unique and their saved fields agree with what was written.
    if (entries.rows.length === 1) {
      const client = entries.rows[0].details;
      const saved = fromClient(payload.fields, client);
      const comparison = ['customer', 'rfc', 'postalCode', 'regime', 'cfdiUse'] as const;
      if (comparison.every(field => !payload.fields[field] || payload.fields[field].toUpperCase() === saved[field].toUpperCase())) {
        const evidence = {...payload.evidence};
        for (const field of comparison) if (!payload.fields[field]) evidence[field] = 'Ficha guardada · ' + client.name;
        payload = {...payload, fields: {...saved, customer: payload.fields.customer || saved.customer}, evidence};
      }
    }
    const result = await this.db.query<DemoSaleRow>(
      'INSERT INTO app_invoice_demo_sales(user_id,id,description,payload) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,id) DO NOTHING RETURNING *',
      [userId, id, text, payload],
    );
    if (result.rows[0]) return readSale(result.rows[0]);
    const concurrent = await this.find(userId, id);
    if (!concurrent || concurrent.text !== text) throw new HttpError(409, 'Vuelve a intentar con esta venta.');
    return concurrent;
  }

  async updateDraft(userId: string, id: string, version: number, changes: InvoiceFields) {
    const old = await this.find(userId, id);
    if (!old) throw new HttpError(404, 'No encontramos ese borrador.');
    const fields = normalizeFields(changes);
    const evidence = {...old.payload.evidence};
    for (const field of Object.keys(fields) as (keyof InvoiceFields)[]) {
      if (fields[field] !== old.payload.fields[field]) {
        if (fields[field]) evidence[field] = 'Captura confirmada en el formulario';
        else delete evidence[field];
      }
    }
    const result = await this.db.query<DemoSaleRow>(
      "UPDATE app_invoice_demo_sales SET payload=$4, version=version+1, updated_at=now() WHERE user_id=$1 AND id=$2 AND version=$3 AND status='draft' RETURNING *",
      [userId, id, version, {...old.payload, fields, evidence}],
    );
    if (!result.rows[0]) throw new HttpError(409, 'El borrador cambió. Vuelve a abrirlo desde Mis facturas.');
    return readSale(result.rows[0]);
  }

  async setIssuer(userId: string, data: Issuer) {
    const issuer = issuerSchema.parse(data);
    await this.db.query(
      'INSERT INTO app_invoice_demo_settings(user_id,issuer) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET issuer=excluded.issuer, updated_at=now()',
      [userId, issuer],
    );
  }

  async saveClient(userId: string, data: Client, originalRfc?: string) {
    const client = clientSchema.parse(data);
    if (originalRfc) {
      const result = await this.db.query(
        'UPDATE app_invoice_demo_clients SET rfc=$3, details=$4, updated_at=now() WHERE user_id=$1 AND rfc=$2',
        [userId, originalRfc, client.rfc, client],
      );
      if (!result.rowCount) throw new HttpError(404, 'No encontramos ese cliente.');
    } else {
      await this.db.query('INSERT INTO app_invoice_demo_clients(user_id,rfc,details) VALUES($1,$2,$3)', [userId, client.rfc, client]);
    }
  }

  async loadExamples(userId: string) {
    const connection = await this.db.connect();
    try {
      await connection.query('BEGIN');
      await connection.query('INSERT INTO app_invoice_demo_settings(user_id,issuer) VALUES($1,$2) ON CONFLICT(user_id) DO NOTHING', [userId, SAMPLE_ISSUER]);
      await connection.query('INSERT INTO app_invoice_demo_clients(user_id,rfc,details) VALUES($1,$2,$3) ON CONFLICT(user_id,rfc) DO NOTHING', [userId, SAMPLE_CLIENT.rfc, SAMPLE_CLIENT]);
      await connection.query('COMMIT');
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    } finally {
      connection.release();
    }
  }

  async confirm(userId: string, id: string, version: number, reviewedIssuer: Issuer) {
    const connection = await this.db.connect();
    try {
      await connection.query('BEGIN');
      const settings = await connection.query<{issuer: Issuer; next_folio: number}>(
        'SELECT issuer, next_folio FROM app_invoice_demo_settings WHERE user_id=$1 FOR UPDATE', [userId],
      );
      const {rows} = await connection.query<DemoSaleRow>('SELECT * FROM app_invoice_demo_sales WHERE user_id=$1 AND id=$2 FOR UPDATE', [userId, id]);
      const row = rows[0];
      if (!row) throw new HttpError(404, 'No encontramos ese borrador.');
      if (row.status === 'saved') {
        await connection.query('COMMIT');
        return readSale(row);
      }
      if (row.status !== 'draft' || row.version !== version) throw new HttpError(409, 'El borrador cambió. Vuelve a revisarlo.');
      const settingsRow = settings.rows[0];
      if (!settingsRow) throw new HttpError(422, 'Completa los datos del emisor en Ajustes.');
      if (Object.entries(reviewedIssuer).some(([field, value]) => settingsRow.issuer[field as keyof Issuer] !== value)) {
        throw new HttpError(409, 'Los datos del emisor cambiaron. Vuelve a abrir y revisar el borrador.');
      }
      const output = invoiceOutput(row.payload.fields, settingsRow.issuer, folioLabel(settingsRow.next_folio));
      if (!output) throw new HttpError(422, 'Revisa los datos pendientes antes de confirmar la estructura.');
      const saved = await connection.query<DemoSaleRow>(
        "UPDATE app_invoice_demo_sales SET status='saved', folio=$3, output=$4, version=version+1, updated_at=now() WHERE user_id=$1 AND id=$2 RETURNING *",
        [userId, id, settingsRow.next_folio, output],
      );
      await connection.query('UPDATE app_invoice_demo_settings SET next_folio=next_folio+1, updated_at=now() WHERE user_id=$1', [userId]);
      await connection.query('COMMIT');
      return readSale(saved.rows[0]);
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    } finally {
      connection.release();
    }
  }

  async cancel(userId: string, id: string) {
    const updated = await this.db.query<DemoSaleRow>(
      "UPDATE app_invoice_demo_sales SET status='canceled', version=version+1, updated_at=now() WHERE user_id=$1 AND id=$2 AND status='saved' RETURNING *",
      [userId, id],
    );
    if (!updated.rows[0]) {
      const old = await this.find(userId, id);
      if (old?.status === 'canceled') return old;
      throw new HttpError(404, 'No encontramos esa estructura guardada.');
    }
    return readSale(updated.rows[0]);
  }
}
