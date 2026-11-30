'use client';

import {FileText, Menu, MessageSquare, Settings, Users} from 'lucide-react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useState, type ReactNode} from 'react';
import {brand} from '../../lib/brand';
import {Modal} from '../ui/Modal';
import {ThemeOptions, ThemeToggle} from '../ui/Theme';
import {useDemo} from './DemoProvider';
import {useConnectedDemo} from './ConnectedProvider';

const routes = [
  {href: '/demo', label: 'Facturar', icon: MessageSquare},
  {href: '/demo/facturas', label: 'Mis facturas', icon: FileText},
  {href: '/demo/clientes', label: 'Clientes', icon: Users},
  {href: '/demo/ajustes', label: 'Ajustes', icon: Settings},
];

export function DemoShell({children}: {children: ReactNode}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? '/demo';
  const {state, dispatch} = useDemo();
  const {workspace} = useConnectedDemo();
  const drafts = workspace ? workspace.drafts.filter(draft => draft.status === 'draft').length
    : state.invoices.filter(invoice => invoice.status === 'borrador').length;
  const title = pathname === '/demo' && state.chat.step === 'review' ? 'Revisar factura'
    : pathname === '/demo' && state.chat.step === 'missing' ? 'Nueva factura'
      : routes.find(route => route.href === pathname)?.label ?? 'FacturIA';
  const nav = (
    <nav className="workspace-nav" aria-label="Principal">
      {routes.map(({href, label, icon: Icon}) =>
        <Link key={href} href={href} aria-current={href === pathname ? 'page' : undefined} onClick={() => {
          setOpen(false);
          if (href === '/demo/facturas') dispatch({type: 'openInvoices', month: ''});
        }}>
          <Icon aria-hidden="true" /><span>{label}</span>
          {href === '/demo/facturas' && drafts > 0 && <><span aria-hidden="true" className="nav-count">{drafts}</span><span className="sr-only">, {drafts} borradores</span></>}
        </Link>
      )}
    </nav>
  );
  const profile = (
    <div className="workspace-profile">
      <span className="avatar" aria-hidden="true">FE</span>
      <div><strong>{workspace ? workspace.issuer?.name ?? workspace.name : state.issuer.name.split(',')[0]}</strong><small>{workspace ? workspace.issuer?.rfc ?? 'Cuenta demo' : state.issuer.rfc}</small></div>
    </div>
  );

  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link className="wordmark" href="/">{brand.name}</Link>
        {nav}
        <div className="sidebar-bottom">{profile}<ThemeToggle /></div>
      </aside>
      <div className="workspace-content">
        <header className="workspace-mobile">
          <button type="button" className="button icon-button" aria-label="Abrir menú" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}><Menu aria-hidden="true" /></button>
          <span className="wordmark">{title}</span>
          {pathname === '/demo' && <Link className="button icon-button" href="/demo/facturas" aria-label="Mis facturas" onClick={() => dispatch({type: 'openInvoices', month: ''})}><FileText aria-hidden="true" /></Link>}
        </header>
        <div className="demo-note" role="note">{brand.demoNotice}</div>
        {children}
      </div>
      {open && <Modal title={brand.name} onClose={() => setOpen(false)} drawer>{nav}<div className="drawer-bottom"><ThemeOptions />{profile}</div></Modal>}
    </div>
  );
}
