'use client';

import {ArrowUp, Check, ChevronRight, CircleCheck, Eye, FileText, LoaderCircle, Mail, Pencil, Plus} from 'lucide-react';
import Link from 'next/link';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {invalidFields, saleForClient, shortClientName} from '../../lib/demo/chat';
import {centsToMoney} from '../../lib/demo/money';
import {DEMO_MONTH, NOTHING_SENT_NOTICE, SALES, SHOW_INVOICES_PROMPT, SHOW_INVOICES_REPLY, UNKNOWN_REPLY} from '../../lib/demo/script';
import {ClientFields} from './ClientFields';
import {useDemo} from './DemoProvider';
import {InvoiceData, InvoicePaper} from './InvoicePaper';

export function ChatScreen() {
  const {state, dispatch} = useDemo();
  const {chat} = state;
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(chat.step);
  const subject = chat.subject;
  const saved = state.clients.find(client => client.id === chat.selectedClient);
  const missing = invalidFields(chat.data);
  const title = {start: '¿Qué vendiste hoy?', missing: 'Nueva factura', review: 'Revisar factura', done: 'Tu factura está lista'}[chat.step];

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (previousStep.current !== chat.step) heading.current?.focus({preventScroll: true});
    previousStep.current = chat.step;
  }, [chat.step]);

  function reset() {
    setMessage('');
    setNotice('');
    dispatch({type: 'reset'});
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;
    dispatch({type: 'submitText', text: message});
    setMessage('');
  }

  function confirm() {
    if (timer.current) return;
    setNotice('');
    setPending(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setPending(false);
      if (state.certificate === 'expired') {
        dispatch({type: 'saveDraft'});
        setNotice('Tu sello digital de ejemplo venció.');
      } else if (state.certificate === 'unavailable') {
        dispatch({type: 'saveDraft'});
        dispatch({type: 'setCertificate', certificate: 'sample'});
        setNotice('El servicio de ejemplo no respondió. Tu factura quedó como borrador.');
      } else {
        dispatch({type: 'confirm'});
      }
    }, 650);
  }

  return (
    <main className="chat-layout">
      <section className={`chat-main chat-${chat.step}`} aria-labelledby="chat-heading">
        <header className="between chat-heading-row">
          <h1 id="chat-heading" ref={heading} tabIndex={-1}>{title}</h1>
          {chat.step === 'missing' && <button className="button text-button" type="button" onClick={reset}>Empezar de nuevo</button>}
        </header>

        {chat.step === 'start' && <>
          <p className="muted chat-intro">Escríbelo como en un mensaje. Yo armo la factura y te pregunto lo que falte.</p>
          {saved && <p className="selected-client">Cliente seleccionado <strong>{shortClientName(saved.name)}</strong><button type="button" className="button text-button" onClick={reset}>Quitar</button></p>}
          {chat.exchange && <div className="stack" role="log" aria-live="polite" aria-label="Conversación">
            <p className="user-message"><span className="sr-only">Tú </span>{chat.exchange.text}</p>
            <p>{chat.exchange.reply === 'unknown' ? UNKNOWN_REPLY : SHOW_INVOICES_REPLY}</p>
            {chat.exchange.reply === 'invoices' && <Link className="button" href="/demo/facturas" onClick={() => dispatch({type: 'openInvoices', month: DEMO_MONTH})}><FileText aria-hidden="true" />Ver mis facturas</Link>}
          </div>}
          <div className="suggestions">
            <h2>Prueba con una frase</h2>
            {SALES.map(sale => <button type="button" key={sale.id} onClick={() => dispatch({type: 'chooseSale', saleId: sale.id})}><span>{saleForClient(sale, saved).prompt}</span><ChevronRight aria-hidden="true" /></button>)}
            <Link href="/demo/facturas" onClick={() => dispatch({type: 'openInvoices', month: DEMO_MONTH})}><span>{SHOW_INVOICES_PROMPT}</span><ChevronRight aria-hidden="true" /></Link>
          </div>
          <div className="frequent">
            <h2>Tus clientes frecuentes</h2>
            <div className="actions">{state.clients.slice(0, 3).map(client => <button key={client.id} className="button" type="button" onClick={() => dispatch({type: 'chooseClient', clientId: client.id})}>{shortClientName(client.name)}</button>)}</div>
          </div>
          <form className="composer" onSubmit={submit}>
            <label className="sr-only" htmlFor="demo-message">Escribe tu venta</label>
            <textarea id="demo-message" rows={1} maxLength={500} placeholder="Escribe tu venta" value={message} onChange={event => setMessage(event.target.value)} />
            <button className="button primary icon-button" type="submit" aria-label="Enviar mensaje" disabled={!message.trim()}><ArrowUp aria-hidden="true" /></button>
          </form>
        </>}

        {chat.step === 'missing' && subject && <>
          {subject.prompt && <p className="user-message"><span className="sr-only">Tú </span>{subject.prompt}</p>}
          <div className="stack chat-response">
            <p>{missing.length ? `Me ${missing.length === 1 ? 'falta 1 dato' : `faltan ${missing.length} datos`} de ${shortClientName(subject.client)}. No los invento: escríbelos tú.` : 'Los datos del cliente están completos. Puedes revisar tu factura.'}</p>
            <p className="muted">Los encuentras en su constancia de situación fiscal.</p>
          </div>
          <div className="paper-mobile white-paper missing-preview"><InvoiceData data={chat.data} /></div>
          <form className="chat-fields" aria-label="Datos del cliente" onSubmit={event => { event.preventDefault(); dispatch({type: 'continue'}); }}>
            <ClientFields id="field" data={chat.data} errors={missing.filter(field => chat.touched[field])}
              onChange={(field, value) => dispatch({type: 'edit', field, value})} onBlur={field => dispatch({type: 'touch', field})} />
            <label className="checkbox muted"><input type="checkbox" checked={chat.rememberClient} onChange={event => dispatch({type: 'rememberClient', value: event.target.checked})} />Guardar en Clientes para la próxima vez</label>
            <div className="between chat-field-actions">
              <span role="status" className={missing.length ? 'warning-text' : 'success-text'}>{missing.length === 1 ? 'Falta 1 dato' : missing.length ? `Faltan ${missing.length} datos` : 'Datos completos'}</span>
              <button className="button primary" type="submit" disabled={missing.length > 0}><Eye aria-hidden="true" />Revisar factura</button>
            </div>
          </form>
        </>}

        {chat.step === 'review' && subject && <>
          <p>Ya tengo todo. Revísala y, si está bien, confírmala.</p>
          <div className="paper-mobile"><InvoicePaper client={subject.client} data={chat.data} concept={subject.concept} subtotal={subject.subtotalCents} /></div>
          <p className="muted">La confirmación guarda una factura de ejemplo en Mis facturas.</p>
          {notice && <div className="empty error stack" role="alert"><strong>No se pudo timbrar</strong><p>{notice}</p>{state.certificate === 'expired' && <Link href="/demo/ajustes" className="button">Reemplazar sello de ejemplo</Link>}</div>}
          <div className="actions review-actions">
            <button className="button" type="button" disabled={pending} onClick={() => { setNotice(''); dispatch({type: 'correct'}); }}><Pencil aria-hidden="true" />Corregir</button>
            <button className="button primary" type="button" disabled={pending} onClick={confirm}>
              {pending ? <LoaderCircle className="spinner" aria-hidden="true" /> : <Check aria-hidden="true" />}
              {pending ? 'Timbrando…' : notice ? 'Reintentar' : 'Confirmar'}
            </button>
          </div>
          <span className="sr-only" role="status">{pending ? 'Timbrado de ejemplo en curso.' : ''}</span>
        </>}

        {chat.step === 'done' && chat.issued && <>
          <p className="success-text done-label"><CircleCheck aria-hidden="true" />Folio de ejemplo {chat.issued.folio}</p>
          <div className="done-summary"><div><h2>{shortClientName(chat.issued.client)}</h2><p className="muted">{chat.issued.concept}</p></div><strong>{centsToMoney(chat.issued.totalCents)}</strong></div>
          <Link className="button text-button" href="/demo/facturas" onClick={() => dispatch({type: 'openInvoices', month: ''})}>Guardada en Mis facturas</Link>
          <div className="actions done-actions">
            <button className="button primary" type="button" onClick={() => setNotice(NOTHING_SENT_NOTICE)}><Mail aria-hidden="true" />Enviar al cliente</button>
            {['PDF', 'XML'].map(file => <button className="button" type="button" key={file} aria-label={`Descargar ${file}`} onClick={() => setNotice(NOTHING_SENT_NOTICE)}>{file}</button>)}
          </div>
          <p className="note" role="status">{notice}</p>
          <button className="button text-button" type="button" onClick={reset}><Plus aria-hidden="true" />Nueva factura</button>
        </>}
      </section>
      <aside className="chat-preview" aria-label="Vista previa de la factura">
        <p className="muted small">Así va tu factura</p>
        {subject ? <InvoicePaper client={subject.client} data={chat.data} concept={subject.concept} subtotal={subject.subtotalCents} issuer={state.issuer}
          status={chat.step === 'missing' && missing.length ? 'borrador' : chat.step === 'done' ? 'emitida' : undefined} folio={chat.issued?.folio} />
          : <div className="preview-empty"><FileText aria-hidden="true" /><h2>Factura</h2><p className="muted">La vista previa aparece cuando escribes una venta o eliges una frase de ejemplo.</p></div>}
      </aside>
    </main>
  );
}
