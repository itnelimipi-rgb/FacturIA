import type {Pool} from 'pg';
import {buyerName, clientSchema, simplify, folioLabel, fromClient, invoiceOutput, inclusiveAmounts, isSampleIssuer, issuerProfileSchema, normalizeFields, SAMPLE_CLIENT, SAMPLE_ISSUER, type Client, type DraftPayload, type InvoiceFields, type Issuer, type IssuerProfile, type SaleDraft, type Workspace} from '../lib/invoiceDemo';
import {calculatedIva, matchClient} from '../lib/invoiceDemoHelp';
import {HttpError} from './http';

type DemoSaleRow = {id: string; version: number; status: SaleDraft['status']; description: string; payload: DraftPayload; folio: number | null; output: SaleDraft['output']; created_at: Date};
function profile(issuer?: IssuerProfile) {
  if (!issuer) return null;
  return isSampleIssuer(issuer) ? {...SAMPLE_ISSUER, ...issuer} : issuer;
}

const readSale = (row: DemoSaleRow): SaleDraft => {
  let payload = row.payload;
  if (row.status === 'draft' && payload.fields.customer && !buyerName(payload.fields.customer)) {
    const evidence = {...payload.evidence};
    delete evidence.customer;
    payload = {...payload, fields: {...payload.fields, customer: ''}, evidence};
  }
  return {id: row.id, version: row.version, status: row.status, text: row.description, payload,
    folio: row.folio === null ? null : folioLabel(row.folio), output: row.output, createdAt: row.created_at.toISOString()};
};

export class InvoiceDemoRepository {
  constructor(private readonly db: Pool) {}

  async issuer(userId: string): Promise<IssuerProfile | null> {
    const {rows} = await this.db.query<{issuer: IssuerProfile}>('SELECT issuer FROM app_invoice_demo_settings WHERE user_id=$1', [userId]);
    return profile(rows[0]?.issuer);
  }

  async workspace(userId: string, name: string, aiEnabled: boolean): Promise<Workspace> {
    const [settings, clients, drafts] = await Promise.all([
      this.db.query<{issuer: IssuerProfile; next_folio: number}>('SELECT issuer, next_folio FROM app_invoice_demo_settings WHERE user_id=$1', [userId]),
      this.db.query<{details: Client}>('SELECT details FROM app_invoice_demo_clients WHERE user_id=$1 ORDER BY details->>\'name\', rfc', [userId]),
      this.db.query<DemoSaleRow>('SELECT * FROM app_invoice_demo_sales WHERE user_id=$1 ORDER BY created_at DESC, id LIMIT 100', [userId]),
    ]);
    return {name, aiEnabled, issuer: profile(settings.rows[0]?.issuer), clients: clients.rows.map(row => row.details),
      drafts: drafts.rows.map(readSale), nextFolio: folioLabel(settings.rows[0]?.next_folio ?? 1)};
  }

  async find(userId: string, id: string) {
    const result = await this.db.query<DemoSaleRow>('SELECT * FROM app_invoice_demo_sales WHERE user_id=$1 AND id=$2', [userId, id]);
    return result.rows[0] ? readSale(result.rows[0]) : null;
  }

  async reuseClient<T extends DraftPayload>(userId: string, payload: T, utterance: string, base: InvoiceFields): Promise<T> {
    const {rows} = await this.db.query<{details: Client}>('SELECT details FROM app_invoice_demo_clients WHERE user_id=$1', [userId]);
    const clients = rows.map(row => row.details);
    const source = payload.fields;
    const mentioned = matchClient(source, clients, utterance);
    const client = mentioned ?? (!source.customer && !source.rfc ? matchClient(base, clients) : undefined);
    if (!client) return payload;
    const saved = fromClient(source, client);
    const keys = ['customer', 'rfc', 'postalCode', 'regime', 'cfdiUse'] as const;
    const aliased = !source.rfc && mentioned && simplify(source.customer) === simplify(client.name).replace(/^cliente /u, '');
    if (keys.some(field => source[field] && simplify(source[field]) !== simplify(saved[field]) && !(field === 'customer' && aliased))) return payload;
    const evidence = {...payload.evidence};
    for (const field of keys) if (!source[field] || (field === 'customer' && aliased)) evidence[field] = 'Ficha guardada · ' + client.name;
    return {...payload, fields: saved, evidence};
  }

  async createDraft(userId: string, id: string, text: string, payload: DraftPayload) {
    const current = await this.find(userId, id);
    if (current) {
      if (current.text !== text) throw new HttpError(409, 'Ese intento corresponde a otra venta.');
      return current;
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

  async updateDraft(userId: string, id: string, version: number, changes: InvoiceFields,
    progress?: Pick<DraftPayload, 'turns' | 'transfer' | 'evidence' | 'inclusivePrice'>) {
    const old = await this.find(userId, id);
    if (!old) throw new HttpError(404, 'No encontramos ese borrador.');
    const fields = normalizeFields(changes);
    const evidence = {...old.payload.evidence};
    const amounts = ['unitPrice', 'subtotal'] as const;
    let inclusivePrice = progress ? progress.inclusivePrice : old.payload.inclusivePrice;
    if (!progress && inclusivePrice) {
      if (amounts.some(field => fields[field] !== old.payload.fields[field])) inclusivePrice = undefined;
      else if (fields.tax !== old.payload.fields.tax || fields.quantity !== old.payload.fields.quantity) {
        const derived = inclusiveAmounts(inclusivePrice, fields.quantity, fields.tax);
        for (const field of amounts) {
          if (fields[field] && old.payload.evidence[field] !== calculatedIva) continue;
          fields[field] = derived?.[field] ?? '';
          if (fields[field]) evidence[field] = calculatedIva;
        }
      }
    }
    for (const field of Object.keys(fields) as (keyof InvoiceFields)[]) {
      if (fields[field] !== old.payload.fields[field]) {
        if (fields[field]) evidence[field] = progress?.evidence[field]
          ?? (!progress && inclusivePrice && evidence[field] === calculatedIva ? calculatedIva : 'Captura confirmada en el formulario');
        else delete evidence[field];
      }
    }
    const result = await this.db.query<DemoSaleRow>(
      "UPDATE app_invoice_demo_sales SET payload=$4, version=version+1, updated_at=now() WHERE user_id=$1 AND id=$2 AND version=$3 AND status='draft' RETURNING *",
      [userId, id, version, {...old.payload, ...progress, fields, evidence, inclusivePrice}],
    );
    if (!result.rows[0]) throw new HttpError(409, 'El borrador cambió. Vuelve a abrirlo desde Mis facturas.');
    return readSale(result.rows[0]);
  }

  async setIssuer(userId: string, data: IssuerProfile) {
    const issuer = issuerProfileSchema.parse(data);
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
      const output = invoiceOutput(row.payload.fields, settingsRow.issuer, folioLabel(settingsRow.next_folio), row.payload.inclusivePrice);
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

  async deleteDraft(userId: string, id: string, version: number) {
    const result = await this.db.query("DELETE FROM app_invoice_demo_sales WHERE user_id=$1 AND id=$2 AND version=$3 AND status='draft'", [userId, id, version]);
    if (result.rowCount) return;
    const existing = await this.find(userId, id);
    if (!existing) throw new HttpError(404, 'No encontramos ese borrador.');
    throw new HttpError(409, 'El borrador cambió o ya se confirmó. Vuelve a cargar Mis facturas.');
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
