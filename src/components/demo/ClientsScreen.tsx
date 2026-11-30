'use client';

import Link from 'next/link';
import {MessageSquare, Pencil, Plus} from 'lucide-react';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {invalidFields, shortClientName, type ClientField} from '../../lib/demo/chat';
import type {Client} from '../../lib/demo/clients';
import {invoiceCountLabel, invoiceTotal} from '../../lib/demo/invoices';
import {centsToMoney} from '../../lib/demo/money';
import {Modal} from '../ui/Modal';
import {ClientFields} from './ClientFields';
import {useDemo} from './DemoProvider';

const emptyClient: Client = {id: '', name: '', email: '', rfc: '', postalCode: '', regime: ''};

function ClientForm({initial, clients, onSave}: {initial: Client; clients: Client[]; onSave: (client: Client) => void}) {
  const [data, setData] = useState(initial);
  const [errors, setErrors] = useState<ClientField[]>([]);
  const [notice, setNotice] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = invalidFields(data);
    setErrors(invalid);
    if (invalid.length || !data.name.trim()) {
      setNotice('Revisa el nombre y los datos fiscales.');
      return;
    }
    if (clients.some(client => client.rfc === data.rfc && client.id !== data.id)) {
      setNotice('Ya guardaste un cliente con ese RFC.');
      return;
    }
    onSave({...data, id: data.id || `client-${clients.length + 1}`, name: data.name.trim(), email: data.email.trim()});
  }

  return (
    <form className="stack" onSubmit={submit}>
      <p className="muted">Copia los datos de su constancia de situación fiscal. Usa datos de ejemplo en este formulario.</p>
      <label className="field">Nombre o razón social<input className="control" required maxLength={120} value={data.name} onChange={event => setData({...data, name: event.target.value})} /><small>Tal como aparece en su constancia.</small></label>
      <ClientFields id="client" data={data} required errors={errors} onChange={(field, value) => {
        setData({...data, [field]: value}); setErrors(current => current.filter(item => item !== field));
      }} />
      <label className="field">Correo para enviarle facturas<input className="control" type="email" value={data.email} maxLength={254} onChange={event => setData({...data, email: event.target.value})} /><small>Opcional</small></label>
      {notice && <p className="error" role="alert">{notice}</p>}
      <button className="button primary" type="submit">Guardar cliente</button>
    </form>
  );
}

export function ClientsScreen() {
  const {state, dispatch} = useDemo();
  const [selected, setSelected] = useState('');
  const [editing, setEditing] = useState<Client | null>(null);
  const [notice, setNotice] = useState('');
  const details = useRef<HTMLHeadingElement>(null);
  const client = state.clients.find(item => item.id === selected) ?? state.clients[0];
  const issued = state.invoices.filter(invoice => invoice.clientId === client?.id && invoice.status === 'emitida');
  const total = issued.reduce((sum, invoice) => sum + invoiceTotal(invoice), 0);

  useEffect(() => {
    if (selected && window.matchMedia('(max-width: 1050px)').matches) details.current?.focus();
  }, [selected]);

  return (
    <main className="client-layout">
      <section className="workspace-page">
        <header className="page-title between">
          <div><h1>Clientes</h1><p className="muted">Guarda sus datos fiscales una vez y vuelve a usarlos al facturar.</p></div>
          <button className="button primary" type="button" onClick={() => setEditing(emptyClient)}><Plus aria-hidden="true" />Nuevo cliente</button>
        </header>
        <p className="note" role="status">{notice}</p>
        {state.clients.length === 0 && <div className="empty"><h2>Sin clientes guardados</h2><p className="muted">Guárdalos desde el chat o agrégalos con su constancia fiscal.</p></div>}
        <ul className="client-list" role="list">{state.clients.map(item => {
          const related = state.invoices.filter(invoice => invoice.clientId === item.id);
          const issued = related.filter(invoice => invoice.status === 'emitida').length;
          const drafts = related.filter(invoice => invoice.status === 'borrador').length;
          return <li key={item.id}><button type="button" aria-pressed={client?.id === item.id} aria-controls="client-detail" onClick={() => setSelected(item.id)}>
            <span><strong>{shortClientName(item.name)}</strong><small>RFC {item.rfc}</small></span>
            <small>{invoiceCountLabel(issued)}{drafts > 0 && ` · ${drafts} ${drafts === 1 ? 'borrador' : 'borradores'}`}</small>
          </button></li>;
        })}</ul>
      </section>
      {client && (
        <section id="client-detail" className={selected ? 'client-detail selected' : 'client-detail'} aria-labelledby="client-detail-heading">
          <div><h2 tabIndex={-1} id="client-detail-heading" ref={details}>{shortClientName(client.name)}</h2><p className="muted">Datos de su constancia de situación fiscal</p></div>
          <dl className="settings-rows">
            <div><dt>RFC</dt><dd>{client.rfc}</dd></div>
            <div><dt>Código postal</dt><dd>{client.postalCode}</dd></div>
            <div><dt>Régimen</dt><dd>{client.regime}</dd></div>
            <div><dt>Correo para facturas</dt><dd>{client.email || 'Sin correo'}</dd></div>
          </dl>
          <div className="client-total"><p className="muted">Le has facturado</p><strong>{centsToMoney(total)}</strong><p className="muted">En {invoiceCountLabel(issued.length)} de ejemplo</p></div>
          <div className="actions">
            <Link className="button primary" href="/demo" onClick={() => dispatch({type: 'chooseClient', clientId: client.id})}><MessageSquare aria-hidden="true" />Nueva factura</Link>
            <button className="button" type="button" onClick={() => setEditing(client)}><Pencil aria-hidden="true" />Editar datos</button>
          </div>
        </section>
      )}
      {editing && <Modal title={editing.id ? 'Editar datos' : 'Nuevo cliente'} onClose={() => setEditing(null)}>
        <ClientForm initial={editing} clients={state.clients} onSave={data => {
          dispatch({type: 'saveClient', client: data}); setSelected(data.id); setNotice('Cliente guardado en el demo.'); setEditing(null);
        }} />
      </Modal>}
    </main>
  );
}
