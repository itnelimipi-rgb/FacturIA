'use client';

import {ChevronDown, ChevronRight, Eye, Mail, Pencil, Plus, Search} from 'lucide-react';
import Link from 'next/link';
import {useId, useState} from 'react';
import {shortClientName} from '../../lib/demo/chat';
import {filterInvoices, formatInvoiceDate, invoiceCountLabel, invoiceMonth, invoiceTotal, MONTHS, type Invoice, type InvoiceStatus as Status} from '../../lib/demo/invoices';
import {centsToMoney} from '../../lib/demo/money';
import {DEMO_MONTH, NOTHING_SENT_NOTICE} from '../../lib/demo/script';
import {Modal} from '../ui/Modal';
import {InvoiceStatus} from '../ui/Status';
import {useDemo} from './DemoProvider';
import {InvoicePaper} from './InvoicePaper';

const modes: {label: string; value: '' | Status}[] = [
  {label: 'Todas', value: ''}, {label: 'Emitidas', value: 'emitida'}, {label: 'Borradores', value: 'borrador'}, {label: 'Canceladas', value: 'cancelada'},
];

function InvoiceDetail({invoice, onClose}: {invoice: Invoice; onClose: () => void}) {
  const {dispatch} = useDemo();
  const [cancel, setCancel] = useState(false);
  const [notice, setNotice] = useState('');
  const [reason, setReason] = useState('02');
  return (
    <Modal title={cancel ? `¿Cancelar la factura ${invoice.folio}?` : 'Detalle de factura'} onClose={onClose}>
      {cancel ? (
        <form className="stack" onSubmit={event => {
          event.preventDefault();
          dispatch({type: 'cancelInvoice', invoiceId: invoice.id, reason});
          setCancel(false);
          setNotice('Factura de ejemplo cancelada.');
        }}>
          <p>La factura quedará como cancelada en el demo.</p>
          <label className="field">Motivo
            <span className="select-wrap">
              <select className="control" value={reason} onChange={event => setReason(event.target.value)}>
                <option value="02">02 · Comprobante con errores sin relación</option>
                <option value="03">03 · No se llevó a cabo la operación</option>
                <option value="04">04 · Operación nominativa en factura global</option>
              </select>
              <ChevronDown aria-hidden="true" />
            </span>
          </label>
          <div className="actions"><button className="button" type="button" onClick={() => setCancel(false)}>Volver</button><button className="button danger-button" type="submit">Cancelar factura</button></div>
        </form>
      ) : (
        <>
          <InvoicePaper folio={invoice.folio} status={invoice.status} client={invoice.client} data={invoice.clientData}
            date={formatInvoiceDate(invoice.date)} concept={invoice.concept} subtotal={invoice.subtotalCents} />
          {invoice.status === 'borrador' && <Link className="button primary" href="/demo" onClick={() => { dispatch({type: 'completeDraft', invoiceId: invoice.id}); onClose(); }}><Pencil aria-hidden="true" />Completar datos</Link>}
          {invoice.status === 'emitida' && (
            <>
              <div className="actions">
                <button className="button primary" type="button" onClick={() => setNotice(NOTHING_SENT_NOTICE)}><Mail aria-hidden="true" />Enviar al cliente</button>
                {['PDF', 'XML'].map(file => <button className="button" type="button" key={file} aria-label={`Descargar ${file}`} onClick={() => setNotice(NOTHING_SENT_NOTICE)}>{file}</button>)}
              </div>
              <button className="button text-button error" type="button" onClick={() => setCancel(true)}>Cancelar factura</button>
            </>
          )}
          {invoice.cancellationReason && <p className="muted">Motivo de cancelación {invoice.cancellationReason}</p>}
          {notice && <p role="status">{notice}</p>}
        </>
      )}
    </Modal>
  );
}

export function InvoicesScreen() {
  const {state, dispatch} = useDemo();
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(state.invoicesMonth);
  const [mode, setMode] = useState<'' | Status>('');
  const [selectedId, setSelectedId] = useState('');
  const group = useId();
  const items = filterInvoices(state.invoices, {query, month, client: ''})
    .filter(invoice => !mode || invoice.status === mode)
    .sort((a, b) => b.date.localeCompare(a.date));
  const issuedThisMonth = state.invoices.filter(invoice => invoice.status === 'emitida' && invoiceMonth(invoice) === DEMO_MONTH);
  const issuedTotal = issuedThisMonth.reduce((sum, invoice) => sum + invoiceTotal(invoice), 0);
  const drafts = state.invoices.filter(invoice => invoice.status === 'borrador').length;
  const selected = state.invoices.find(invoice => invoice.id === selectedId);

  function clear() {
    setQuery('');
    setMonth('');
    setMode('');
  }

  return (
    <main className="workspace-page invoice-page">
      <header className="page-title between">
        <div><h1>Mis facturas</h1><p className="muted">En noviembre emitiste {invoiceCountLabel(issuedThisMonth.length)} por {centsToMoney(issuedTotal)}. {drafts > 0 && `Tienes ${drafts} ${drafts === 1 ? 'borrador sin terminar' : 'borradores sin terminar'}.`}</p></div>
        <Link className="button primary new-invoice" href="/demo" onClick={() => dispatch({type: 'reset'})}><Plus aria-hidden="true" />Nueva factura</Link>
      </header>
      <div className="invoice-filters">
        <fieldset className="segments">
          <legend className="sr-only">Estado de factura</legend>
          {modes.map(({label, value}) => <label key={label}><input className="sr-only" type="radio" name={group} value={value} checked={mode === value} onChange={() => setMode(value)} /><span>{label}</span></label>)}
        </fieldset>
        <div className="filter-fields">
          <label className="field"><span className="sr-only">Buscar por cliente o folio</span>
            <span className="search-field"><Search aria-hidden="true" /><input className="control" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por cliente o folio" /></span>
          </label>
          <label className="field"><span className="sr-only">Mes</span>
            <span className="select-wrap"><select className="control" value={month} onChange={event => setMonth(event.target.value)}><option value="">Todos los meses</option>{MONTHS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select><ChevronDown aria-hidden="true" /></span>
          </label>
        </div>
      </div>
      <p className="note" role="status">{invoiceCountLabel(items.length)} · Importes de ejemplo</p>
      {items.length === 0 ? (
        <div className="empty stack"><h2>Nada con esa búsqueda</h2><p className="muted">Prueba con el nombre del cliente o el folio, por ejemplo EJ-0004.</p><button className="button" type="button" onClick={clear}>Borrar búsqueda</button></div>
      ) : (
        <>
          <table className="invoice-table" aria-label="Lista de facturas">
            <thead><tr>{['Cliente', 'Fecha', 'Folio', 'Total', 'Estado', 'Acciones'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{items.map(invoice => (
              <tr key={invoice.id}>
                <td><strong>{shortClientName(invoice.client)}</strong><small>{invoice.concept}</small></td>
                <td>{formatInvoiceDate(invoice.date)}</td><td>{invoice.folio || 'Sin folio'}</td>
                <td className="amount">{centsToMoney(invoiceTotal(invoice))}</td>
                <td><InvoiceStatus status={invoice.status} /></td>
                <td>{invoice.status === 'borrador'
                  ? <Link className="button" href="/demo" onClick={() => dispatch({type: 'completeDraft', invoiceId: invoice.id})}><Pencil aria-hidden="true" />Completar datos</Link>
                  : <button className="button" type="button" onClick={() => setSelectedId(invoice.id)} aria-label={`Ver factura ${invoice.folio}`}><Eye aria-hidden="true" />Ver</button>}</td>
              </tr>
            ))}</tbody>
          </table>
          <div className="invoice-list">
            {MONTHS.map(period => {
              const group = items.filter(invoice => invoiceMonth(invoice) === period.value);
              if (!group.length) return null;
              return <section key={period.value}><h2>{period.label.split(' ')[0]}</h2><ul role="list">
                {group.map(invoice => <li key={invoice.id}><button type="button" onClick={() => setSelectedId(invoice.id)}>
                  <span><strong>{shortClientName(invoice.client)}</strong><small>{invoice.folio ? `${formatInvoiceDate(invoice.date)} · ${invoice.folio}` : 'Faltan datos'}</small></span>
                  <span className="invoice-list-amount"><strong>{centsToMoney(invoiceTotal(invoice))}</strong><InvoiceStatus status={invoice.status} compact /></span>
                  <ChevronRight aria-hidden="true" />
                </button></li>)}
              </ul></section>;
            })}
          </div>
        </>
      )}
      {selected && <InvoiceDetail invoice={selected} onClose={() => setSelectedId('')} />}
    </main>
  );
}
