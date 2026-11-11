'use client';

import {useState} from 'react';
import {Check, Download, FileCode, FolderCheck, Send} from 'lucide-react';
import {centsToMoney} from '../../lib/demo/money';
import {NOTHING_SENT_NOTICE} from '../../lib/demo/script';
import {Corners} from '../ui/Corners';
import {OutlineButton, PrimaryButton} from '../ui/buttons';
import {useDemo} from './DemoProvider';

const icon = {'aria-hidden': true, strokeWidth: 1.5, className: 'flex-none'} as const;

/** Paso d: factura lista. Descargar y enviar no hacen nada real: solo avisan. */
export function StepDone() {
  const {state, dispatch} = useDemo();
  const [notice, setNotice] = useState('');
  const issued = state.chat.issued;
  if (!issued) return null;
  const nothingSent = () => setNotice(NOTHING_SENT_NOTICE);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto px-5 pt-6 pb-4">
        <div className="flex items-center gap-3.5">
          <span aria-hidden="true" className="flex size-12 flex-none items-center justify-center border border-green bg-green-tint text-green">
            <Check {...icon} size={26} />
          </span>
          <div>
            <h1 id="chat-heading" tabIndex={-1} className="m-0 font-display text-2xl leading-[1.15] font-semibold tracking-[-0.02em] text-ink">Tu factura está lista</h1>
            <p className="mt-1 mb-0 text-sm text-ink-muted">Folio de ejemplo: <strong className="font-semibold text-ink tabular-nums">{issued.folio}</strong></p>
          </div>
        </div>
        <div className="blueprint bg-paper px-[18px] pt-4 pb-3.5">
          <Corners />
          <div className="text-[15px] leading-[1.35] font-semibold text-ink">{issued.client}</div>
          <div className="mt-0.5 text-sm text-ink-muted">{issued.concept} · {issued.paymentMethod}</div>
          <div className="mt-3.5 flex items-baseline justify-between gap-3 border-t border-line pt-3">
            <span className="text-sm text-ink-muted">Total</span>
            <span className="font-display text-[26px] leading-none font-bold tracking-[-0.02em] tabular-nums text-ink">{centsToMoney(issued.totalCents)}</span>
          </div>
          <p className="mt-3 mb-0 text-[12.5px] leading-[1.4] text-ink-muted">Importes de ejemplo.</p>
        </div>
        <div role="status" className="flex items-start gap-3 border border-green bg-green-tint px-3.5 py-3 text-green">
          <FolderCheck {...icon} size={22} className="mt-px flex-none" />
          <div>
            <div className="text-[15px] leading-[1.3] font-semibold">Guardada en Mis facturas</div>
            <div className="mt-0.5 text-[13px] leading-[1.4] text-ink-muted">La encuentras por cliente o por fecha.</div>
          </div>
        </div>
        <p role="status" className={`m-0 text-[13px] leading-[1.4] font-semibold text-ink ${notice ? 'mt-0.5' : ''}`}>{notice}</p>
      </div>
      <div className="grid flex-none gap-2.5 border-t border-line bg-bg px-5 py-3.5">
        <PrimaryButton onClick={nothingSent}>
          <Download {...icon} size={20} />
          Descargar PDF
        </PrimaryButton>
        <OutlineButton onClick={nothingSent}>
          <FileCode {...icon} size={20} />
          Descargar XML
        </OutlineButton>
        <OutlineButton onClick={nothingSent}>
          <Send {...icon} size={20} />
          Enviar al cliente
        </OutlineButton>
        <button type="button" onClick={() => dispatch({type: 'reset'})} className="min-h-11 justify-self-center px-4 text-[15px] font-semibold text-cyan-deep underline underline-offset-4 hover:text-ink">
          Hacer otra factura
        </button>
      </div>
    </>
  );
}
