'use client';

import {useState} from 'react';
import {ChevronDown, CircleCheck, Download, Pencil, Plus, Search} from 'lucide-react';
import {CLIENTS, MONTHS, filterInvoices, formatInvoiceDate, invoiceCountLabel, invoiceTotal, type Invoice} from '../../lib/demo/invoices';
import {centsToMoney} from '../../lib/demo/money';
import {NOTHING_SENT_NOTICE} from '../../lib/demo/script';
import {Corners} from '../ui/Corners';
import {OutlineButton, OutlineLink, PrimaryLink} from '../ui/buttons';
import {Tag} from '../ui/Tag';
import {DemoHeader} from './DemoHeader';
import {useDemo} from './DemoProvider';

const icon = {'aria-hidden': true, strokeWidth: 1.5, className: 'flex-none'} as const;
const control = 'min-h-12 w-full rounded-none border border-edge bg-paper text-base text-ink placeholder:text-ink-muted focus-visible:border-cyan-deep';
const columns = 'grid grid-cols-[minmax(0,2.4fr)_112px_104px_128px_200px_184px] items-center gap-4';
const columnHead = 'text-xs font-semibold tracking-[.08em] text-ink-muted uppercase';
const emptyMessage = 'No hay facturas con esos filtros. Prueba con otro mes o cliente.';

function SelectField({label, value, onChange, options}: {label: string; value: string; onChange: (value: string) => void; options: readonly {value: string; label: string}[]}) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      <span className="relative block">
        <select value={value} onChange={event => onChange(event.target.value)} className={`${control} appearance-none pr-10 pl-3.5`}>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown {...icon} size={18} className="pointer-events-none absolute top-[15px] right-3 text-ink" />
      </span>
    </label>
  );
}

function StatusTag({status}: {status: Invoice['status']}) {
  return status === 'emitida'
    ? <Tag tone="green" icon={<CircleCheck {...icon} size={14} />}>Emitida</Tag>
    : <Tag tone="violet" icon={<Pencil {...icon} size={14} />}>Borrador: faltan datos</Tag>;
}

/** Emitida: PDF y XML (en el demo solo avisan). Borrador: completar los datos en el chat. */
function Actions({invoice, onFiles, onComplete}: {invoice: Invoice; onFiles: () => void; onComplete: () => void}) {
  if (invoice.status === 'borrador') {
    return (
      <OutlineLink href="/demo" size="sm" tone="subtle" aria-label={`Completar datos de ${invoice.client}`} onClick={onComplete}>
        <Pencil {...icon} size={16} />
        Completar datos
      </OutlineLink>
    );
  }
  return (
    <>
      <OutlineButton size="sm" tone="subtle" className="min-w-[88px]" aria-label={`Descargar PDF de ${invoice.client}`} onClick={onFiles}>
        <Download {...icon} size={16} />
        PDF
      </OutlineButton>
      <OutlineButton size="sm" tone="subtle" className="min-w-[88px]" aria-label={`Descargar XML de ${invoice.client}`} onClick={onFiles}>
        <Download {...icon} size={16} />
        XML
      </OutlineButton>
    </>
  );
}

/** «Mis facturas»: datos de ejemplo con búsqueda y filtros. Tarjetas por debajo de 1280 px, tabla desde ahí. */
export function InvoicesScreen() {
  const {state, dispatch} = useDemo();
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(state.invoicesMonth);
  const [client, setClient] = useState('');
  const [notice, setNotice] = useState('');
  const items = filterInvoices(state.invoices, {query, month, client});
  const nothingSent = () => setNotice(NOTHING_SENT_NOTICE);
  const newInvoice = () => dispatch({type: 'reset'});

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DemoHeader current="facturas" />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 pt-5 pb-6 xl:px-14 xl:pt-10 xl:pb-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="m-0 mb-4 font-display text-[28px] leading-[1.1] font-semibold tracking-[-0.025em] text-ink xl:mb-0 xl:text-4xl xl:tracking-[-0.03em]">Mis facturas</h1>
          <div className="hidden xl:block">
            <PrimaryLink href="/demo" onClick={newInvoice} className="px-[26px]">
              <Plus {...icon} size={20} />
              Nueva factura
            </PrimaryLink>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:mt-7 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,.9fr)_minmax(0,1.2fr)] xl:gap-4">
          <label className="col-span-2 grid gap-1.5 xl:col-span-1">
            <span className="text-[13px] font-semibold text-ink">Buscar</span>
            <span className="relative block">
              <Search {...icon} size={18} className="pointer-events-none absolute top-[15px] left-3.5 text-ink-muted" />
              <input type="text" inputMode="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Cliente o folio" autoComplete="off" className={`${control} pr-3.5 pl-11`} />
            </span>
          </label>
          <SelectField label="Mes" value={month} onChange={setMonth} options={[{value: '', label: 'Todos'}, ...MONTHS]} />
          <SelectField label="Cliente" value={client} onChange={setClient} options={[{value: '', label: 'Todos'}, ...CLIENTS.map(name => ({value: name, label: name}))]} />
        </div>
        <p role="status" className="mt-[18px] mb-0 text-[13px] font-semibold text-ink-muted xl:mt-7 xl:mb-3.5">{invoiceCountLabel(items.length)} · Importes de ejemplo</p>
        <p role="status" className={`m-0 text-[13px] leading-[1.4] font-semibold text-ink ${notice ? 'mt-2' : ''}`}>{notice}</p>

        {items.length === 0 && <p className="mt-4 mb-0 border border-dashed border-edge p-4 text-[15px] text-ink-muted xl:hidden">{emptyMessage}</p>}
        <ul role="list" className="m-0 mt-1.5 list-none p-0 xl:hidden">
          {items.map(invoice => (
            <li key={invoice.id} className="grid gap-2.5 border-b border-line py-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 text-base leading-[1.3] font-semibold text-ink">{invoice.client}</span>
                <span className="flex-none font-display text-base font-semibold tabular-nums text-ink">{centsToMoney(invoiceTotal(invoice))}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <span className="text-[13px] tabular-nums text-ink-muted">{formatInvoiceDate(invoice.date)} · {invoice.folio || 'Sin folio'}</span>
                <StatusTag status={invoice.status} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Actions invoice={invoice} onFiles={nothingSent} onComplete={() => dispatch({type: 'completeDraft', invoiceId: invoice.id})} />
              </div>
            </li>
          ))}
        </ul>

        <div role="table" aria-label="Lista de facturas" className="blueprint hidden xl:block">
          <Corners />
          <div role="row" className={`${columns} border-b border-frame px-6 py-3.5`}>
            <span role="columnheader" className={columnHead}>Cliente</span>
            <span role="columnheader" className={columnHead}>Fecha</span>
            <span role="columnheader" className={columnHead}>Folio</span>
            <span role="columnheader" className={`${columnHead} text-right`}>Total</span>
            <span role="columnheader" className={columnHead}>Estado</span>
            <span role="columnheader" className={`${columnHead} text-right`}>Descargas</span>
          </div>
          {items.length === 0 && <p className="m-0 px-6 py-7 text-[15px] text-ink-muted">{emptyMessage}</p>}
          {items.map(invoice => (
            <div key={invoice.id} role="row" className={`${columns} border-b border-line px-6 py-3`}>
              <span role="cell" className="text-[15px] leading-[1.35] font-semibold text-ink">{invoice.client}</span>
              <span role="cell" className="text-sm tabular-nums text-ink-muted">{formatInvoiceDate(invoice.date)}</span>
              <span role="cell" className="text-sm tabular-nums text-ink-muted">{invoice.folio || 'Sin folio'}</span>
              <span role="cell" className="text-right font-display text-base font-semibold tabular-nums text-ink">{centsToMoney(invoiceTotal(invoice))}</span>
              <span role="cell"><StatusTag status={invoice.status} /></span>
              <span role="cell" className="flex justify-end gap-2">
                <Actions invoice={invoice} onFiles={nothingSent} onComplete={() => dispatch({type: 'completeDraft', invoiceId: invoice.id})} />
              </span>
            </div>
          ))}
        </div>
      </main>
      <div className="sticky bottom-0 border-t border-line bg-bg px-5 pt-3.5 pb-5 xl:hidden">
        <PrimaryLink href="/demo" onClick={newInvoice} className="w-full">
          <Plus {...icon} size={20} />
          Nueva factura
        </PrimaryLink>
      </div>
    </div>
  );
}
