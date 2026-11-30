import type {ClientData} from './chat';
import {totalCents} from './money';

export type InvoiceStatus = 'emitida' | 'borrador' | 'cancelada';

export interface Invoice {
  id: string;
  /** Vacío mientras sea borrador. */
  folio: string;
  client: string;
  concept: string;
  /** AAAA-MM-DD. */
  date: string;
  subtotalCents: number;
  status: InvoiceStatus;
  clientData?: ClientData;
  clientId?: string;
  cancellationReason?: string;
}

const CLIENT_1 = 'Cliente Ejemplo, S.A. de C.V.';
const CLIENT_2 = 'Cliente Ejemplo 2, S. de R.L. de C.V.';
const CLIENT_3 = 'Cliente Ejemplo 3, S.A.P.I. de C.V.';
export const CLIENTS = [CLIENT_1, CLIENT_2, CLIENT_3] as const;

export const MONTHS = [
  {value: '2026-11', label: 'Noviembre 2026'},
  {value: '2026-10', label: 'Octubre 2026'},
  {value: '2026-09', label: 'Septiembre 2026'},
] as const;

/** El diseño no dice qué vendió cada borrador; el concepto es genérico. */
export const DRAFT_CONCEPT = 'Venta de flor (ejemplo)';

// Más reciente primero. Los totales del diseño son el subtotal más 16 % de IVA.
export const SAMPLE_INVOICES: readonly Invoice[] = [
  {id: 'inv-ej-0004', folio: 'EJ-0004', client: CLIENT_1, concept: '200 ramos de clavel', date: '2026-11-07', subtotalCents: 1_800_000, status: 'emitida'},
  {id: 'inv-borrador-1', folio: '', client: CLIENT_2, concept: DRAFT_CONCEPT, date: '2026-11-06', subtotalCents: 1_000_000, status: 'borrador'},
  {id: 'inv-ej-0003', folio: 'EJ-0003', client: CLIENT_3, concept: DRAFT_CONCEPT, date: '2026-10-29', subtotalCents: 3_000_000, status: 'emitida'},
  {id: 'inv-ej-0002', folio: 'EJ-0002', client: CLIENT_1, concept: DRAFT_CONCEPT, date: '2026-10-21', subtotalCents: 750_000, status: 'emitida'},
  {id: 'inv-ej-0001', folio: 'EJ-0001', client: CLIENT_2, concept: DRAFT_CONCEPT, date: '2026-10-09', subtotalCents: 2_500_000, status: 'emitida'},
  {id: 'inv-borrador-2', folio: '', client: CLIENT_3, concept: DRAFT_CONCEPT, date: '2026-10-03', subtotalCents: 1_250_000, status: 'borrador'},
];

export const invoiceTotal = (invoice: Invoice): number => totalCents(invoice.subtotalCents);
export const invoiceMonth = (invoice: Invoice): string => invoice.date.slice(0, 7);

// Abreviaturas propias: no dependen de la versión de ICU del navegador («sep» frente a «sept»).
const MONTH_ABBREVIATIONS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «2026-11-07» → «07 nov 2026». */
export function formatInvoiceDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const month = match ? MONTH_ABBREVIATIONS[Number(match[2]) - 1] : undefined;
  return match && month ? `${match[3]} ${month} ${match[1]}` : date;
}

export interface InvoiceFilters {
  query: string;
  /** AAAA-MM; vacío = todos. */
  month: string;
  /** Nombre completo del cliente; vacío = todos. */
  client: string;
}

/** Busca por cliente o folio (sin importar mayúsculas) y combina mes y cliente. */
export function filterInvoices(invoices: readonly Invoice[], {query, month, client}: InvoiceFilters): Invoice[] {
  const needle = query.trim().toLowerCase();
  return invoices.filter(invoice =>
    (!month || invoiceMonth(invoice) === month)
    && (!client || invoice.client === client)
    && (!needle || `${invoice.client} ${invoice.folio}`.toLowerCase().includes(needle)));
}

/** El siguiente folio libre: «EJ-0005» cuando el más alto es «EJ-0004». */
export function nextFolio(invoices: readonly Invoice[]): string {
  const highest = invoices.reduce((max, invoice) => Math.max(max, Number(/^EJ-(\d+)$/.exec(invoice.folio)?.[1] ?? 0)), 0);
  return `EJ-${String(highest + 1).padStart(4, '0')}`;
}

export const invoiceCountLabel = (count: number): string => (count === 1 ? '1 factura' : `${count} facturas`);
