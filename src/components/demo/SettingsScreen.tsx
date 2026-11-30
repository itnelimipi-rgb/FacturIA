'use client';

import {CircleCheck, FileKey, LogOut, Pencil, TriangleAlert} from 'lucide-react';
import Link from 'next/link';
import {useState} from 'react';
import {nextFolio} from '../../lib/demo/invoices';
import {normalizeField, isFieldValid} from '../../lib/demo/chat';
import type {Issuer} from '../../lib/demo/clients';
import {Modal} from '../ui/Modal';
import {ThemeOptions} from '../ui/Theme';
import {useDemo} from './DemoProvider';

const issuerFields: {key: keyof Issuer; label: string}[] = [
  {key: 'name', label: 'Razón social'}, {key: 'rfc', label: 'RFC'}, {key: 'regime', label: 'Régimen'}, {key: 'postalCode', label: 'Código postal de expedición'},
];

function IssuerForm({issuer, onSave}: {issuer: Issuer; onSave: (value: Issuer) => void}) {
  const [data, setData] = useState(issuer);
  const [error, setError] = useState('');
  return (
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      if (!data.name.trim() || !data.regime.trim() || !isFieldValid('rfc', data.rfc) || !isFieldValid('postalCode', data.postalCode)) {
        setError('Completa los campos. El RFC debe tener 12 o 13 caracteres y el código postal 5 dígitos.');
        return;
      }
      onSave({...data, name: data.name.trim(), regime: data.regime.trim()});
    }}>
      {issuerFields.map(({key, label}) => <label className="field" key={key}>{label}<input className="control" required value={data[key]} maxLength={key === 'postalCode' ? 5 : key === 'rfc' ? 13 : 120} inputMode={key === 'postalCode' ? 'numeric' : 'text'} onChange={event => {
        const value = event.target.value;
        setData({...data, [key]: key === 'rfc' || key === 'postalCode' ? normalizeField(key, value) : value});
      }} /></label>)}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" type="submit">Guardar datos</button>
    </form>
  );
}

export function SettingsScreen() {
  const {state, dispatch} = useDemo();
  const [editor, setEditor] = useState<'issuer' | 'certificate' | null>(null);
  const [notice, setNotice] = useState('');

  return (
    <main className="workspace-page settings-page">
      <h1>Ajustes</h1>
      <section className="stack">
        <div><h2>Tu florícola</h2><p className="muted">Estos datos salen como emisor en la vista previa de cada factura.</p></div>
        <div className="settings-card">
          <dl className="settings-rows">{issuerFields.map(({key, label}) => <div key={key}><dt>{label}</dt><dd>{state.issuer[key]}</dd></div>)}</dl>
          <div className="settings-action"><button type="button" className="button text-button" onClick={() => setEditor('issuer')}><Pencil aria-hidden="true" />Editar datos</button></div>
        </div>
      </section>
      <section className="stack">
        <div><h2>Sello digital</h2><p className="muted">Prueba los estados del Certificado de Sello Digital (CSD) con un certificado de ejemplo.</p></div>
        <div className="settings-card settings-split">
          <div>
            {state.certificate === 'expired' ? <p className="warning-text done-label"><TriangleAlert aria-hidden="true" />Certificado vencido</p>
              : <p className="done-label"><CircleCheck aria-hidden="true" />Certificado de ejemplo</p>}
            <p className="note">{state.certificate === 'unavailable' ? 'El próximo timbrado simulará un error temporal.' : 'Vista previa del timbrado.'}</p>
          </div>
          <button type="button" className="button" onClick={() => setEditor('certificate')}><FileKey aria-hidden="true" />Configurar sello de ejemplo</button>
        </div>
      </section>
      <section className="stack">
        <h2>Serie y folio</h2>
        <dl className="settings-card settings-rows"><div><dt>Serie</dt><dd>EJ</dd></div><div><dt>Siguiente folio</dt><dd>{nextFolio(state.invoices)}</dd></div></dl>
      </section>
      <section className="stack"><h2>Apariencia</h2><ThemeOptions /></section>
      <section className="stack">
        <h2>Sesión</h2>
        <div className="settings-card">
          <dl className="settings-rows"><div><dt>Correo de ejemplo</dt><dd>{state.issuer.email}</dd></div></dl>
          <div className="settings-action"><Link href="/iniciar-sesion" className="button"><LogOut aria-hidden="true" />Salir del demo</Link></div>
        </div>
      </section>
      <p role="status" className="note">{notice}</p>
      {editor === 'issuer' && <Modal title="Editar datos de tu florícola" onClose={() => setEditor(null)}>
        <IssuerForm issuer={state.issuer} onSave={issuer => {
          dispatch({type: 'saveIssuer', issuer}); setEditor(null); setNotice('Datos de ejemplo guardados.');
        }} />
      </Modal>}
      {editor === 'certificate' && <Modal title="Sello digital de ejemplo" onClose={() => setEditor(null)}>
        <p className="muted">Elige qué quieres ver al confirmar la siguiente factura.</p>
        {([
          ['sample', 'Timbrado correcto'], ['unavailable', 'Error temporal del servicio'], ['expired', 'Certificado vencido'],
        ] as const).map(([certificate, label]) => <button className="button" type="button" key={certificate} onClick={() => {
          dispatch({type: 'setCertificate', certificate}); setEditor(null); setNotice(`Escenario seleccionado: ${label}.`);
        }}>{label}</button>)}
      </Modal>}
    </main>
  );
}
