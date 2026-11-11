import {
  initialChat, matchPhrase, missingCount, normalizeField, startSale,
  type ChatState, type ClientField, type Subject,
} from './chat';
import {nextFolio, SAMPLE_INVOICES, type Invoice} from './invoices';
import {totalCents} from './money';
import {DEMO_TODAY, PAYMENT_METHOD, SALES, type Sale} from './script';

/** Todo el estado del demo vive en memoria: se pierde al recargar la página. */
export interface DemoState {
  chat: ChatState;
  invoices: Invoice[];
  /** Mes con el que se abre «Mis facturas»; vacío = todos. */
  invoicesMonth: string;
}

export type DemoAction =
  | {type: 'chooseSale'; saleId: Sale['id']}
  | {type: 'submitText'; text: string}
  | {type: 'completeDraft'; invoiceId: string}
  | {type: 'edit'; field: ClientField; value: string}
  | {type: 'touch'; field: ClientField}
  | {type: 'continue'}
  | {type: 'correct'}
  | {type: 'confirm'}
  | {type: 'reset'}
  | {type: 'openInvoices'; month: string};

export const initialDemoState = (): DemoState => ({chat: initialChat(), invoices: [...SAMPLE_INVOICES], invoicesMonth: ''});

function issue(state: DemoState, subject: Subject): DemoState {
  const folio = nextFolio(state.invoices);
  const invoices: Invoice[] = subject.draftId
    ? state.invoices.map(invoice => (invoice.id === subject.draftId ? {...invoice, folio, status: 'emitida'} : invoice))
    : [{id: `inv-${folio.toLowerCase()}`, folio, client: subject.client, concept: subject.concept, date: DEMO_TODAY, subtotalCents: subject.subtotalCents, status: 'emitida'}, ...state.invoices];
  return {
    ...state,
    invoices,
    chat: {
      ...state.chat,
      step: 'done',
      issued: {folio, client: subject.client, concept: subject.concept, paymentMethod: subject.paymentMethod, totalCents: totalCents(subject.subtotalCents)},
    },
  };
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  const {chat} = state;
  switch (action.type) {
    case 'chooseSale': {
      const sale = SALES.find(item => item.id === action.saleId);
      return sale ? {...state, chat: startSale(sale)} : state;
    }
    case 'submitText': {
      if (chat.step !== 'start') return state;
      const match = matchPhrase(action.text);
      if (match.kind === 'empty') return state;
      if (match.kind === 'sale') return {...state, chat: startSale(match.sale)};
      return {...state, chat: {...initialChat(), exchange: {text: action.text.trim(), reply: match.kind}}};
    }
    case 'completeDraft': {
      const draft = state.invoices.find(invoice => invoice.id === action.invoiceId && invoice.status === 'borrador');
      if (!draft) return state;
      return {...state, chat: {...initialChat(), step: 'missing', subject: {client: draft.client, concept: draft.concept, paymentMethod: PAYMENT_METHOD, subtotalCents: draft.subtotalCents, draftId: draft.id}}};
    }
    case 'edit':
      if (chat.step !== 'missing') return state;
      return {...state, chat: {...chat, data: {...chat.data, [action.field]: normalizeField(action.field, action.value)}}};
    case 'touch':
      if (chat.step !== 'missing') return state;
      return {...state, chat: {...chat, touched: {...chat.touched, [action.field]: true}}};
    case 'continue':
      if (chat.step !== 'missing' || missingCount(chat.data) > 0) return state;
      return {...state, chat: {...chat, step: 'review'}};
    case 'correct':
      return chat.step === 'review' ? {...state, chat: {...chat, step: 'missing'}} : state;
    case 'confirm':
      return chat.step === 'review' && chat.subject ? issue(state, chat.subject) : state;
    case 'reset':
      return {...state, chat: initialChat()};
    case 'openInvoices':
      return {...state, invoicesMonth: action.month};
    default:
      return state;
  }
}
