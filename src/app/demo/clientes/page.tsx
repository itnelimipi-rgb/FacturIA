import type {Metadata} from 'next';
import {DemoClients} from '../../../components/demo/DemoViews';

export const metadata: Metadata = {title: 'Clientes'};

export default function ClientsPage() {
  return <DemoClients />;
}
