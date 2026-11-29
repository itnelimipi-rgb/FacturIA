import type {Metadata} from 'next';
import {DemoInvoices} from '../../../components/demo/DemoViews';

export const metadata: Metadata = {title: 'Mis facturas'};

export default function InvoicesPage() {
  return <DemoInvoices />;
}
