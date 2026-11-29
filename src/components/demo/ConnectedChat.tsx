'use client';

import {ArrowUp, Check, ChevronDown, CircleCheck, Download, Eye, FileText, LoaderCircle, Pencil, Plus} from 'lucide-react';
import Link from 'next/link';
import {useState, type FormEvent} from 'react';
import {fieldLabels, fields, fiscalNote, formatCents, fromClient, reviewInvoice, SAMPLE_SALE, type Field, type InvoiceFields, type SaleDraft, type Workspace} from '../../lib/invoiceDemo';
import {useConnectedDemo} from './ConnectedProvider';

const selectOptions: Partial<Record<Field, [string, string][]>> = {
  currency: [['MXN', 'MXN · Pesos mexicanos']],
  tax: [['0', 'Tasa 0%'], ['16', 'Tasa 16%'], ['exento', 'Exento']],
  paymentForm: [['01', '01 · Efectivo'], ['02', '02 · Cheque'], ['03', '03 · Transferencia'], ['04', '04 · Tarjeta de crédito'], ['28', '28 · Tarjeta de débito'], ['29', '29 · Tarjeta de servicios'], ['99', '99 · Por definir']],
  paymentMethod: [['PUE', 'PUE · Una exhibición'], ['PPD', 'PPD · Parcialidades o diferido']],
};

function InvoicePreview({data, workspace}: {data: InvoiceFields; workspace: Workspace}) {
  const review = reviewInvoice(data, workspace.issuer);
  return <article className="white-paper invoice-paper">
    <div className="paper-header"><h2>Estructura de factura</h2><p className="note">{fiscalNote}</p></div>
    <dl className="paper-fields">
      <div className="between detail-row"><dt>Emisor</dt><dd>{workspace.issuer?.name || 'Falta'}</dd></div>
      <div className="between detail-row"><dt>Cliente</dt><dd>{data.customer || 'Falta'}</dd></div>
      <div className="between detail-row"><dt>RFC</dt><dd>{data.rfc || 'Falta'}</dd></div>
      <div className="between detail-row"><dt>Concepto</dt><dd>{[data.quantity, data.unit, data.description].filter(Boolean).join(' ') || 'Falta'}</dd></div>
      <div className="between"><dt>Subtotal</dt><dd>{review.subtotal === null ? 'Por definir' : '$' + formatCents(review.subtotal)}</dd></div>
      <div className="between"><dt>IVA</dt><dd>{review.tax === null ? 'Por definir' : '$' + formatCents(review.tax)}</dd></div>
      <div className="between paper-total"><dt>Total</dt><dd>{review.total === null ? '—' : '$' + formatCents(review.total)}</dd></div>
    </dl>
  </article>;
}

export function DemoOutput({draft}: {draft: SaleDraft}) {
  const [notice, setNotice] = useState('');
  const output = draft.output;
  if (!output) return null;

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(output, null, 2)], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'FacturIA-' + output!.folioInterno + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('Estructura demo descargada.');
  }

  return <div className="stack">
    <article className="white-paper invoice-paper">
      <header><h2>{output.folioInterno}</h2><p className="note">{fiscalNote}</p></header>
      <p><strong>{output.receptor.name}</strong><br />RFC {output.receptor.rfc}</p>
      <div className="between detail-row"><span>{output.conceptos[0].descripcion}</span><span>{output.conceptos[0].cantidad} {output.conceptos[0].unidad}</span></div>
      <div className="between"><span>Subtotal</span><span>${output.importes.subtotal}</span></div>
      <div className="between"><span>IVA</span><span>${output.importes.iva}</span></div>
      <div className="between paper-total"><strong>Total</strong><strong>${output.importes.total} {output.pago.moneda}</strong></div>
    </article>
    <button type="button" className="button" onClick={download}><Download aria-hidden="true" />Descargar estructura JSON</button>
    <details className="demo-json"><summary>Ver estructura completa</summary><pre>{JSON.stringify(output, null, 2)}</pre></details>
    <p role="status" className="note">{notice}</p>
  </div>;
}

function Editor({workspace, draft, pending, mutate, startOver}: {
  workspace: Workspace; draft: SaleDraft; pending: boolean; startOver: () => void;
  mutate: (body: Record<string, unknown>) => Promise<SaleDraft | undefined>;
}) {
  const [data, setData] = useState(draft.payload.fields);
  const [showAll, setShowAll] = useState(Object.values(draft.payload.fields).every(value => !value));
  const [reviewed, setReviewed] = useState(false);
  const [saved, setSaved] = useState<SaleDraft | null>(null);
  const [info, setInfo] = useState('');
  const current = saved ?? draft;
  const review = reviewInvoice(data, workspace.issuer);
  const pendingFields = new Set([...review.missing, ...Object.keys(review.errors)]);
  // Keep fields visible while the user is filling them.
  const [requested] = useState(() => [...pendingFields]);
  const visible = showAll ? fields : fields.filter(field => requested.includes(field) || pendingFields.has(field) || (field === 'unitPrice' && requested.includes('subtotal')));

  function update(field: Field, value: string) {
    setData(previous => ({...previous, [field]: value}));
    setReviewed(false);
    setInfo('');
  }

  async function save(advance: boolean) {
    const updated = await mutate({kind: 'update', id: current.id, version: current.version, fields: data});
    if (!updated) return;
    setSaved(updated);
    setReviewed(advance);
    setInfo(advance ? '' : 'Borrador guardado en Mis facturas.');
  }

  return <>
    <section className="chat-main">
      <header className="between chat-heading-row"><h1>{reviewed ? 'Revisar estructura' : 'Nueva factura'}</h1>
        <button className="button text-button" type="button" onClick={startOver} disabled={pending}>Empezar de nuevo</button></header>
      <p className="user-message">{draft.text}</p>
      <p className="muted">{draft.payload.mode === 'claude' ? 'Lectura asistida por Claude. Revisa los datos encontrados.' : 'Revisa los datos capturados de la venta.'}</p>
      {reviewed ? <>
        <p>Revisa el resumen. Al confirmar se guardará una estructura de prueba con folio interno.</p>
        <div className="paper-mobile"><InvoicePreview data={data} workspace={workspace} /></div>
        <div className="actions review-actions">
          <button className="button" type="button" onClick={() => setReviewed(false)} disabled={pending}><Pencil aria-hidden="true" />Corregir</button>
          <button className="button primary" type="button" disabled={pending} onClick={() => void mutate({kind: 'confirm', id: current.id, version: current.version, issuer: workspace.issuer})}><Check aria-hidden="true" />Guardar estructura demo</button>
        </div>
      </> : <form className="chat-fields" onSubmit={event => { event.preventDefault(); void save(true); }}>
        {review.needsIssuer && <div className="stack">
          <p>Completa los datos del emisor para guardar la estructura.</p>
          <div className="actions"><Link className="button" href="/demo/ajustes">Ir a Ajustes</Link>
            <button className="button" type="button" disabled={pending} onClick={() => void mutate({kind: 'examples'})}>Cargar datos ficticios</button></div>
        </div>}
        {workspace.clients.length > 0 && <label className="field">Usar un cliente guardado
          <span className="select-wrap">
            <select className="control" value="" onChange={event => {
              const client = workspace.clients.find(item => item.rfc === event.target.value);
              if (client) {setData(fromClient(data, client)); setReviewed(false); setInfo('');}
            }}>
              <option value="">Elegir cliente</option>
              {workspace.clients.map(client => <option key={client.rfc} value={client.rfc}>{client.name} · {client.rfc}</option>)}
            </select><ChevronDown aria-hidden="true" />
          </span>
        </label>}
        <div className="between">
          <h2>{review.ready ? 'Datos listos' : 'Completa los datos pendientes'}</h2>
          <button className="button text-button" type="button" onClick={() => setShowAll(!showAll)}>{showAll ? 'Ver pendientes' : 'Ver todos'}</button>
        </div>
        <div className="fiscal-fields">{visible.map(field => <label className="field" key={field}>
          {fieldLabels[field]}
          {selectOptions[field] ? <span className="select-wrap"><select className="control" value={data[field]} onChange={event => update(field, event.target.value)}>
            <option value="">Elige uno</option>
            {data[field] && !selectOptions[field]?.some(([key]) => key === data[field]) && <option value={data[field]}>{data[field]} · Fuera del demo</option>}
            {selectOptions[field]?.map(([key, value]) => <option key={key} value={key}>{value}</option>)}
          </select><ChevronDown aria-hidden="true" /></span>
            : <input className="control" value={data[field]} maxLength={180} inputMode={['quantity', 'subtotal', 'unitPrice'].includes(field) ? 'decimal' : 'text'}
                aria-invalid={!!review.errors[field]} onChange={event => update(field, event.target.value)} />}
          {review.errors[field] && <small className="error">{review.errors[field]}</small>}
          {!review.errors[field] && draft.payload.evidence[field] && data[field] === draft.payload.fields[field] && <small>{draft.payload.evidence[field]}</small>}
        </label>)}</div>
        {requested.includes('subtotal') && <small className="note">Captura el subtotal antes de IVA o el precio unitario. El total se calcula con esos datos.</small>}
        <div className="actions">
          <button className="button" type="button" disabled={pending} onClick={() => void save(false)}>Guardar borrador</button>
          <button className="button primary" type="submit" disabled={!review.ready || pending}><Eye aria-hidden="true" />Revisar estructura</button>
        </div>
        <p role="status" className="note">{info}</p>
      </form>}
    </section>
    <aside className="chat-preview"><p className="muted small">Así va tu factura</p><InvoicePreview data={data} workspace={workspace} /></aside>
  </>;
}

export function ConnectedChat({workspace}: {workspace: Workspace}) {
  const {activeId, open, run} = useConnectedDemo();
  const [message, setMessage] = useState('');
  const [effort, setEffort] = useState<'medium' | 'high'>('medium');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const active = workspace.drafts.find(draft => draft.id === activeId);

  async function mutate(body: Record<string, unknown>) {
    setPending(true);
    setNotice('');
    try {
      const result = await run(body);
      setNotice(result.notice ?? '');
      if (result.draft) open(result.draft.id);
      return result.draft;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Intenta de nuevo.');
    } finally {
      setPending(false);
    }
  }

  function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (message.trim().length >= 3) void mutate({kind: 'analyze', id: crypto.randomUUID(), text: message, effort});
  }

  async function example() {
    setPending(true);
    setNotice('');
    try {
      await run({kind: 'examples'});
      setMessage(SAMPLE_SALE);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Intenta de nuevo.');
    } finally {setPending(false);}
  }

  const startOver = () => {open(''); setMessage(''); setNotice('');};

  return <main className="chat-layout connected-chat">
    {notice && <p className="connected-notice" role="status">{notice}</p>}
    {active?.status === 'draft' ? <Editor key={active.id} workspace={workspace} draft={active} pending={pending} mutate={mutate} startOver={startOver} />
      : active?.output ? <section className="chat-main chat-done stack">
        <h1>Tu estructura está lista</h1>
        <p className="done-label success-text"><CircleCheck aria-hidden="true" />Guardada en Mis facturas</p>
        <DemoOutput draft={active} />
        <div className="actions"><Link className="button" href="/demo/facturas">Ver mis facturas</Link><button className="button primary" type="button" onClick={startOver}><Plus aria-hidden="true" />Nueva factura</button></div>
      </section>
      : <>
        <section className="chat-main chat-start">
          <h1>¿Qué vendiste hoy?</h1>
          <p className="muted chat-intro">Escribe la venta como en un mensaje. Verás los datos encontrados y los que faltan para armar la estructura.</p>
          <div className="suggestions"><h2>Prueba una venta de flores</h2>
            <button type="button" onClick={() => void example()} disabled={pending}><span>Cargar una venta de ejemplo de clavel</span></button>
            <Link href="/demo/facturas">Ver mis facturas</Link>
          </div>
          <form className="stack live-compose" onSubmit={analyze}>
            <label className="field">Escribe tu venta
              <textarea className="control" rows={4} maxLength={1600} value={message} onChange={event => setMessage(event.target.value)} placeholder="Vendí 50 cajas de rosa a Cliente Ejemplo por 9,500 MXN antes de IVA…" />
            </label>
            <p className="note">{workspace.aiEnabled ? 'Usa datos ficticios. El texto de la venta se analiza con Claude.' : 'Puedes probar con el ejemplo y completar los datos en el formulario.'}</p>
            {workspace.aiEnabled && <details><summary>Opciones de análisis</summary><label className="field">Nivel de análisis
              <select className="control" value={effort} onChange={event => setEffort(event.target.value === 'high' ? 'high' : 'medium')}>
                <option value="medium">Normal</option><option value="high">Alto</option>
              </select></label></details>}
            <div className="actions">
              <button className="button primary" type="submit" disabled={pending || message.trim().length < 3}>{pending ? <LoaderCircle className="spinner" aria-hidden="true"/> : <ArrowUp aria-hidden="true" />}{pending ? 'Preparando borrador…' : 'Analizar venta'}</button>
              <button className="button" type="button" disabled={pending} onClick={() => void mutate({kind: 'manual', id: crypto.randomUUID()})}>Captura manual</button>
            </div>
          </form>
        </section>
        <aside className="chat-preview"><p className="muted small">Así va tu factura</p><div className="preview-empty"><FileText aria-hidden="true" /><h2>Estructura demo</h2><p className="muted">Aparecerá cuando analices una venta.</p></div></aside>
      </>}
  </main>;
}
