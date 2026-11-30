'use client';

import Link from 'next/link';
import {ChatScreen} from './ChatScreen';
import {ClientsScreen} from './ClientsScreen';
import {ConnectedChat} from './ConnectedChat';
import {useConnectedDemo} from './ConnectedProvider';
import {ConnectedClients, ConnectedInvoices, ConnectedSettings} from './ConnectedRecords';
import {InvoicesScreen} from './InvoicesScreen';
import {SettingsScreen} from './SettingsScreen';

export function DemoChat() {
  const {workspace, available} = useConnectedDemo();
  if (workspace) return <ConnectedChat workspace={workspace} />;
  return <>
    {available && <div className="demo-note"><Link href="/iniciar-sesion" className="demo-entry">Entra a tu cuenta de prueba para analizar tu propia venta</Link></div>}
    <ChatScreen />
  </>;
}

export function DemoInvoices() {
  const {workspace} = useConnectedDemo();
  return workspace ? <ConnectedInvoices workspace={workspace} /> : <InvoicesScreen />;
}

export function DemoClients() {
  const {workspace} = useConnectedDemo();
  return workspace ? <ConnectedClients workspace={workspace} /> : <ClientsScreen />;
}

export function DemoSettings() {
  const {workspace} = useConnectedDemo();
  return workspace ? <ConnectedSettings workspace={workspace} /> : <SettingsScreen />;
}
