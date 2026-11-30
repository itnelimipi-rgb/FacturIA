import {decimal, fieldLabels, formatCents, inclusiveAmounts, isSampleIssuer, reviewInvoice, simplify, type ChatList, type DraftPayload, type Evidence, type Field, type InclusivePrice, type InvoiceFields, type IssuerProfile, type Transfer} from './invoiceDemo';

export type HelpTopic = 'sale' | 'requirements' | 'buyer' | 'payment' | 'review' | 'general';
export type Advice = {reply: string; lists: ChatList[]; changes: Partial<InvoiceFields>; evidence: Evidence; conflicts: Field[]; inclusivePrice?: InclusivePrice};

export const labels = {
  buyer: 'Pide los datos fiscales al comprador. Si aplica factura global para público en general, registra la venta por separado.',
  payment: 'Usa «Leer transferencia» para recuperar el pago. Pide los datos fiscales al comprador.',
};

const identity = ['customer', 'rfc', 'postalCode', 'regime', 'cfdiUse'] as const;
const requiredGroups: {name: string; fields: Field[]}[] = [
  {name: 'Venta', fields: ['description', 'quantity', 'unit', 'subtotal', 'unitPrice']},
  {name: 'Pago e IVA', fields: ['currency', 'tax', 'paymentForm', 'paymentMethod']},
  {name: 'Cliente', fields: [...identity]},
  {name: 'Claves', fields: ['productCode', 'unitCode']},
];
const shortLabels: Partial<Record<Field, string>> = {
  description: 'producto', unit: 'unidad', customer: 'nombre fiscal', rfc: 'RFC', cfdiUse: 'uso de CFDI', tax: 'IVA',
  subtotal: 'precio por unidad o subtotal antes de IVA',
};
export const suggestedConcept = 'Concepto sugerido';
export const calculatedIva = 'Cálculo con IVA incluido';
const profileKeys = 'Claves del perfil';
const amounts = ['unitPrice', 'subtotal'] as const;

function missingLists(data: InvoiceFields, review: ReturnType<typeof reviewInvoice>, transfer?: Transfer, waitingForRate = false): ChatList[] {
  const items = requiredGroups.map(group => {
    const needed = group.fields.filter(field => review.missing.includes(field) && (!waitingForRate || !amounts.some(amount => amount === field)));
    if (!needed.length) return '';
    const names = needed.map(field => shortLabels[field] ?? fieldLabels[field].toLowerCase());
    const savedClient = needed.includes('customer') && needed.includes('rfc') ? ' (o nombre exacto de la ficha guardada)' : '';
    return group.name + ' · ' + names.join(', ') + savedClient;
  });
  const issuer = review.needsIssuer ? 'Emisor · completa la ficha en Ajustes' : '';
  const errors = (Object.keys(review.errors) as Field[]).map(field => fieldLabels[field].toLowerCase());
  const fix = errors.length ? 'Revisa · ' + errors.join(', ') : '';
  if (!Object.values(data).some(Boolean) && !transfer?.recognized) {
    return [
      {title: '1. Venta y pago', items: items.slice(0, 2).filter(Boolean)},
      {title: '2. Datos fiscales', items: [...items.slice(2), issuer].filter(Boolean)},
    ];
  }
  const pending = [...items, issuer, fix].filter(Boolean);
  return pending.length ? [{title: 'Falta para facturar', items: pending}] : [];
}

export function classifyHelp(text: string): HelpTopic {
  const message = simplify(text);
  if (/\b(?:no conozco al comprador|no conozco al cliente|no tengo sus datos|cliente desconocido)\b/u.test(message)) return 'buyer';
  if (/\b(?:desconocid|datos fiscales|rfc|transfer)\w*\b/u.test(message) &&
      /\b(?:desconocid[oa]|quien|sin datos|nombre del pagador|sin contacto)\b/u.test(message)) return 'buyer';
  if (/\b(?:ce[pP]|comprobante|captura|recibo|leer|adjunt|pegar)\w*\b/u.test(message) &&
      /\b(?:transferencia|spei|banco|pago)\b/u.test(message)) return 'payment';
  if (/\b(?:que (?:necesito|necesitas|falta|faltan|se necesita)|como (?:hago|puedo|se hace|facturo)|ayuda con)\b/u.test(message)) return 'requirements';
  if (/\b(?:revisa|verifica|comprueba|valida|cuadra)\w*\b/u.test(message)) return 'review';
  return 'sale';
}

export function matchClient<T extends {name: string; rfc: string}>(input: InvoiceFields, clients: T[], utterance = ''): T | undefined {
  const name = simplify(input.customer);
  const words = simplify(utterance);
  const matches = clients.filter(client => {
    if (input.rfc) return input.rfc === client.rfc;
    const saved = simplify(client.name);
    if (name === saved) return true;
    if (/\bno (?:es |fue |sera |va )?(?:a|al|para) /u.test(words)) return false;
    if (name && name !== saved.replace(/^cliente /u, '')) return false;
    return words === saved || new RegExp('(?:^| )(?:a|al|para|cliente es|receptor es|nombre fiscal es) (?:el |la |cliente |empresa )?' + saved + '(?: |$)', 'u').test(words);
  });
  if (matches.length === 0 && !name && !input.rfc && clients.length === 1 && /\b(?:mi unico cliente|el unico cliente guardado|el cliente de ejemplo)\b/u.test(words)) return clients[0];
  return matches.length === 1 ? matches[0] : undefined;
}

export function proposals(base: InvoiceFields, extracted: DraftPayload, issuer: IssuerProfile | null, topic: HelpTopic, transfer?: Transfer, previous?: DraftPayload): Advice {
  const changes: Partial<InvoiceFields> = {};
  const evidence: Evidence = {};
  const fiscalFields = new Set<Field>(identity);
  const conflicts: Field[] = identity.filter(field => base[field] && extracted.fields[field] && simplify(base[field]) !== simplify(extracted.fields[field]));
  const differentClient = conflicts.length > 0;
  for (const field of Object.keys(extracted.evidence) as Field[]) {
    const value = extracted.fields[field];
    if (!value || base[field] === value || (differentClient && fiscalFields.has(field))) continue;
    const replaceConcept = field === 'description' && base[field] === previous?.fields[field] && previous?.evidence[field] === suggestedConcept;
    if (base[field] && !replaceConcept && simplify(base[field]) !== simplify(value)) {
      conflicts.push(field);
      continue;
    }
    if (!base[field] || replaceConcept) {
      changes[field] = value;
      evidence[field] = extracted.evidence[field];
    }
  }
  const next = {...base, ...changes};
  function fill(field: Field, value: string, source: string) {
    changes[field] = next[field] = value;
    evidence[field] = source;
  }
  const inclusivePrice = extracted.inclusivePrice ?? (amounts.some(field => changes[field]) ? undefined : previous?.inclusivePrice);
  if (next.quantity || next.unit || next.description || next.subtotal || next.unitPrice || inclusivePrice) {
    if (!next.description) fill('description', issuer && /\b(?:floricola|floreria|flores)\b/u.test(simplify(issuer.name)) ? 'Venta de flores' : 'Venta de mercancía', suggestedConcept);
    for (const field of ['productCode', 'unitCode'] as const) {
      const value = issuer?.[field];
      if (!next[field] && value) fill(field, value, profileKeys);
    }
    if (!next.currency && isSampleIssuer(issuer) && inclusivePrice) fill('currency', 'MXN', 'Moneda del perfil demo');
  }
  const calculated = inclusivePrice && inclusiveAmounts(inclusivePrice, next.quantity, next.tax);
  if (inclusivePrice) {
    for (const field of amounts) {
      const value = calculated ? calculated[field] : '';
      const unchanged = base[field] === previous?.fields[field];
      const source = unchanged ? previous?.evidence[field] : undefined;
      const canReplace = !next[field] || (unchanged && (source === calculatedIva || (extracted.inclusivePrice && source && !source.startsWith('Captura'))));
      if (next[field] !== value && canReplace) fill(field, value, calculatedIva);
      else if (value && next[field] !== value && !conflicts.includes(field)) conflicts.push(field);
    }
  }
  const result = reviewInvoice(next, issuer, inclusivePrice);
  const waitingForRate = !!inclusivePrice && (!next.tax || (inclusivePrice.perUnit && !next.quantity));
  const lists = missingLists(next, result, transfer, waitingForRate);
  const special = topic === 'buyer' ? labels.buyer : topic === 'payment' && !transfer?.recognized ? labels.payment : '';
  const payment = topic === 'payment' && transfer?.recognized
    ? (transfer.amount ? 'Pago detectado · ' + transfer.amount + (transfer.currency ? ' ' + transfer.currency : '') + '.' : 'Transferencia detectada.')
    : '';
  const verified = topic === 'review' && result.total !== null && next.currency
    ? 'Total calculado · $' + formatCents(result.total) + ' ' + next.currency + '.' : '';
  const conflict = conflicts.length ? 'Revisa los valores distintos en el formulario.' : '';
  const inclusiveNote = extracted.inclusivePrice && waitingForRate ? 'Guardé el importe con IVA.'
    : inclusivePrice && !calculated && !waitingForRate ? 'Revisa el total con IVA y los importes redondeados.' : '';
  const ready = result.ready ? 'Ya puedes revisar la factura demo.' : '';
  const reply = [special, payment, verified, conflict, inclusiveNote, ready].filter(Boolean).join(' ');
  return {reply, lists, changes, evidence, conflicts, inclusivePrice};
}

export const SAMPLE_TRANSFER = 'Comprobante de transferencia SPEI (DEMO)\nFecha de operación: 28/11/2026\nMonto de la operación: $1,160.00 MXN';
export function looksLikeTransferReceipt(text: string): boolean {
  return /^\s*comprobante (?:de|electr[oó]nico de) (?:pago|transferencia)\b/i.test(text)
    || /\b(?:CLABE|clave de rastreo|cuenta (?:ordenante|beneficiaria))\s*:?\s*[A-Z]*\d[\dA-Z -]{5,}/i.test(text);
}

export function readTransfer(text: string): Transfer {
  if (!/\b(?:SPEI|transferencia)\b/i.test(text) || /\b(?:cancelad[oa]|rechazad[oa]|devuelt[oa]|pendiente de liquidaci[oó]n)\b/i.test(text)) return {recognized: false};
  const matches = [...text.matchAll(/\b(?:monto|importe)(?:\s+(?:del pago|de la operaci[oó]n|de la transferencia|transferido|abonado))?\s*:?\s*(?:MXN\s*)?\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?![\d.,])/giu)]
    .map(match => decimal(match[1], 2, 999_999_999)).filter((value): value is number => value !== null);
  const amounts = [...new Set(matches)];
  const date = /\bfecha(?: de (?:operaci[oó]n|pago))?\s*:?\s*(\d{2}[/.-]\d{2}[/.-]\d{4}|\d{4}-\d{2}-\d{2})\b/i.exec(text)?.[1];
  const currency = /\b(?:MXN|pesos mexicanos)\b/i.test(text) && !/\b(?:USD|d[oó]lares|EUR)\b/i.test(text) ? 'MXN' : undefined;
  return {recognized: true, ...(amounts.length === 1 ? {amount: formatCents(amounts[0])} : {}), currency, date};
}
