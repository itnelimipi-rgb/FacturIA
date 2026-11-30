'use client';

import {CircleCheck, Eye, LogOut, Pencil, Plus, Search, UserRound} from 'lucide-react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';
import {clientSchema, fiscalNote, issuerProfileSchema, type Client, type Issuer, type IssuerProfile, type SaleDraft, type Workspace} from '../../lib/invoiceDemo';
import {Modal} from '../ui/Modal';
import {ThemeOptions} from '../ui/Theme';
import {DraftDelete} from './DraftDelete';
import {DemoOutput} from './ConnectedChat';
import {useConnectedDemo} from './ConnectedProvider';

const statusLabel: Record<SaleDraft['status'], string> = {draft: 'Borrador', saved: 'Guardada', canceled: 'Cancelada'};
const newIssuer: Issuer = {name: '', rfc: '', postalCode: '', regime: ''};
const newClient: Client = {...newIssuer, cfdiUse: '', email: ''};

function useMutation() {
  const {run} = useConnectedDemo();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  async function mutate(body: Record<string, unknown>, success: string) {
    setPending(true);
    setNotice('');
    try {
      await run(body);
      setNotice(success);
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Intenta de nuevo.');
      return false;
    } finally {setPending(false);}
  }
  return {mutate, pending, notice};
}

function FiscalForm({initial, pending, onSave}: {initial: IssuerProfile | Client; pending: boolean; onSave: (data: IssuerProfile | Client) => void}) {
  const [data, setData] = useState(() => 'cfdiUse' in initial ? initial : {productCode: '', unitCode: '', ...initial});
  const [error, setError] = useState('');
  const client = 'cfdiUse' in data;
  const labels = {name: 'Nombre fiscal', rfc: 'RFC', postalCode: 'Código postal', regime: 'Régimen fiscal',
    cfdiUse: 'Uso de CFDI', email: 'Correo opcional', productCode: 'Clave habitual de producto o servicio (opcional)', unitCode: 'Clave habitual de unidad (opcional)'};
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = (client ? clientSchema : issuerProfileSchema).safeParse(data);
    if (!parsed.success) {
      setError(client ? 'Revisa el RFC, los códigos fiscales y el correo.' : 'Revisa el RFC y las claves. Si tienes clave de producto, escribe sus 8 dígitos.');
      return;
    }
    setError('');
    onSave(parsed.data);
  }
  return <form className="stack" onSubmit={submit}>
    <p className="muted">Usa datos ficticios. Esta ficha solo se usa en estructuras demo.</p>
    {Object.entries(data).map(([key, value]) => <label className="field" key={key}>{labels[key as keyof typeof labels]}
      <input className="control" required={!['email', 'productCode', 'unitCode'].includes(key)} type={key === 'email' ? 'email' : 'text'} value={value}
        inputMode={['postalCode', 'regime', 'productCode'].includes(key) ? 'numeric' : 'text'}
        maxLength={key === 'rfc' ? 13 : key === 'postalCode' ? 5 : key === 'productCode' ? 8 : ['regime', 'cfdiUse', 'unitCode'].includes(key) ? 3 : 180}
        onChange={event => setData(previous => ({...previous, [key]: event.target.value}))} />
    </label>)}
    {error && <p className="error" role="alert">{error}</p>}
    <button className="button primary" type="submit" disabled={pending}>Guardar ficha demo</button>
  </form>;
}

export function ConnectedInvoices({workspace}: {workspace: Workspace}) {
  const {open, activeId} = useConnectedDemo();
  const {mutate, pending, notice} = useMutation();
  const remove = async (draft: SaleDraft) => {
    const removed = await mutate({kind: 'deleteDraft', id: draft.id, version: draft.version}, 'Borrador eliminado.');
    if (removed && activeId === draft.id) open('');
    return removed;
  };
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const active = workspace.drafts.find(draft => draft.id === selected);
  const shown = workspace.drafts.filter(draft => (filter === 'all' || draft.status === filter)
    && [draft.folio, draft.payload.fields.customer, draft.payload.fields.description].some(value => (value ?? '').toLowerCase().includes(query.trim().toLowerCase())));
  const drafts = workspace.drafts.filter(draft => draft.status === 'draft').length;
  const label = (draft: SaleDraft) => draft.payload.fields.customer || draft.payload.fields.description
    || (draft.payload.transfer?.recognized ? 'Transferencia registrada' : draft.payload.turns?.length ? 'Consulta de facturación' : 'Venta sin completar');

  return <main className="workspace-page invoice-page">
    <header className="page-title between"><div><h1>Mis facturas</h1><p className="muted">{drafts} {drafts === 1 ? 'borrador' : 'borradores'} en tu espacio de prueba.</p></div>
      <Link className="button primary" href="/demo" onClick={() => open('')}><Plus aria-hidden="true" />Nueva factura</Link></header>
    <div className="invoice-filters">
      <label className="field"><span className="sr-only">Buscar por cliente o folio</span><span className="search-field"><Search aria-hidden="true" />
        <input className="control" type="search" placeholder="Buscar por cliente o folio" value={query} onChange={event => setQuery(event.target.value)} />
      </span></label>
      <label className="field">Estado<select className="control" value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">Todas</option><option value="draft">Borradores</option><option value="saved">Guardadas</option><option value="canceled">Canceladas</option>
      </select></label>
    </div>
    {shown.length === 0 ? <div className="empty stack"><h2>{workspace.drafts.length ? 'Nada con esa búsqueda' : 'Aún no tienes facturas demo'}</h2><p className="muted">Al analizar o capturar una venta aparecerá aquí.</p></div>
      : <>
        <table className="invoice-table" aria-label="Estructuras demo">
          <thead><tr>{['Cliente', 'Folio', 'Total', 'Estado', 'Acciones'].map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead>
          <tbody>{shown.map(draft => <tr key={draft.id}>
            <td><strong>{label(draft)}</strong><small>{draft.payload.fields.description}</small></td><td>{draft.folio ?? 'Sin folio'}</td>
            <td>{draft.output ? '$' + draft.output.importes.total : '—'}</td><td>{statusLabel[draft.status]}</td>
            <td>{draft.status === 'draft' ? <div className="actions"><Link className="button" href="/demo" onClick={() => open(draft.id)}>Completar datos</Link><DraftDelete disabled={pending} remove={() => remove(draft)} /></div>
              : <button className="button" type="button" onClick={() => setSelected(draft.id)}><Eye aria-hidden="true" />Ver</button>}</td>
          </tr>)}</tbody>
        </table>
        <ul className="invoice-list">{shown.map(draft => <li key={draft.id}>{draft.status === 'draft'
          ? <div className="invoice-mobile-draft"><Link className="live-list-link" href="/demo" onClick={() => open(draft.id)}><strong>{label(draft)}</strong><small>Borrador · Completar datos</small></Link><DraftDelete disabled={pending} remove={() => remove(draft)} /></div>
          : <button type="button" onClick={() => setSelected(draft.id)}><span><strong>{label(draft)}</strong><small>{draft.folio}</small></span><span>{statusLabel[draft.status]}</span></button>}</li>)}</ul>
      </>}
    {!active && <p role="status" className="note">{notice}</p>}
    {active && <Modal title="Detalle de la estructura demo" onClose={() => {setSelected(''); setConfirmCancel(false);}}>
      <DemoOutput key={active.id} draft={active} />
      {active.status === 'saved' && (confirmCancel ? <div className="stack">
        <p>Se marcará como cancelada en este demo. El folio interno se conservará.</p>
        <div className="actions"><button className="button" type="button" onClick={() => setConfirmCancel(false)}>Volver</button>
          <button className="button danger-button" type="button" disabled={pending} onClick={async () => {
            if (await mutate({kind: 'cancel', id: active.id}, 'Estructura demo cancelada.')) setConfirmCancel(false);
          }}>Confirmar cancelación</button></div>
      </div> : <button className="button text-button" type="button" onClick={() => setConfirmCancel(true)}>Cancelar estructura demo</button>)}
      <p role="status" className="note">{notice}</p>
    </Modal>}
  </main>;
}

export function ConnectedClients({workspace}: {workspace: Workspace}) {
  const {open} = useConnectedDemo();
  const {mutate, pending, notice} = useMutation();
  const [selected, setSelected] = useState('');
  const [editing, setEditing] = useState<Client | null>(null);
  const client = workspace.clients.find(item => item.rfc === selected);
  return <main className="client-layout">
    <section className="workspace-page">
      <header className="page-title between"><div><h1>Clientes</h1><p className="muted">Guarda sus datos ficticios para reutilizarlos cuando prepares una factura demo.</p></div>
        <button className="button primary" type="button" onClick={() => setEditing(newClient)}><Plus aria-hidden="true" />Nuevo cliente</button></header>
      <p className="note" role="status">{notice}</p>
      {workspace.clients.length === 0 && <div className="empty"><h2>Sin clientes guardados</h2><p className="muted">Agrega una ficha o carga los datos ficticios en Ajustes.</p></div>}
      <ul className="client-list">{workspace.clients.map(item => <li key={item.rfc}>
        <button type="button" aria-pressed={selected === item.rfc} onClick={() => setSelected(item.rfc)}><span><strong>{item.name}</strong><small>RFC {item.rfc}</small></span><UserRound aria-hidden="true" /></button>
      </li>)}</ul>
    </section>
    {client && <section className="client-detail selected">
      <h2>{client.name}</h2>
      <dl className="settings-rows">{[['RFC', client.rfc], ['Código postal', client.postalCode], ['Régimen', client.regime], ['Uso de CFDI', client.cfdiUse], ['Correo', client.email || 'Sin correo']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="actions">
        <Link href="/demo" className="button primary" onClick={() => open('')}>Nueva factura</Link>
        <button className="button" type="button" onClick={() => setEditing(client)}><Pencil aria-hidden="true" />Editar datos</button>
      </div>
    </section>}
    {editing && <Modal title={editing.rfc ? 'Editar cliente' : 'Nuevo cliente'} onClose={() => setEditing(null)}>
      <FiscalForm initial={editing} pending={pending} onSave={async data => {
        if (await mutate({kind: 'saveClient', client: data, originalRfc: editing.rfc || undefined}, 'Cliente de prueba guardado.')) {
          setSelected(data.rfc); setEditing(null);
        }
      }} />
      <p className="note" role="status">{notice}</p>
    </Modal>}
  </main>;
}

export function ConnectedSettings({workspace}: {workspace: Workspace}) {
  const router = useRouter();
  const {mutate, pending, notice} = useMutation();
  const [editing, setEditing] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  async function signOut() {
    try {
      const response = await fetch('/api/auth/sign-out', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'});
      if (!response.ok) throw new Error();
      window.location.assign('/iniciar-sesion');
    } catch {
      setSignOutError('No se pudo cerrar la sesión. Intenta de nuevo.');
    }
  }
  return <main className="workspace-page settings-page">
    <h1>Ajustes</h1>
    <section className="stack"><div><h2>{workspace.issuer ? 'Tu florícola' : 'Configura tu primera factura demo'}</h2>
      <p className="muted">Agrega los datos del emisor. Guarda tus claves habituales para que FacturIA las sugiera en el borrador.</p></div>
      {workspace.issuer ? <dl className="settings-card settings-rows">{[
        ['Razón social', workspace.issuer.name], ['RFC', workspace.issuer.rfc], ['Régimen', workspace.issuer.regime],
        ['Código postal de expedición', workspace.issuer.postalCode], ['Clave habitual de producto o servicio', workspace.issuer.productCode || 'Pendiente'],
        ['Clave habitual de unidad', workspace.issuer.unitCode || 'Pendiente'],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        : <FiscalForm initial={newIssuer} pending={pending} onSave={data => void mutate({kind: 'saveIssuer', issuer: data}, 'Emisor de prueba guardado.')} />}
      <div className="actions">{workspace.issuer && <button className="button" type="button" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Editar datos</button>}
        <button className="button" type="button" onClick={() => void mutate({kind: 'examples'}, 'Emisor y cliente ficticios disponibles.')} disabled={pending}>Cargar datos ficticios</button></div>
    </section>
    <section className="stack"><h2>Sello digital</h2><p className="note">{fiscalNote} El demo guarda un folio interno y no solicita archivos de sello digital.</p></section>
    <section className="stack"><h2>Serie y folio</h2><dl className="settings-card settings-rows"><div><dt>Serie</dt><dd>DEMO</dd></div><div><dt>Siguiente folio</dt><dd>{workspace.nextFolio}</dd></div></dl></section>
    <section className="stack"><h2>Apariencia</h2><ThemeOptions /></section>
    <section className="stack"><h2>Sesión</h2><p className="done-label"><CircleCheck aria-hidden="true" />{workspace.name}</p>
      <div className="actions"><button className="button" type="button" onClick={() => void signOut()}><LogOut aria-hidden="true" />Cerrar sesión</button>
      <button className="button text-button" type="button" onClick={() => router.push('/demo')}>Volver a facturar</button></div>
    </section>
    <p className="note" role="status">{notice || signOutError}</p>
    {editing && <Modal title="Editar datos del emisor" onClose={() => setEditing(false)}>
      <FiscalForm initial={workspace.issuer ?? newIssuer} pending={pending} onSave={async data => {
        if (await mutate({kind: 'saveIssuer', issuer: data}, 'Emisor de prueba guardado.')) setEditing(false);
      }} /><p className="note" role="status">{notice}</p>
    </Modal>}
  </main>;
}
