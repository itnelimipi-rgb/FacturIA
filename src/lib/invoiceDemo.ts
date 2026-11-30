import {z} from 'zod';

export const fieldLabels = {
  customer: 'Nombre fiscal del cliente', rfc: 'RFC del cliente', postalCode: 'Código postal', regime: 'Régimen fiscal',
  cfdiUse: 'Uso de CFDI', description: 'Concepto de la venta', quantity: 'Cantidad', unit: 'Unidad comercial',
  productCode: 'Clave de producto o servicio', unitCode: 'Clave de unidad', unitPrice: 'Precio unitario',
  subtotal: 'Subtotal antes de IVA', currency: 'Moneda', tax: 'IVA', paymentForm: 'Forma de pago', paymentMethod: 'Método de pago',
} as const;

export type Field = keyof typeof fieldLabels;
export const fields = Object.keys(fieldLabels) as Field[];
const strings = Object.fromEntries(fields.map(field => [field, z.string().trim().max(180)])) as Record<Field, z.ZodString>;
export const invoiceFieldsSchema = z.object(strings);
export type InvoiceFields = z.infer<typeof invoiceFieldsSchema>;
export const emptyFields = Object.fromEntries(fields.map(field => [field, ''])) as InvoiceFields;
export type Evidence = Partial<Record<Field, string>>;
export type ChatList = {title: string; items: string[]};
export type ChatTurn = {role: 'user' | 'assistant'; text: string; lists?: ChatList[]};
export const transferSchema = z.object({
  recognized: z.boolean(),
  amount: z.string().regex(/^\d{1,7}\.\d{2}$/).optional(),
  currency: z.literal('MXN').optional(),
  date: z.string().regex(/^(?:\d{2}[/.-]\d{2}[/.-]\d{4}|\d{4}-\d{2}-\d{2})$/).optional(),
});
export type Transfer = z.infer<typeof transferSchema>;
export type InclusivePrice = {amount: string; perUnit: boolean; quote: string};
export type DraftPayload = {
  fields: InvoiceFields;
  evidence: Evidence;
  mode: 'claude' | 'local' | 'manual';
  turns?: ChatTurn[];
  transfer?: Transfer;
  inclusivePrice?: InclusivePrice;
};

const rfc = z.string().trim().toUpperCase().regex(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/);
const postalCode = z.string().trim().regex(/^\d{5}$/);
const regime = z.string().trim().regex(/^\d{3}$/);
export const issuerSchema = z.object({name: z.string().trim().min(2).max(180), rfc, postalCode, regime});
export type Issuer = z.infer<typeof issuerSchema>;
export const issuerProfileSchema = issuerSchema.extend({
  productCode: z.string().trim().regex(/^(?:\d{8})?$/).optional(),
  unitCode: z.string().trim().toUpperCase().regex(/^(?:[A-Z0-9]{2,3})?$/).optional(),
});
export type IssuerProfile = z.infer<typeof issuerProfileSchema>;
export const clientSchema = issuerSchema.extend({
  cfdiUse: z.string().trim().toUpperCase().regex(/^[A-Z]\d{2}$/),
  email: z.union([z.literal(''), z.email().max(254)]),
});
export type Client = z.infer<typeof clientSchema>;

export const SAMPLE_ISSUER: IssuerProfile = {name: 'FLORÍCOLA EJEMPLO', rfc: 'FEJ190315AB1', postalCode: '51700', regime: '622', productCode: '10326000', unitCode: 'H87'};
export const SAMPLE_CLIENT: Client = {name: 'CLIENTE EJEMPLO 4', rfc: 'CEC2107013M8', postalCode: '51965', regime: '601', cfdiUse: 'G01', email: ''};
export const SAMPLE_SALE = 'Vendí 200 ramos de clavel a Cliente Ejemplo 4 por 18,000 MXN antes de IVA, IVA 16%, pago por transferencia en una exhibición.';

export function isSampleIssuer(issuer: Issuer | null) {
  return issuer?.rfc === SAMPLE_ISSUER.rfc && issuer.name === SAMPLE_ISSUER.name;
}

export type DraftStatus = 'draft' | 'saved' | 'canceled';
export type SaleDraft = {
  id: string;
  version: number;
  status: DraftStatus;
  text: string;
  payload: DraftPayload;
  folio: string | null;
  output: InvoiceOutput | null;
  createdAt: string;
};

export function draftTurns(draft: SaleDraft | null) {
  if (!draft) return [];
  return draft.payload.turns ?? (draft.text === 'Captura manual' ? [] : [{role: 'user' as const, text: draft.text}]);
}

export type Workspace = {
  name: string;
  issuer: IssuerProfile | null;
  nextFolio: string;
  clients: Client[];
  drafts: SaleDraft[];
  aiEnabled: boolean;
};

export const fiscalNote = 'DEMO · Estructura de ejemplo sin validez fiscal.';

export function simplify(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function buyerName(value: string): boolean {
  const name = simplify(value);
  return /\p{L}{2}/u.test(name)
    && !/^(?:(?:un|una|el|la|mi|otro|otra|algun|alguna)\s+(?:cliente|persona|comprador|empresa)|cliente(?: desconocido| nuevo)?$|desconocid[oa]|alguien|anonim[oa]|publico en general|sin (?:nombre|datos)|nadie|(?:transferencia|spei|pago|efectivo|ramos|flores)$)\b/u.test(name)
    && !/\b(?:que necesito|que necesitas|como (?:hago|puedo|se hace|facturo)|en transferencia|por transferencia|pago por|para la factura|no se (?:quien|el nombre))\b/u.test(name);
}

const valid: Partial<Record<Field, (value: string) => boolean>> = {
  customer: buyerName,
  rfc: value => rfc.safeParse(value).success,
  postalCode: value => postalCode.safeParse(value).success,
  regime: value => regime.safeParse(value).success,
  cfdiUse: value => /^[A-Z]\d{2}$/.test(value),
  productCode: value => /^\d{8}$/.test(value),
  unitCode: value => /^[A-Z0-9]{2,3}$/.test(value),
  currency: value => value === 'MXN',
  tax: value => ['0', '16', 'exento'].includes(value),
  paymentForm: value => /^(01|02|03|04|28|29|99)$/.test(value),
  paymentMethod: value => value === 'PUE' || value === 'PPD',
  quantity: value => decimal(value, 3, 999_999_999) !== null,
  unitPrice: value => decimal(value, 6, 9_999_999_990_000) !== null,
  subtotal: value => decimal(value, 2, 999_999_999) !== null,
};

export function decimal(value: string, digits: number, maximum: number): number | null {
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)) return null;
  const [whole, fraction = ''] = value.replaceAll(',', '').split('.');
  if (whole.length > 9 || fraction.length > digits) return null;
  const amount = Number(whole) * 10 ** digits + Number(fraction.padEnd(digits, '0'));
  return amount > 0 && amount <= maximum ? amount : null;
}

export function formatCents(amount: number): string {
  return (amount / 100).toFixed(2);
}

function lineAmount(quantity: number, price: number) {
  return Number((BigInt(quantity) * BigInt(price) + 5_000_000n) / 10_000_000n);
}

export function priceForSubtotal(subtotal: number, quantity: number) {
  const price = Number((BigInt(subtotal) * 10_000_000n + BigInt(quantity) / 2n) / BigInt(quantity));
  return price > 0 && price <= 9_999_999_990_000 && lineAmount(quantity, price) === subtotal ? price : null;
}

export function formatUnitPrice(price: number) {
  return (price / 1_000_000).toFixed(6).replace(/(\.\d{2}\d*?)0+$/, '$1');
}

export function inclusiveAmounts(price: InclusivePrice, quantity: string, rate: string) {
  const gross = decimal(price.amount, 2, 999_999_999);
  const units = decimal(quantity, 3, 999_999_999);
  if (gross === null || !['0', '16', 'exento'].includes(rate) || (price.perUnit && units === null)) return null;
  const total = price.perUnit && units !== null ? lineAmount(units, gross * 10_000) : gross;
  const taxRate = rate === '16' ? 16 : 0;
  const subtotal = Math.round(total * 100 / (100 + taxRate));
  if (subtotal < 1 || subtotal > 999_999_999 || subtotal + Math.round(subtotal * taxRate / 100) !== total) return null;
  const unitPrice = units === null ? null : priceForSubtotal(subtotal, units);
  return {subtotal: formatCents(subtotal), unitPrice: unitPrice === null ? '' : formatUnitPrice(unitPrice)};
}

export const folioLabel = (counter: number) => 'DEMO-' + String(counter).padStart(4, '0');

export function normalizeFields(input: InvoiceFields): InvoiceFields {
  const normalized = {...input};
  for (const field of ['rfc', 'cfdiUse', 'unitCode', 'currency', 'paymentMethod'] as const) {
    normalized[field] = normalized[field].toUpperCase();
  }
  return normalized;
}

export function fromClient(input: InvoiceFields, client: Client): InvoiceFields {
  return {...input, customer: client.name, rfc: client.rfc, postalCode: client.postalCode, regime: client.regime, cfdiUse: client.cfdiUse};
}

export function reviewInvoice(input: InvoiceFields, issuer: Issuer | null, inclusivePrice?: InclusivePrice) {
  const errors: Partial<Record<Field, string>> = {};
  const missing = fields.filter(field => field !== 'unitPrice' && field !== 'subtotal' && !input[field].trim());
  for (const field of fields) {
    if (input[field] && valid[field] && !valid[field](input[field])) errors[field] = 'Revisa el valor de ' + fieldLabels[field].toLowerCase() + '.';
  }
  const quantity = decimal(input.quantity, 3, 999_999_999);
  const price = decimal(input.unitPrice, 6, 9_999_999_990_000);
  const statedSubtotal = decimal(input.subtotal, 2, 999_999_999);
  if (!input.unitPrice && !input.subtotal) missing.push('subtotal');
  const calculated = quantity !== null && price !== null ? lineAmount(quantity, price) : null;
  if (calculated !== null && (calculated <= 0 || calculated > 999_999_999)) errors.unitPrice = 'El importe calculado excede el rango del demo.';
  if (statedSubtotal !== null && calculated !== null && calculated !== statedSubtotal) {
    errors.subtotal = 'El subtotal no coincide con la cantidad por el precio unitario.';
  }
  if ((input.paymentMethod === 'PPD' && input.paymentForm && input.paymentForm !== '99')
      || (input.paymentMethod === 'PUE' && input.paymentForm === '99')) {
    errors.paymentForm = 'Revisa que la forma y el método de pago sean compatibles.';
  }
  const subtotal = errors.subtotal || errors.unitPrice ? null : statedSubtotal ?? calculated;
  const derivedPrice = subtotal !== null && quantity !== null ? priceForSubtotal(subtotal, quantity) : null;
  if (subtotal !== null && quantity !== null && price === null && derivedPrice === null) missing.push('unitPrice');
  const tax = subtotal !== null && !errors.tax && input.tax ? Math.round(subtotal * (input.tax === 'exento' ? 0 : Number(input.tax)) / 100) : null;
  const total = subtotal !== null && tax !== null ? subtotal + tax : null;
  if (inclusivePrice && total !== null && (!inclusivePrice.perUnit || quantity !== null)) {
    const expected = inclusiveAmounts(inclusivePrice, input.quantity, input.tax);
    if (!expected || subtotal !== decimal(expected.subtotal, 2, 999_999_999)) errors.subtotal = 'El subtotal no coincide con el importe indicado con IVA.';
  }
  return {missing, errors, needsIssuer: !issuer, subtotal, tax, total, price: price ?? derivedPrice,
    ready: !!issuer && missing.length === 0 && Object.keys(errors).length === 0 && subtotal !== null && total !== null};
}

export type InvoiceOutput = {
  demo: true;
  validezFiscal: false;
  aviso: string;
  folioInterno: string;
  tipo: 'Ingreso';
  referencia: 'CFDI 4.0';
  emisor: Issuer;
  receptor: Pick<Client, 'name' | 'rfc' | 'postalCode' | 'regime' | 'cfdiUse'>;
  conceptos: {descripcion: string; cantidad: string; unidad: string; claveProdServ: string; claveUnidad: string; valorUnitario: string; importe: string; iva: {tratamiento: string; importe: string}}[];
  pago: {moneda: string; forma: string; metodo: string};
  importes: {subtotal: string; iva: string; total: string};
};

export function invoiceOutput(input: InvoiceFields, issuer: Issuer, folio: string, inclusivePrice?: InclusivePrice): InvoiceOutput | null {
  const review = reviewInvoice(input, issuer, inclusivePrice);
  if (!review.ready || review.subtotal === null || review.price === null || review.tax === null || review.total === null) return null;
  return {
    demo: true, validezFiscal: false, aviso: fiscalNote, folioInterno: folio, tipo: 'Ingreso', referencia: 'CFDI 4.0',
    emisor: issuerSchema.parse(issuer),
    receptor: {name: input.customer, rfc: input.rfc, postalCode: input.postalCode, regime: input.regime, cfdiUse: input.cfdiUse},
    conceptos: [{
      descripcion: input.description, cantidad: input.quantity, unidad: input.unit,
      claveProdServ: input.productCode, claveUnidad: input.unitCode, valorUnitario: formatUnitPrice(review.price),
      importe: formatCents(review.subtotal), iva: {tratamiento: input.tax === 'exento' ? 'exento' : input.tax + '%', importe: formatCents(review.tax)},
    }],
    pago: {moneda: input.currency, forma: input.paymentForm, metodo: input.paymentMethod},
    importes: {subtotal: formatCents(review.subtotal), iva: formatCents(review.tax), total: formatCents(review.total)},
  };
}
