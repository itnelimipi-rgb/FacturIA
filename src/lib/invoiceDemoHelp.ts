import {decimal, fieldLabels, formatCents, reviewInvoice, simplify, type DraftPayload, type Evidence, type Field, type InvoiceFields, type Issuer} from './invoiceDemo';

export type HelpTopic = 'sale' | 'requirements' | 'buyer' | 'payment' | 'review' | 'general';
export type Advice = {reply: string; changes: Partial<InvoiceFields>; evidence: Evidence; conflicts: Field[]};
export type ChatTurn = {role: 'user' | 'assistant'; text: string};

export const labels = {
  buyer: 'Si el comprador quiere una factura a su nombre, pídele su RFC, nombre fiscal, código postal fiscal, régimen y uso de CFDI. Puede pasar esos datos por mensaje. Si es una venta al público en general, registra la operación para la factura global que corresponda. Aquí puedes guardar el borrador y retomarlo cuando tengas los datos.',
  payment: 'El comprobante de transferencia ayuda a ubicar el monto pagado y la forma de pago. El titular que pagó puede ser distinto de quien recibe la factura. Usa «Leer transferencia» para revisar esos datos sin enviar el comprobante a Claude.',
  requirements: 'Empecemos por la venta: dime qué vendiste y el precio por unidad o el subtotal antes de IVA. Después revisamos los datos fiscales del comprador y el pago.',
  general: 'Puedo ayudarte a completar o revisar una factura demo. Dime qué vendiste, quién debe recibirla o qué campo te falta.',
};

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

export function matchClient<T extends {name: string; rfc: string}>(input: InvoiceFields, clients: T[]): T | undefined {
  const name = simplify(input.customer);
  const matches = clients.filter(client => input.rfc ? input.rfc === client.rfc : name && simplify(client.name) === name);
  return matches.length === 1 ? matches[0] : undefined;
}

export function proposals(base: InvoiceFields, extracted: DraftPayload, issuer: Issuer | null, topic: HelpTopic): Advice {
  const changes: Partial<InvoiceFields> = {};
  const evidence: Evidence = {};
  const identity = new Set<Field>(['customer', 'rfc', 'postalCode', 'regime', 'cfdiUse']);
  const conflicts: Field[] = [...identity].filter(field => base[field] && extracted.fields[field] && simplify(base[field]) !== simplify(extracted.fields[field]));
  const differentClient = conflicts.length > 0;
  for (const field of Object.keys(extracted.evidence) as Field[]) {
    const value = extracted.fields[field];
    if (!value || base[field] === value || (differentClient && identity.has(field))) continue;
    if (base[field] && simplify(base[field]) !== simplify(value)) {
      conflicts.push(field);
      continue;
    }
    if (!base[field]) {
      changes[field] = value;
      evidence[field] = extracted.evidence[field];
    }
  }
  const next = {...base, ...changes};
  const result = reviewInvoice(next, issuer);
  const detected = [next.quantity, next.unit, next.description].filter(Boolean).join(' ');
  let prompt: string;
  if (Object.keys(result.errors).length) prompt = 'Hay datos por revisar: ' + (Object.keys(result.errors) as Field[]).map(field => fieldLabels[field].toLowerCase()).join(', ') + '.';
  else if (next.quantity && next.unit && !next.description) prompt = '¿De qué flor o producto eran esas unidades?';
  else if (!next.quantity || !next.unit || !next.description) prompt = '¿Qué vendiste y cuántas unidades, ramos o cajas fueron?';
  else if (!next.subtotal && !next.unitPrice) prompt = '¿Cuál fue el precio por unidad o el subtotal antes de IVA?';
  else if (!next.customer || !next.rfc || !next.postalCode || !next.regime || !next.cfdiUse) {
    prompt = '¿A nombre de quién va la factura? Si ya tienes la ficha, dime el nombre exacto o el RFC. Para un cliente nuevo, reúne nombre fiscal, RFC, código postal fiscal, régimen y uso de CFDI.';
  } else if (!next.currency || !next.tax || !next.paymentForm || !next.paymentMethod) {
    prompt = 'Confirma la moneda, el tratamiento de IVA, cómo te pagaron y si fue en una sola exhibición o en parcialidades.';
  } else if (!next.productCode || !next.unitCode) prompt = 'Faltan las claves de producto y unidad. Confírmalas en la ficha del producto o en el catálogo.';
  else if (!issuer) prompt = 'Falta la ficha del emisor. Puedes completarla en Ajustes.';
  else prompt = 'Ya hay datos para revisar. Usa «Revisar factura» para comprobar el total y confirmar.';
  const special = topic === 'buyer' ? labels.buyer : topic === 'payment' ? labels.payment : '';
  const buyerMissing = topic === 'requirements' && detected && next.paymentForm === '03' && !next.customer
    ? 'Anoté la transferencia como forma de pago. Aún falta saber a nombre de quién irá la factura.' : '';
  const context = detected ? 'Tengo de la venta: ' + detected + '.' : topic === 'requirements' ? labels.requirements : '';
  const verified = topic === 'review' && result.total !== null && next.currency
    ? 'Con los datos indicados, el total calculado es $' + formatCents(result.total) + ' ' + next.currency + '.' : '';
  const conflict = conflicts.length ? 'Hay datos distintos a los que ya capturaste. Quedaron sin cambios para que los revises.' : '';
  return {reply: [special, context, buyerMissing, verified, conflict, prompt].filter(Boolean).join(' '), changes, evidence, conflicts};
}

export type Transfer = {recognized: boolean; amount?: string; currency?: 'MXN'; date?: string};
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
