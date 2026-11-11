/**
 * Guion fijo del demo (docs/diseno/GUION_DEMO.md). Todo el demo corre en el navegador: ninguna de estas
 * constantes se envía a ningún lado, y nada del demo llama a una API.
 */

/** «Hoy» del demo: fijo para que el guion sea reproducible. */
export const DEMO_TODAY = '2026-11-08';
/** Mes del demo: el que abre la frase «Mostrar mis facturas de este mes». */
export const DEMO_MONTH = '2026-11';
export const PAYMENT_METHOD = 'Transferencia';

export interface Sale {
  id: 'clavel' | 'rosa';
  /** Frase sugerida, tal como la muestra el diseño. */
  prompt: string;
  client: string;
  concept: string;
  paymentMethod: string;
  subtotalCents: number;
}

export const SALES: readonly Sale[] = [
  {id: 'clavel', prompt: 'Vendí 200 ramos de clavel a Cliente Ejemplo por 18,000 más IVA, pago por transferencia', client: 'Cliente Ejemplo, S.A. de C.V.', concept: '200 ramos de clavel', paymentMethod: PAYMENT_METHOD, subtotalCents: 1_800_000},
  {id: 'rosa', prompt: 'Factura a Cliente Ejemplo: 50 cajas de rosa por 9,500 más IVA, pago por transferencia', client: 'Cliente Ejemplo, S.A. de C.V.', concept: '50 cajas de rosa', paymentMethod: PAYMENT_METHOD, subtotalCents: 950_000},
];

export const SHOW_INVOICES_PROMPT = 'Mostrar mis facturas de este mes';

export const REGIMES = [
  'General de Ley Personas Morales',
  'Personas Físicas con Actividades Empresariales y Profesionales',
  'Régimen Simplificado de Confianza',
] as const;

/** Respuesta fija a cualquier texto que no sea una de las frases de ejemplo. */
export const UNKNOWN_REPLY = 'Este demo solo entiende las frases de ejemplo. Toca una para verla en acción.';
export const SHOW_INVOICES_REPLY = 'Aquí las tienes.';
/** Aviso de PDF, XML y «Enviar al cliente»: en el demo no se genera ni se envía nada. */
export const NOTHING_SENT_NOTICE = 'En el demo no se genera ni se envía nada.';
