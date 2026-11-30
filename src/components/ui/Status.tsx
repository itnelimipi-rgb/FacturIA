import {CircleCheck, CircleX, Clock3} from 'lucide-react';

export function InvoiceStatus({status, compact = false}: {status: 'emitida' | 'borrador' | 'cancelada'; compact?: boolean}) {
  if (status === 'emitida') return <span className="status success"><CircleCheck aria-hidden="true" />Emitida</span>;
  if (status === 'cancelada') return <span className="status danger"><CircleX aria-hidden="true" />Cancelada</span>;
  return <span className="status warning"><Clock3 aria-hidden="true" />{compact ? 'Borrador' : 'Borrador: faltan datos'}</span>;
}
