'use client';

import {FileSearch} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {Transfer} from '../../lib/invoiceDemo';
import {SAMPLE_TRANSFER, readTransfer} from '../../lib/invoiceDemoHelp';

export function TransferReader({transfer, saveTransfer, apply, useSubtotal, expanded, invoiceTotal, pending}: {
  transfer?: Transfer;
  saveTransfer: (value: Transfer) => Promise<boolean>;
  apply: (transfer: Transfer, subtotal: boolean) => Promise<boolean>;
  useSubtotal: boolean;
  invoiceTotal?: string;
  expanded: boolean;
  pending: boolean;
}) {
  const [text, setText] = useState('');
  const [includeAmount, setIncludeAmount] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const operation = useRef<AbortController | null>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => () => operation.current?.abort(), []);

  async function read(source: string) {
    const parsed = readTransfer(source);
    setIncludeAmount(false);
    if (!parsed.recognized) {
      setError('No encontré una transferencia clara. Revisa el texto o captura el pago en el formulario.');
      return;
    }
    setError('');
    if (await saveTransfer(parsed)) setText('');
    else setError('No se guardaron los datos del pago. Intenta leer el comprobante de nuevo.');
  }

  async function upload(file: File) {
    operation.current?.abort();
    const controller = new AbortController();
    operation.current = controller;
    setError('');
    setProgress('Preparando lectura local…');
    try {
      const {extractDocumentInBrowser} = await import('../../lib/documentExtractionBrowser');
      const result = await extractDocumentInBrowser(file, {signal: controller.signal, onProgress: event => setProgress(event.label)});
      if (!controller.signal.aborted) await read(result.text);
    } catch {
      if (!controller.signal.aborted) setError('No pude leer el archivo. Pega el texto o usa una captura más clara.');
    } finally {
      if (operation.current === controller) { operation.current = null; setProgress(''); }
    }
  }

  return <details className="transfer-reader" ref={panel} open={expanded || transfer !== undefined || undefined}>
    <summary>Leer transferencia</summary>
    <div className="stack">
      <p className="muted">Pega el texto o carga una captura o PDF de prueba. La lectura es local. En el borrador solo se guardan monto, moneda y fecha detectados.</p>
      <label className="field">Texto del comprobante
        <textarea className="control" rows={3} maxLength={4000} disabled={pending} value={text} onChange={event => setText(event.target.value)} />
      </label>
      <div className="actions">
        <button className="button" type="button" disabled={pending || !!progress || !text.trim()} onClick={() => void read(text)}><FileSearch aria-hidden="true" />Leer texto</button>
        <button className="button text-button" type="button" disabled={pending || !!progress} onClick={() => void read(SAMPLE_TRANSFER)}>Usar comprobante de ejemplo</button>
      </div>
      <label className="field">Subir captura o PDF
        <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" disabled={pending} onChange={event => {
          const file = event.currentTarget.files?.[0];
          if (file) void upload(file);
          event.currentTarget.value = '';
        }} />
      </label>
      {progress && <p role="status">{progress}</p>}
      {(error || transfer?.recognized === false) && <p className="error" role="status">{error || 'No encontré un comprobante claro de transferencia.'}</p>}
      {transfer?.recognized && <div className="stack transfer-result">
        <strong>Transferencia detectada</strong>
        <p>{transfer.amount ? 'Monto pagado ' + (transfer.currency ? '$' : '') + transfer.amount + ' ' + (transfer.currency ?? '· moneda sin confirmar') : 'Monto sin confirmar'}{transfer.date && ' · ' + transfer.date}</p>
        {transfer.currency === 'MXN' && transfer.amount && invoiceTotal && transfer.amount !== invoiceTotal &&
          <p className="warning-text">El pago y el total calculado son distintos. Total de la factura ${invoiceTotal} MXN.</p>}
        <p className="note">El monto pagado puede incluir IVA o corresponder a un anticipo. Confirma a qué venta pertenece.</p>
        {transfer.amount && transfer.currency === 'MXN' && useSubtotal && <label className="checkbox"><input type="checkbox" checked={includeAmount} onChange={event => setIncludeAmount(event.target.checked)} />Confirmo que es el subtotal de esta venta antes de IVA</label>}
        <button className="button" type="button" disabled={pending} onClick={async () => {
          if (!await apply(transfer, includeAmount)) return;
          setIncludeAmount(false);
          if (panel.current) panel.current.open = false;
        }}>Aplicar datos del pago</button>
      </div>}
    </div>
  </details>;
}
