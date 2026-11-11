'use client';

import type {ReactNode} from 'react';
import {Check, Pencil} from 'lucide-react';
import {centsToMoney, ivaCents} from '../../lib/demo/money';
import {Corners} from '../ui/Corners';
import {OutlineButton, PrimaryButton} from '../ui/buttons';
import {Tag} from '../ui/Tag';
import {AssistantBubble} from './Bubbles';
import {useDemo} from './DemoProvider';

const label = 'text-xs font-semibold tracking-[.06em] text-ink-muted uppercase';

function Line({name, value}: {name: string; value: ReactNode}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-sm text-ink-muted">{name}</dt>
      <dd className="m-0 text-[15px] tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** Paso c: resumen para confirmar. Los importes y el IVA son de ejemplo. */
export function StepReview() {
  const {state, dispatch} = useDemo();
  const {subject, data} = state.chat;
  if (!subject) return null;
  const iva = ivaCents(subject.subtotalCents);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-5 pb-5">
        <AssistantBubble>Ya tengo todo. Revisa el resumen y, si está bien, confirma.</AssistantBubble>
        <section className="blueprint bg-paper px-[18px] pt-[18px] pb-3.5">
          <Corners />
          <div className="flex items-center justify-between gap-2.5">
            <h1 id="chat-heading" tabIndex={-1} className="m-0 font-display text-lg leading-[1.2] font-semibold tracking-[-0.01em] text-ink">Resumen de la factura</h1>
            <Tag tone="violet" size="sm">Ejemplo</Tag>
          </div>
          <dl className="mt-4 mb-0 grid gap-3.5">
            <div>
              <dt className={label}>Cliente</dt>
              <dd className="mt-[3px] mb-0 text-[15px] leading-[1.35] font-semibold text-ink">{subject.client}</dd>
              <dd className="mt-0.5 mb-0 text-[13px] leading-[1.4] text-ink-muted">RFC {data.rfc} · CP {data.postalCode}</dd>
            </div>
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <dt className={label}>Concepto</dt>
                <dd className="mt-[3px] mb-0 text-[15px] leading-[1.35] text-ink">{subject.concept}</dd>
              </div>
              <div>
                <dt className={label}>Forma de pago</dt>
                <dd className="mt-[3px] mb-0 text-[15px] leading-[1.35] text-ink">{subject.paymentMethod}</dd>
              </div>
            </div>
            <div className="grid gap-2 border-t border-line pt-3.5">
              <Line name="Subtotal" value={centsToMoney(subject.subtotalCents)} />
              <Line name="IVA" value={centsToMoney(iva)} />
              <div className="mt-1.5 flex items-baseline justify-between gap-3 border-t-[1.5px] border-ink pt-3">
                <dt className="text-[15px] font-semibold text-ink">Total</dt>
                <dd className="m-0 font-display text-[28px] leading-none font-bold tracking-[-0.02em] tabular-nums text-ink">{centsToMoney(subject.subtotalCents + iva)}</dd>
              </div>
            </div>
          </dl>
          <p className="mt-3.5 mb-0 text-[12.5px] leading-[1.4] text-ink-muted">Importes de ejemplo. El IVA es ilustrativo.</p>
        </section>
      </div>
      <div className="flex flex-none gap-3.5 border-t border-line bg-bg px-5 pt-3.5 pb-5">
        <OutlineButton size="lg" className="flex-[0_0_36%]" onClick={() => dispatch({type: 'correct'})}>
          <Pencil aria-hidden="true" size={18} strokeWidth={1.5} className="flex-none" />
          Corregir
        </OutlineButton>
        <PrimaryButton className="flex-1" onClick={() => dispatch({type: 'confirm'})}>
          <Check aria-hidden="true" size={20} strokeWidth={1.5} className="flex-none" />
          Confirmar
        </PrimaryButton>
      </div>
    </>
  );
}
