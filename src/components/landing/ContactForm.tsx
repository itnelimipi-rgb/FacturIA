'use client';

import {useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {buildContactMailto} from '../../lib/contact';
import {OutlineButton} from '../ui/buttons';

/** Abre el programa de correo con un mensaje listo; no envía datos a ningún servidor. */
export function ContactForm({email}: {email: string}) {
  const [visitor, setVisitor] = useState('');
  return (
    <form
      className="grid min-w-0 gap-3.5"
      onSubmit={event => {
        event.preventDefault();
        window.location.href = buildContactMailto(email, visitor);
      }}
    >
      <label className="grid gap-2">
        <span className="text-sm font-semibold text-ink">Correo de contacto</span>
        <input
          type="email"
          required
          value={visitor}
          onChange={event => setVisitor(event.target.value)}
          placeholder="nombre@correo.com"
          autoComplete="email"
          className="min-h-[52px] w-full rounded-none border border-edge bg-paper px-4 text-base text-ink placeholder:text-ink-muted focus-visible:border-cyan-deep"
        />
      </label>
      <OutlineButton type="submit" size="lg">
        Quiero que me escriban
        <ArrowRight aria-hidden="true" size={18} strokeWidth={1.5} className="flex-none" />
      </OutlineButton>
      <p className="m-0 text-sm leading-normal text-ink-muted">
        ¿Prefieres escribirnos directo?{' '}
        <a href={`mailto:${email}`} className="font-medium text-cyan-deep underline underline-offset-4">{email}</a>
      </p>
    </form>
  );
}
