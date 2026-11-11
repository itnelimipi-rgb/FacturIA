'use client';

import type {ReactNode} from 'react';
import {Check, ChevronDown, CircleAlert} from 'lucide-react';
import {FIELD_ERRORS, isFieldValid, missingCount, shortClientName, type ClientField} from '../../lib/demo/chat';
import {REGIMES} from '../../lib/demo/script';
import {Corners} from '../ui/Corners';
import {PrimaryButton} from '../ui/buttons';
import {AssistantBubble, UserBubble} from './Bubbles';
import {useDemo} from './DemoProvider';

const control = 'min-h-12 w-full rounded-none border border-edge bg-paper px-3.5 text-base text-ink placeholder:text-ink-muted focus-visible:border-cyan-deep';

function Field({name, label, invalid, children}: {name: ClientField; label: string; invalid: boolean; children: ReactNode}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={`field-${name}`} className="text-[13px] font-semibold text-ink">{label}</label>
      {children}
      {invalid && (
        <p id={`field-${name}-error`} className="m-0 flex items-start gap-1.5 text-[13px] leading-[1.4] font-semibold text-ink">
          <CircleAlert aria-hidden="true" size={16} strokeWidth={1.5} className="mt-px flex-none text-cyan-deep" />
          {FIELD_ERRORS[name]}
        </p>
      )}
    </div>
  );
}

/** Paso b: faltan el RFC, el código postal y el régimen fiscal del cliente; el asistente no los inventa. */
export function StepMissing() {
  const {state, dispatch} = useDemo();
  const {data, touched, subject} = state.chat;
  if (!subject) return null;
  const missing = missingCount(data);
  const invalid = (name: ClientField) => touched[name] && !isFieldValid(name, data[name]);
  const props = (name: ClientField) => ({
    id: `field-${name}`,
    value: data[name],
    'aria-invalid': invalid(name) || undefined,
    'aria-describedby': invalid(name) ? `field-${name}-error` : undefined,
    onBlur: () => dispatch({type: 'touch', field: name}),
  });
  const status = missing === 0 ? 'Datos completos' : missing === 1 ? 'Falta 1 dato para continuar' : `Faltan ${missing} datos para continuar`;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 pt-5 pb-5">
        <h1 id="chat-heading" tabIndex={-1} className="sr-only">Faltan datos del cliente</h1>
        {subject.prompt && <UserBubble note="Importes de ejemplo">{subject.prompt}</UserBubble>}
        <AssistantBubble>Casi listo. Para facturarle a {shortClientName(subject.client)} me faltan 3 datos. No los invento: escríbelos tú.</AssistantBubble>
        <div className="blueprint grid gap-3.5 bg-paper p-4">
          <Corners />
          <Field name="rfc" label="RFC del cliente" invalid={invalid('rfc')}>
            <input {...props('rfc')} type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX000000XXX" className={control} onChange={event => dispatch({type: 'edit', field: 'rfc', value: event.target.value})} />
          </Field>
          <Field name="postalCode" label="Código postal del cliente" invalid={invalid('postalCode')}>
            <input {...props('postalCode')} type="text" inputMode="numeric" autoComplete="off" placeholder="00000" className={control} onChange={event => dispatch({type: 'edit', field: 'postalCode', value: event.target.value})} />
          </Field>
          <Field name="regime" label="Régimen fiscal del cliente" invalid={invalid('regime')}>
            <span className="relative block">
              <select {...props('regime')} className={`${control} appearance-none pr-11 ${data.regime ? '' : 'text-ink-muted'}`} onChange={event => dispatch({type: 'edit', field: 'regime', value: event.target.value})}>
                <option value="">Elige una opción</option>
                {REGIMES.map(regime => <option key={regime} value={regime}>{regime}</option>)}
              </select>
              <ChevronDown aria-hidden="true" size={18} strokeWidth={1.5} className="pointer-events-none absolute top-[15px] right-3.5 text-ink" />
            </span>
          </Field>
          <p className="m-0 text-[13px] leading-[1.45] text-ink-muted">Los encuentras en su constancia de situación fiscal.</p>
        </div>
      </div>
      <div className="flex-none border-t border-line bg-bg px-5 pt-3 pb-5">
        <p role="status" className="m-0 mb-2.5 flex items-center gap-2 text-[13px] leading-[1.3] font-semibold text-ink-muted">
          {missing === 0
            ? <Check aria-hidden="true" size={16} strokeWidth={1.5} className="flex-none" />
            : <CircleAlert aria-hidden="true" size={16} strokeWidth={1.5} className="flex-none" />}
          {status}
        </p>
        <PrimaryButton className="w-full" disabled={missing > 0} onClick={() => dispatch({type: 'continue'})}>Continuar</PrimaryButton>
      </div>
    </>
  );
}
