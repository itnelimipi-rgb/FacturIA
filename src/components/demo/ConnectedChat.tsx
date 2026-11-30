'use client';

import {ArrowLeft, ArrowUp, Check, ChevronDown, CircleCheck, Download, Eye, FileText, LoaderCircle, Pencil, Plus} from 'lucide-react';
import Link from 'next/link';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {draftTurns, fieldLabels, fields, fiscalNote, formatCents, fromClient, reviewInvoice, SAMPLE_SALE, type ChatTurn, type Field, type InvoiceFields, type SaleDraft, type Transfer, type Workspace} from '../../lib/invoiceDemo';
import {calculatedIva, looksLikeTransferReceipt, readTransfer, suggestedConcept} from '../../lib/invoiceDemoHelp';
import {Modal} from '../ui/Modal';
import {useConnectedDemo, type DemoResult} from './ConnectedProvider';
import {DraftDelete} from './DraftDelete';
import {TransferReader} from './TransferReader';

const selectOptions: Partial<Record<Field, [string, string][]>> = {
  currency: [['MXN', 'MXN · Pesos mexicanos']],
  tax: [['0', 'Tasa 0%'], ['16', 'Tasa 16%'], ['exento', 'Exento']],
  paymentForm: [['01', '01 · Efectivo'], ['02', '02 · Cheque'], ['03', '03 · Transferencia'], ['04', '04 · Tarjeta de crédito'], ['28', '28 · Tarjeta de débito'], ['29', '29 · Tarjeta de servicios'], ['99', '99 · Por definir']],
  paymentMethod: [['PUE', 'PUE · Una exhibición'], ['PPD', 'PPD · Parcialidades o diferido']],
};
const saleFields: Field[] = ['description', 'unitPrice', 'subtotal', 'currency', 'tax', 'paymentForm', 'paymentMethod'];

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
  const output = draft.output;
  if (!output) return null;
  const href = '/api/facturacion-demo/' + draft.id + '/';

  return <div className="stack">
    <article className="white-paper invoice-paper">
      <header><h2>{output.folioInterno}</h2><p className="note">{fiscalNote}</p></header>
      {draft.status === 'canceled' && <p className="error">Cancelada en el demo</p>}
      <p><strong>{output.receptor.name}</strong><br />RFC {output.receptor.rfc}</p>
      <div className="between detail-row"><span>{output.conceptos[0].descripcion}</span><span>{output.conceptos[0].cantidad} {output.conceptos[0].unidad}</span></div>
      <div className="between"><span>Subtotal</span><span>${output.importes.subtotal}</span></div>
      <div className="between"><span>IVA</span><span>${output.importes.iva}</span></div>
      <div className="between paper-total"><strong>Total</strong><strong>${output.importes.total} {output.pago.moneda}</strong></div>
    </article>
    <div className="actions">
      <a className="button primary" href={href + 'pdf'} download><Download aria-hidden="true" />Descargar PDF demo</a>
      <a className="button" href={href + 'xml'} download><Download aria-hidden="true" />Descargar XML demo</a>
    </div>
    <p className="note">Documentos de demostración para revisar el envío. Carecen de timbre y validez fiscal.</p>
  </div>;
}

type ChatInput = {text: string; effort: 'medium' | 'high'};
type Sample = {text: string; id: number};
type AssistantProps = {
  turns: ChatTurn[]; pending: boolean; aiEnabled: boolean; initial?: string;
  send: (input: ChatInput) => Promise<boolean>;
};

function Assistant({turns, pending, aiEnabled, initial = '', send}: AssistantProps) {
  const [text, setText] = useState(initial);
  const [level, setLevel] = useState<'medium' | 'high'>('medium');
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (pending || message.length < 3) return;
    if (await send({text: message, effort: level})) setText('');
  }

  return <section className="assistant-box stack" aria-label="Asistente de facturación de FacturIA">
    <h2>Chat con FacturIA</h2>
    {turns.length > 0 && <div ref={log} className="assistant-turns" role="log" aria-label="Conversación">
      {turns.map((turn, index) => turn.role === 'user'
        ? <p className="user-message" key={index}><span className="sr-only">Tú. </span>{turn.text}</p>
        : <div className="assistant-message" key={index}>
          <span className="sr-only">FacturIA. </span>
          {turn.text && <p>{turn.text}</p>}
          {turn.lists?.map(list => <div key={list.title} className="assistant-checklist">
            <strong>{list.title}</strong><ul>{list.items.map(item => <li key={item}>{item}</li>)}</ul>
          </div>)}
        </div>)}
    </div>}
    <form className="stack live-compose" onSubmit={submit}>
      <label className="field">Escribe tu venta o pregunta
        <textarea className="control" rows={3} maxLength={1600} value={text} disabled={pending} onChange={event => setText(event.target.value)}
          placeholder="¿Qué necesito para facturar 4 ramos?" />
      </label>
      <div className="actions">
        <button className="button primary" type="submit" disabled={pending || text.trim().length < 3}>
          {pending ? <LoaderCircle className="spinner" aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}
          {pending ? 'Analizando…' : 'Enviar a FacturIA'}
        </button>
        {aiEnabled && <details><summary>Nivel de análisis</summary><label className="field"><span className="sr-only">Nivel de análisis</span>
          <select className="control" value={level} onChange={event => setLevel(event.target.value === 'high' ? 'high' : 'medium')}>
            <option value="medium">Normal</option><option value="high">Alto</option>
          </select>
        </label></details>}
      </div>
      <p className="note">Usa datos ficticios. Los mensajes enviados se guardan en tu borrador.</p>
    </form>
  </section>;
}

type Mutate = (body: Record<string, unknown>) => Promise<DemoResult | undefined>;

function initialPending(data: InvoiceFields, workspace: Workspace) {
  const review = reviewInvoice(data, workspace.issuer);
  const result = new Set<Field>([...review.missing, ...Object.keys(review.errors) as Field[]]);
  if (result.has('subtotal') && !data.unitPrice) result.add('unitPrice');
  return result;
}

function Editor({workspace, draft, pending, mutate, startOver, talk, expanded}: {
  workspace: Workspace; draft: SaleDraft; pending: boolean; startOver: () => void;
  mutate: Mutate;
  talk: (input: ChatInput, fields: InvoiceFields) => Promise<DemoResult | undefined>;
  expanded: boolean;
}) {
  const [data, setData] = useState(draft.payload.fields);
  const [reviewed, setReviewed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [info, setInfo] = useState('');
  const [originallyPending] = useState(() => initialPending(draft.payload.fields, workspace));
  const review = reviewInvoice(data, workspace.issuer, draft.payload.inclusivePrice);
  const remaining = new Set([...initialPending(data, workspace), ...Object.keys(review.errors) as Field[]]);
  const missing = fields.filter(field => !saleFields.includes(field) && originallyPending.has(field));
  const other = fields.filter(field => !saleFields.includes(field) && !originallyPending.has(field));
  const changed = fields.some(field => data[field] !== draft.payload.fields[field]);

  function update(field: Field, value: string) {
    setData(previous => ({...previous, [field]: value}));
    setReviewed(false);
    setInfo('');
  }

  async function save(advance: boolean, next = data) {
    const result = await mutate({kind: 'update', id: draft.id, version: draft.version, fields: next});
    if (!result?.draft) return false;
    setData(result.draft.payload.fields);
    setReviewed(advance);
    setInfo(advance ? '' : 'Borrador guardado en Mis facturas.');
    return true;
  }

  function renderField(field: Field) {
    const source = draft.payload.evidence[field];
    return <label className="field" key={field}>
      {fieldLabels[field]}
      {selectOptions[field] ? <span className="select-wrap"><select className="control" disabled={pending} value={data[field]} onChange={event => update(field, event.target.value)}>
        <option value="">Elige uno</option>
        {data[field] && !selectOptions[field]?.some(([key]) => key === data[field]) && <option value={data[field]}>{data[field]} · Fuera del demo</option>}
        {selectOptions[field]?.map(([key, value]) => <option key={key} value={key}>{value}</option>)}
      </select><ChevronDown aria-hidden="true" /></span>
        : <input className="control" disabled={pending} value={data[field]} maxLength={180} inputMode={['quantity', 'subtotal', 'unitPrice'].includes(field) ? 'decimal' : 'text'}
            aria-invalid={!!review.errors[field]} onChange={event => update(field, event.target.value)} />}
      {remaining.has(field) && !data[field] && <small>Pendiente</small>}
      {review.errors[field] && <small className="error">{review.errors[field]}</small>}
      {!review.errors[field] && source && data[field] === draft.payload.fields[field] && <small title={source}>
        {source.startsWith('Ficha guardada') ? 'Ficha de cliente guardada' : source.startsWith('Captura') ? 'Captura revisada'
          : [calculatedIva, suggestedConcept, 'Claves del perfil', 'Moneda del perfil demo'].includes(source) ? source : 'Del mensaje'}
      </small>}
    </label>;
  }

  async function send(input: ChatInput) {
    const result = await talk(input, data);
    if (!result?.draft) return false;
    setData(result.draft.payload.fields);
    setReviewed(false);
    setInfo('');
    return true;
  }

  async function saveTransfer(transfer: Transfer) {
    const result = await mutate({kind: 'transfer', id: draft.id, version: draft.version, transfer, fields: data});
    if (!result?.draft) return false;
    setData(result.draft.payload.fields);
    setReviewed(false);
    return true;
  }

  return <>
    <section className="chat-main" aria-labelledby="connected-editor-heading">
      <header className="between chat-heading-row">
        <h1 id="connected-editor-heading">{reviewed ? 'Revisar factura demo' : 'Borrador de factura'}</h1>
        <button className="button" type="button" onClick={() => changed ? setLeaving(true) : startOver()} disabled={pending}><ArrowLeft aria-hidden="true" />Volver a Facturar</button>
      </header>
      <Assistant turns={draftTurns(draft)} pending={pending} aiEnabled={workspace.aiEnabled} send={send} />
      <TransferReader transfer={draft.payload.transfer} saveTransfer={saveTransfer} pending={pending}
        invoiceTotal={data.currency === 'MXN' && review.total !== null ? formatCents(review.total) : undefined} useSubtotal={!data.subtotal && !data.unitPrice} expanded={expanded} apply={async (payment, subtotal) => {
        const saved = await save(false, {...data, paymentForm: data.paymentForm || '03',
          currency: data.currency || payment.currency || '',
          subtotal: data.subtotal || (subtotal && !data.unitPrice ? payment.amount ?? '' : '')});
        if (saved && data.paymentForm && data.paymentForm !== '03') setInfo('La forma capturada es distinta a la transferencia. Revísala en los datos de la factura.');
        return saved;
      }} />
      {reviewed ? <>
        <p>Revisa los importes y guarda la factura de prueba para descargar su PDF y XML.</p>
        <div className="paper-mobile"><InvoicePreview data={data} workspace={workspace} /></div>
        <div className="actions review-actions">
          <button className="button" type="button" onClick={() => setReviewed(false)} disabled={pending}><Pencil aria-hidden="true" />Corregir</button>
          <button className="button primary" type="button" disabled={pending || !review.ready} onClick={() => void mutate({kind: 'confirm', id: draft.id, version: draft.version, issuer: workspace.issuer})}><Check aria-hidden="true" />Guardar factura demo</button>
        </div>
      </> : <form className="chat-fields" onSubmit={event => {event.preventDefault(); void save(true);}}>
        {review.needsIssuer && <div className="stack">
          <p>Falta configurar el emisor.</p>
          <div className="actions">
            <Link className="button" href="/demo/ajustes">Ir a Ajustes</Link>
            <button className="button" type="button" disabled={pending} onClick={() => void mutate({kind: 'examples'})}>Cargar datos ficticios</button>
          </div>
        </div>}
        {workspace.clients.length > 0 && <label className="field">Usar un cliente guardado
          <span className="select-wrap">
            <select className="control" disabled={pending} value={workspace.clients.some(item => item.rfc === data.rfc) ? data.rfc : ''} onChange={event => {
              const client = workspace.clients.find(item => item.rfc === event.target.value);
              if (client) {setData(fromClient(data, client)); setReviewed(false); setInfo('Ficha de cliente aplicada.');}
            }}>
              <option value="" disabled>Elegir cliente</option>
              {workspace.clients.map(client => <option key={client.rfc} value={client.rfc}>{client.name} · {client.rfc}</option>)}
            </select><ChevronDown aria-hidden="true" />
          </span>
        </label>}
        <section className="stack" aria-labelledby="sale-fields-heading">
          <h2 id="sale-fields-heading">Concepto, importes y pago</h2>
          <div className="fiscal-fields">{saleFields.map(renderField)}</div>
        </section>
        <div className="stack pending-data">
          <div><h2>{remaining.size ? 'Datos que faltan o requieren revisión' : 'Datos listos para revisar'}</h2>
            {remaining.size > 0 && <p className="note">Puedes responder en el chat o completar los campos marcados. Si borraste un dato, vuelve a capturarlo donde lo editaste.</p>}
          </div>
          {missing.length > 0 && <div className="fiscal-fields">{missing.map(renderField)}</div>}
        </div>
        {other.length > 0 && <details className="invoice-fields-more">
          <summary>Ver y editar los demás datos</summary>
          <div className="fiscal-fields">{other.map(renderField)}</div>
        </details>}
        <div className="actions">
          <button className="button" type="button" disabled={pending} onClick={() => void save(false)}>Guardar borrador</button>
          <button className="button primary" type="submit" disabled={!review.ready || pending}><Eye aria-hidden="true" />Revisar factura</button>
        </div>
      </form>}
      <p role="status" className="note">{info}</p>
      <DraftDelete disabled={pending} remove={async () => {
        if (!(await mutate({kind: 'deleteDraft', id: draft.id, version: draft.version}))) return false;
        startOver();
        return true;
      }} />
      {leaving && <Modal title="¿Volver a Facturar?" onClose={() => setLeaving(false)}>
        <p>Tienes cambios pendientes en este borrador.</p>
        <div className="actions">
          <button className="button" type="button" onClick={() => setLeaving(false)}>Seguir editando</button>
          <button className="button" type="button" onClick={startOver}>Volver sin guardar</button>
          <button className="button primary" type="button" disabled={pending} onClick={async () => {if (await save(false)) startOver();}}>Guardar y volver</button>
        </div>
      </Modal>}
    </section>
    <aside className="chat-preview"><p className="muted small">Así va tu factura</p><InvoicePreview data={data} workspace={workspace} /></aside>
  </>;
}

export function ConnectedChat({workspace}: {workspace: Workspace}) {
  const {activeId, open, run} = useConnectedDemo();
  const [sample, setSample] = useState<Sample>();
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const sending = useRef(false);
  const active = workspace.drafts.find(draft => draft.id === activeId);

  async function mutate(body: Record<string, unknown>) {
    if (sending.current) return undefined;
    sending.current = true;
    setPending(true);
    setNotice('');
    try {
      const result = await run(body);
      const created = result.draft;
      if (!active && created) open(current => current === activeId ? created.id : current);
      return result;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Intenta de nuevo.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  async function talk({text, effort}: ChatInput, data?: InvoiceFields) {
    const target = active && data
      ? {id: active.id, version: active.version, fields: data}
      : {id: crypto.randomUUID()};
    if (looksLikeTransferReceipt(text)) {
      const result = await mutate({kind: 'transfer', ...target, transfer: readTransfer(text)});
      if (result) setExpanded(true);
      return result;
    }
    return mutate({kind: active && data ? 'assist' : 'analyze', ...target, text, effort});
  }

  function startOver() {
    open('');
    setSample(undefined); setExpanded(false); setNotice('');
  }

  return <main className="chat-layout connected-chat">
    {notice && <p className="connected-notice" role="status">{notice}</p>}
    {active?.status === 'draft'
      ? <Editor key={active.id} workspace={workspace} draft={active} pending={pending} mutate={mutate} startOver={startOver}
          talk={talk} expanded={expanded} />
      : active?.output ? <section className="chat-main chat-done stack">
        <h1>Tu factura demo está lista</h1>
        <p className="done-label success-text"><CircleCheck aria-hidden="true" />Guardada en Mis facturas</p>
        <DemoOutput draft={active} />
        <div className="actions"><Link className="button" href="/demo/facturas">Ver mis facturas</Link><button className="button primary" type="button" onClick={startOver}><Plus aria-hidden="true" />Nueva factura</button></div>
      </section>
      : <>
        <section className="chat-main chat-start">
          <h1>¿Qué vendiste hoy?</h1>
          <p className="muted chat-intro">Cuenta tu venta o pregunta qué hace falta para facturar.</p>
          {!workspace.issuer && <Link href="/demo/ajustes" className="demo-entry">Configurar emisor y claves habituales</Link>}
          <div className="actions">
            <button className="button" type="button" onClick={async () => {if (await mutate({kind: 'examples'})) setSample(previous => ({text: SAMPLE_SALE, id: (previous?.id ?? 0) + 1}));}} disabled={pending}>Cargar venta de ejemplo</button>
            <button className="button" type="button" disabled={pending} onClick={() => void mutate({kind: 'manual', id: crypto.randomUUID()})}>Captura manual</button>
            <button className="button" type="button" disabled={pending} onClick={async () => {if (await mutate({kind: 'manual', id: crypto.randomUUID()})) setExpanded(true);}}>Leer transferencia</button>
          </div>
          <Assistant turns={[]} pending={pending} aiEnabled={workspace.aiEnabled} key={sample?.id ?? 0} initial={sample?.text} send={async input => !!(await talk(input))} />
        </section>
        <aside className="chat-preview"><p className="muted small">Así va tu factura</p><div className="preview-empty"><FileText aria-hidden="true" /><h2>Estructura demo</h2><p className="muted">Aparecerá cuando el chat encuentre datos de una venta.</p></div></aside>
      </>}
  </main>;
}
