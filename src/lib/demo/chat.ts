import {REGIMES, SALES, SHOW_INVOICES_PROMPT, type Sale} from './script';

import type {Client} from './clients';

export type ChatStep = 'start' | 'missing' | 'review' | 'done';

export const CLIENT_FIELDS = ['rfc', 'postalCode', 'regime'] as const;
export type ClientField = (typeof CLIENT_FIELDS)[number];
export type ClientData = Record<ClientField, string>;

/** Lo que se está facturando: una venta de ejemplo o un borrador que se completa. */
export interface Subject {
  client: string;
  concept: string;
  paymentMethod: string;
  subtotalCents: number;
  /** Frase de la venta; un borrador no la tiene. */
  prompt?: string;
  draftId?: string;
  clientId?: string;
}

export interface IssuedSummary {
  folio: string;
  client: string;
  concept: string;
  paymentMethod: string;
  totalCents: number;
}

export interface ChatState {
  step: ChatStep;
  subject?: Subject;
  data: ClientData;
  /** Campos que la persona ya dejó (para mostrar el error solo después de tocarlos). */
  touched: Record<ClientField, boolean>;
  /** Texto libre que escribió la persona y cómo le contesta el asistente. */
  exchange?: {text: string; reply: 'unknown' | 'invoices'};
  issued?: IssuedSummary;
  rememberClient: boolean;
  selectedClient?: string;
}

export const initialChat = (): ChatState => ({
  step: 'start',
  rememberClient: true,
  data: {rfc: '', postalCode: '', regime: ''},
  touched: {rfc: false, postalCode: false, regime: false},
});

// Validación ilustrativa: no consulta al SAT, solo evita campos vacíos o con forma imposible.
const RFC_PATTERN = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/;

export const FIELD_ERRORS: Record<ClientField, string> = {
  rfc: 'Escribe el RFC con 12 o 13 caracteres. Ej. XXXX000000XXX',
  postalCode: 'Escribe 5 dígitos. Ej. 00000',
  regime: 'Elige el régimen fiscal de tu cliente.',
};

export function normalizeField(field: ClientField, value: string): string {
  if (field === 'rfc') return value.toUpperCase().replace(/\s+/g, '').slice(0, 13);
  if (field === 'postalCode') return value.replace(/\D/g, '').slice(0, 5);
  return value;
}

export function isFieldValid(field: ClientField, value: string): boolean {
  if (field === 'rfc') return RFC_PATTERN.test(value);
  if (field === 'postalCode') return /^\d{5}$/.test(value);
  return (REGIMES as readonly string[]).includes(value);
}

export const invalidFields = (data: ClientData): ClientField[] => CLIENT_FIELDS.filter(field => !isFieldValid(field, data[field]));
export const missingCount = (data: ClientData): number => invalidFields(data).length;

/** Mayúsculas, espacios y punto final no cuentan al comparar lo que escribe la persona con una frase de ejemplo. */
const normalizePhrase = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '');

export type PhraseMatch = {kind: 'sale'; sale: Sale} | {kind: 'invoices'} | {kind: 'unknown'} | {kind: 'empty'};

export function matchPhrase(text: string, sales: readonly Sale[] = SALES): PhraseMatch {
  const phrase = normalizePhrase(text);
  if (!phrase) return {kind: 'empty'};
  const sale = sales.find(item => normalizePhrase(item.prompt) === phrase);
  if (sale) return {kind: 'sale', sale};
  return phrase === normalizePhrase(SHOW_INVOICES_PROMPT) ? {kind: 'invoices'} : {kind: 'unknown'};
}

export function saleForClient(sale: Sale, client?: Client): Sale {
  if (!client) return sale;
  return {...sale, client: client.name, prompt: sale.prompt.replace(shortClientName(sale.client), () => shortClientName(client.name))};
}

export function startSale(sale: Sale, clients: readonly Client[]): ChatState {
  const saved = clients.find(client => client.name === sale.client);
  const chat = initialChat();
  return {
    ...chat,
    step: 'missing',
    data: saved ? {rfc: saved.rfc, postalCode: saved.postalCode, regime: saved.regime} : chat.data,
    subject: {client: saved?.name ?? sale.client, concept: sale.concept, paymentMethod: sale.paymentMethod, subtotalCents: sale.subtotalCents, prompt: sale.prompt, clientId: saved?.id},
  };
}

/** «Cliente Ejemplo, S.A. de C.V.» → «Cliente Ejemplo»: como lo nombra el asistente. */
export const shortClientName = (client: string): string => client.split(',')[0].trim();
