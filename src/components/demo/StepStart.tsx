'use client';

import Link from 'next/link';
import {useState} from 'react';
import {CornerDownLeft, Send} from 'lucide-react';
import {DEMO_MONTH, SALES, SHOW_INVOICES_PROMPT, SHOW_INVOICES_REPLY, UNKNOWN_REPLY} from '../../lib/demo/script';
import {OutlineLink, PrimaryButton} from '../ui/buttons';
import {AssistantBubble, UserBubble} from './Bubbles';
import {useDemo} from './DemoProvider';

const suggestion = 'flex min-h-14 w-full items-center justify-between gap-3.5 border border-edge bg-transparent px-3.5 py-3 text-left text-[15px] leading-[1.4] font-medium text-ink no-underline hover:bg-cyan-tint active:bg-cyan active:text-on-cyan';

/** Paso a: chat vacío con frases sugeridas. */
export function StepStart() {
  const {state, dispatch} = useDemo();
  const [text, setText] = useState('');
  const exchange = state.chat.exchange;
  const reply = exchange ? (exchange.reply === 'invoices' ? SHOW_INVOICES_REPLY : UNKNOWN_REPLY) : '';
  const openInvoices = () => dispatch({type: 'openInvoices', month: DEMO_MONTH});
  const arrow = <CornerDownLeft aria-hidden="true" size={18} strokeWidth={1.5} className="flex-none text-cyan-deep" />;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-5 pt-8 pb-6">
        <div>
          <h1 id="chat-heading" tabIndex={-1} className="m-0 font-display text-[30px] leading-[1.15] font-semibold tracking-[-0.025em] text-ink">¿Qué vendiste hoy?</h1>
          <p className="mt-3 mb-0 text-base leading-normal text-ink-muted">Escríbelo como en un mensaje. Yo armo la factura y te pregunto lo que falte.</p>
        </div>
        {/* La respuesta se anuncia desde aquí; las burbujas de abajo son solo visuales. */}
        <p role="status" className="sr-only">{reply}</p>
        {exchange && (
          <div className="flex flex-col gap-3.5">
            <UserBubble>{exchange.text}</UserBubble>
            <AssistantBubble>
              {reply}
              {exchange.reply === 'invoices' && (
                <OutlineLink href="/demo/facturas" size="sm" tone="subtle" onClick={openInvoices} className="mt-3 self-start">Ver mis facturas</OutlineLink>
              )}
            </AssistantBubble>
          </div>
        )}
        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="m-0 text-[12.5px] leading-[1.3] font-semibold tracking-[.09em] text-cyan-deep uppercase">Prueba con una frase</p>
            <span className="text-[12.5px] leading-[1.3] text-ink-muted">Importes de ejemplo</span>
          </div>
          <div className="grid gap-2.5">
            {SALES.map(sale => (
              <button key={sale.id} type="button" className={suggestion} onClick={() => dispatch({type: 'chooseSale', saleId: sale.id})}>
                <span>{sale.prompt}</span>
                {arrow}
              </button>
            ))}
            <Link href="/demo/facturas" className={suggestion} onClick={openInvoices}>
              <span>{SHOW_INVOICES_PROMPT}</span>
              {arrow}
            </Link>
          </div>
        </div>
      </div>
      <form
        className="flex-none border-t border-line bg-bg px-4 pt-3 pb-5"
        onSubmit={event => {
          event.preventDefault();
          dispatch({type: 'submitText', text});
          setText('');
        }}
      >
        <div className="flex items-end gap-3">
          <label className="grid min-w-0 flex-1 gap-1.5">
            <span className="text-[13px] font-semibold text-ink">Escribe tu venta</span>
            <input
              type="text"
              value={text}
              onChange={event => setText(event.target.value)}
              placeholder="Ej. Vendí 50 ramos de rosa a…"
              autoComplete="off"
              className="min-h-[52px] w-full rounded-none border border-edge bg-paper px-3.5 text-base text-ink placeholder:text-ink-muted focus-visible:border-cyan-deep"
            />
          </label>
          <PrimaryButton type="submit" size="icon" aria-label="Enviar mensaje" className="flex-none">
            <Send aria-hidden="true" size={22} strokeWidth={1.5} />
          </PrimaryButton>
        </div>
      </form>
    </>
  );
}
