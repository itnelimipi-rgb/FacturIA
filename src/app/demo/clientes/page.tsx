import type {Metadata} from 'next';
import {ClientsScreen} from '../../../components/demo/ClientsScreen';

export const metadata: Metadata = {title: 'Clientes'};

export default function ClientsPage() {
  return <ClientsScreen />;
}
