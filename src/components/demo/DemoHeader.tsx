'use client';

import Link from 'next/link';
import {FileText, MessageSquareText} from 'lucide-react';
import {brand} from '../../lib/brand';
import {OutlineLink} from '../ui/buttons';
import {Wordmark} from '../ui/Wordmark';
import {useDemo} from './DemoProvider';

const brandLink = {href: '/', 'aria-label': `Inicio de ${brand.name}`, className: 'block min-w-0 no-underline'} as const;
const navLink = 'inline-flex items-center self-stretch px-3.5 text-[15px] text-ink no-underline hover:text-cyan-deep';

/**
 * Barra superior del demo. En el chat y en móvil es una barra compacta con el enlace a la otra pantalla;
 * «Mis facturas» muestra desde 1280 px la barra ancha con navegación.
 */
export function DemoHeader({current}: {current: 'chat' | 'facturas'}) {
  const {dispatch} = useDemo();
  return (
    <>
      <header className={`flex h-[60px] flex-none items-center justify-between gap-3 border-b border-line pr-4 pl-5 ${current === 'facturas' ? 'xl:hidden' : ''}`}>
        <Link {...brandLink}><Wordmark className="text-[22px]" /></Link>
        {current === 'chat' ? (
          <OutlineLink href="/demo/facturas" size="sm" tone="subtle" onClick={() => dispatch({type: 'openInvoices', month: ''})}>
            <FileText aria-hidden="true" size={18} strokeWidth={1.5} className="flex-none" />
            Mis facturas
          </OutlineLink>
        ) : (
          <OutlineLink href="/demo" size="sm" tone="subtle">
            <MessageSquareText aria-hidden="true" size={18} strokeWidth={1.5} className="flex-none" />
            Chat
          </OutlineLink>
        )}
      </header>
      {current === 'facturas' && (
        <header className="hidden h-[76px] flex-none items-center gap-10 border-b border-line px-14 xl:flex">
          <Link {...brandLink}><Wordmark className="text-2xl" /></Link>
          <nav aria-label="Principal" className="flex items-center gap-1 self-stretch">
            <Link href="/demo" className={`${navLink} font-medium`}>Chat</Link>
            <Link href="/demo/facturas" aria-current="page" className={`${navLink} font-semibold shadow-[inset_0_-3px_0_var(--cyan-deep)]`}>Mis facturas</Link>
          </nav>
        </header>
      )}
    </>
  );
}
