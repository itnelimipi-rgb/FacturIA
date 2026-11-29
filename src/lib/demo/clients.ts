import type {ClientData} from './chat';
import {CLIENTS} from './invoices';
import {REGIMES} from './script';

export interface Client extends ClientData {
  id: string;
  name: string;
  email: string;
}

export const SAMPLE_CLIENTS: readonly Client[] = CLIENTS.map((name, index) => ({
  id: `client-${index + 1}`,
  name,
  rfc: ['CEJ2001156A1', 'CED1905227K3', 'CET1708114B9'][index],
  postalCode: ['51965', '51700', '51760'][index],
  regime: REGIMES[0],
  email: index === 0 ? 'compras@clienteejemplo.mx' : '',
}));

export const ISSUER = {
  name: 'Florícola Ejemplo, S.P.R. de R.L.',
  rfc: 'FEJ190315AB1',
  regime: '622, Actividades agrícolas',
  postalCode: '51700',
  email: 'ventas@floricolaejemplo.mx',
};

export type Issuer = typeof ISSUER;
export type Certificate = 'sample' | 'expired' | 'unavailable';
