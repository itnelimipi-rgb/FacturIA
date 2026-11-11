import {formatMoney} from '../format';

/** IVA del demo: solo ilustrativo. */
export const IVA_PERCENT = 16;

// El demo calcula en centavos enteros para no arrastrar errores de punto flotante.
export function ivaCents(subtotalCents: number): number {
  return Math.round((subtotalCents * IVA_PERCENT) / 100);
}

export function totalCents(subtotalCents: number): number {
  return subtotalCents + ivaCents(subtotalCents);
}

/** 1102000 → «$11,020.00». */
export function centsToMoney(cents: number): string {
  return formatMoney(cents / 100);
}
