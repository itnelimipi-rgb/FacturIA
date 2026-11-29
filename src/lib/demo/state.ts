import {
  initialChat, matchPhrase, missingCount, normalizeField, saleForClient, startSale,
  type ChatState, type ClientField, type Subject,
} from './chat';
import {ISSUER, SAMPLE_CLIENTS, type Certificate, type Client, type Issuer} from './clients';
import {nextFolio, SAMPLE_INVOICES, type Invoice} from './invoices';
import {totalCents} from './money';
import {DEMO_TODAY, PAYMENT_METHOD, SALES, type Sale} from './script';

export interface DemoState {
  chat: ChatState;
  invoices: Invoice[];
  invoicesMonth: string;
  clients: Client[];
  issuer: Issuer;
  certificate: Certificate;
}

export type DemoAction =
  | {type: 'chooseSale'; saleId: Sale['id']}
  | {type: 'submitText'; text: string}
  | {type: 'completeDraft'; invoiceId: string}
  | {type: 'edit'; field: ClientField; value: string}
  | {type: 'touch'; field: ClientField}
  | {type: 'rememberClient'; value: boolean}
  | {type: 'chooseClient'; clientId: string}
  | {type: 'continue'}
  | {type: 'correct'}
  | {type: 'confirm'}
  | {type: 'saveDraft'}
  | {type: 'reset'}
  | {type: 'openInvoices'; month: string}
  | {type: 'cancelInvoice'; invoiceId: string; reason: string}
  | {type: 'saveClient'; client: Client}
  | {type: 'saveIssuer'; issuer: Issuer}
  | {type: 'setCertificate'; certificate: Certificate};

export const initialDemoState = (): DemoState => ({
  chat: initialChat(), invoices: SAMPLE_INVOICES.map(invoice => {
    const client = SAMPLE_CLIENTS.find(item => item.name === invoice.client);
    return client ? {...invoice, clientId: client.id, ...(invoice.status === 'emitida' ? {
      clientData: {rfc: client.rfc, postalCode: client.postalCode, regime: client.regime},
    } : {})} : invoice;
  }), invoicesMonth: '',
  clients: [...SAMPLE_CLIENTS], issuer: {...ISSUER}, certificate: 'sample',
});

function issue(state: DemoState, subject: Subject): DemoState {
  const folio = nextFolio(state.invoices);
  const {data, rememberClient} = state.chat;
  const original = state.clients.find(client => client.id === subject.clientId);
  const existing = state.clients.find(client => client.rfc === data.rfc);
  const remembered = rememberClient && (!existing || existing.id === original?.id)
    ? {id: original?.id ?? `client-${state.clients.length + 1}`, name: subject.client, email: original?.email ?? '', ...data}
    : undefined;
  const invoice: Invoice = {
    id: subject.draftId ?? `inv-${folio.toLowerCase()}`, folio, client: subject.client, concept: subject.concept,
    date: state.invoices.find(item => item.id === subject.draftId)?.date ?? DEMO_TODAY,
    subtotalCents: subject.subtotalCents, status: 'emitida', clientData: data,
    clientId: remembered?.id ?? existing?.id ?? subject.clientId,
  };
  const invoices = subject.draftId
    ? state.invoices.map(item => item.id === subject.draftId ? invoice : item)
    : [invoice, ...state.invoices];
  const clients = remembered
    ? original ? state.clients.map(client => client.id === original.id ? remembered : client) : [...state.clients, remembered]
    : state.clients;
  return {
    ...state, invoices, clients,
    chat: {
      ...state.chat, step: 'done',
      issued: {folio, client: subject.client, concept: subject.concept, paymentMethod: subject.paymentMethod, totalCents: totalCents(subject.subtotalCents)},
    },
  };
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  const {chat} = state;
  const selected = state.clients.find(client => client.id === chat.selectedClient);
  switch (action.type) {
    case 'chooseSale': {
      const sale = SALES.find(item => item.id === action.saleId);
      return sale ? {...state, chat: startSale(saleForClient(sale, selected), state.clients)} : state;
    }
    case 'submitText': {
      if (chat.step !== 'start') return state;
      const custom = selected ? matchPhrase(action.text, SALES.map(sale => saleForClient(sale, selected))) : undefined;
      const match = custom?.kind === 'sale' ? custom : matchPhrase(action.text);
      if (match.kind === 'empty') return state;
      if (match.kind === 'sale') return {...state, chat: startSale(match.sale, state.clients)};
      return {...state, chat: {...chat, exchange: {text: action.text.trim(), reply: match.kind}}};
    }
    case 'completeDraft': {
      const draft = state.invoices.find(invoice => invoice.id === action.invoiceId && invoice.status === 'borrador');
      if (!draft) return state;
      const initial = initialChat();
      return {...state, chat: {
        ...initial, step: 'missing', data: draft.clientData ?? initial.data,
        subject: {client: draft.client, concept: draft.concept, paymentMethod: PAYMENT_METHOD, subtotalCents: draft.subtotalCents, draftId: draft.id, clientId: draft.clientId},
      }};
    }
    case 'edit':
      if (chat.step !== 'missing') return state;
      return {...state, chat: {...chat, data: {...chat.data, [action.field]: normalizeField(action.field, action.value)}}};
    case 'touch':
      if (chat.step !== 'missing') return state;
      return {...state, chat: {...chat, touched: {...chat.touched, [action.field]: true}}};
    case 'rememberClient':
      return {...state, chat: {...chat, rememberClient: action.value}};
    case 'chooseClient':
      return {...state, chat: {...initialChat(), selectedClient: action.clientId}};
    case 'continue':
      if (chat.step !== 'missing' || missingCount(chat.data) > 0) return state;
      return {...state, chat: {...chat, step: 'review'}};
    case 'correct':
      return chat.step === 'review' ? {...state, chat: {...chat, step: 'missing'}} : state;
    case 'confirm':
      return chat.step === 'review' && chat.subject && state.certificate === 'sample' ? issue(state, chat.subject) : state;
    case 'saveDraft': {
      if (!chat.subject || (chat.step !== 'missing' && chat.step !== 'review')) return state;
      const {subject} = chat;
      const draftId = subject.draftId ?? `draft-${state.invoices.length + 1}`;
      const draft: Invoice = {
        id: draftId, folio: '', client: subject.client, concept: subject.concept, status: 'borrador',
        date: state.invoices.find(item => item.id === draftId)?.date ?? DEMO_TODAY,
        subtotalCents: subject.subtotalCents, clientData: chat.data, clientId: subject.clientId,
      };
      const invoices = subject.draftId
        ? state.invoices.map(item => item.id === draftId ? draft : item)
        : [draft, ...state.invoices];
      return {...state, invoices, chat: {...chat, subject: {...subject, draftId}}};
    }
    case 'reset':
      return {...state, chat: initialChat()};
    case 'openInvoices':
      return {...state, invoicesMonth: action.month};
    case 'cancelInvoice':
      return {...state, invoices: state.invoices.map(invoice => invoice.id === action.invoiceId && invoice.status === 'emitida'
        ? {...invoice, status: 'cancelada', cancellationReason: action.reason} : invoice)};
    case 'saveClient': {
      const exists = state.clients.some(client => client.id === action.client.id);
      return {...state, clients: exists
        ? state.clients.map(client => client.id === action.client.id ? action.client : client)
        : [...state.clients, action.client]};
    }
    case 'saveIssuer':
      return {...state, issuer: action.issuer};
    case 'setCertificate':
      return {...state, certificate: action.certificate};
    default:
      return state;
  }
}
