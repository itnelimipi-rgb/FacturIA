import {CLIENT_FIELDS, isFieldValid, shortClientName, type ClientData, type ClientField} from '../../lib/demo/chat';
import type {Issuer} from '../../lib/demo/clients';
import type {InvoiceStatus as Status} from '../../lib/demo/invoices';
import {centsToMoney, ivaCents, totalCents} from '../../lib/demo/money';
import {InvoiceStatus} from '../ui/Status';

const fieldLabels: Record<ClientField, string> = {rfc: 'RFC', postalCode: 'Código postal', regime: 'Régimen fiscal'};

export function InvoiceData({data}: {data: ClientData}) {
  return (
    <dl className="paper-fields">
      {CLIENT_FIELDS.map(field => {
        const valid = isFieldValid(field, data[field]);
        return (
          <div key={field} className={valid ? 'between detail-row' : 'between detail-row paper-missing'}>
            <dt>{fieldLabels[field]}</dt>
            <dd className="font-semibold">{valid ? data[field] : 'Falta'}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function InvoicePaper({client, data, concept, subtotal, status, issuer, folio, date}: {
  client: string;
  data?: ClientData;
  concept: string;
  subtotal: number;
  status?: Status;
  issuer?: Issuer;
  folio?: string;
  date?: string;
}) {
  return (
    <article className="white-paper invoice-paper">
      <div className="between paper-header">
        <div><h2>{folio || 'Factura'}</h2><p className="muted small">{date || 'CFDI 4.0 · Ingreso · Ejemplo'}</p></div>
        {status && <InvoiceStatus status={status} />}
      </div>
      <div className={issuer ? 'paper-parties' : undefined}>
        {issuer && <div><span className="muted small">Emisor</span><p><strong>{issuer.name}</strong></p><p className="small">RFC {issuer.rfc}</p></div>}
        <div><span className="muted small">Cliente</span><p><strong>{shortClientName(client)}</strong></p></div>
      </div>
      {data && <InvoiceData data={data} />}
      <div className="between paper-concept"><strong>{concept}</strong><span>{centsToMoney(subtotal)}</span></div>
      <p className="note">Uso G01 · Pago PUE · Transferencia (03)</p>
      <dl className="paper-fields">
        <div className="between"><dt>Subtotal</dt><dd>{centsToMoney(subtotal)}</dd></div>
        <div className="between"><dt>IVA</dt><dd>{centsToMoney(ivaCents(subtotal))}</dd></div>
        <div className="between paper-total"><dt>Total</dt><dd>{centsToMoney(totalCents(subtotal))}</dd></div>
      </dl>
      <p className="note">Importes de ejemplo. El IVA es ilustrativo.</p>
    </article>
  );
}
