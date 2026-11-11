import type {Metadata} from 'next';
import {InvoicesScreen} from '../../../components/demo/InvoicesScreen';

export const metadata: Metadata = {title: 'Mis facturas'};

export default function InvoicesPage() {
  return <InvoicesScreen />;
}
