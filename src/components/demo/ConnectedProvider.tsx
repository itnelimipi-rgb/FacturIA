'use client';

import {createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction} from 'react';
import type {SaleDraft, Workspace} from '../../lib/invoiceDemo';

export type DemoResult = {available?: boolean; workspace: Workspace | null; draft?: SaleDraft; error?: string};

export async function demoRequest(body?: Record<string, unknown>, signal?: AbortSignal): Promise<DemoResult> {
  const response = await fetch('/api/facturacion-demo', {
    cache: 'no-store', signal,
    ...(body ? {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
      keepalive: ['analyze', 'assist', 'transfer', 'update'].some(kind => kind === body.kind),
    } : {}),
  });
  const result: DemoResult = await response.json();
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la operación en el demo.');
  return result;
}

const unavailable = {available: false, workspace: null};
type ConnectedContext = {
  available: boolean;
  workspace: Workspace | null;
  activeId: string;
  open: Dispatch<SetStateAction<string>>;
  run: (body: Record<string, unknown>) => Promise<DemoResult>;
};

const Context = createContext<ConnectedContext>({
  available: false, workspace: null, activeId: '', open: () => {},
  run: async () => { throw new Error('Abre el espacio del demo.'); },
});

export function ConnectedProvider({children}: {children: ReactNode}) {
  const [data, setData] = useState<DemoResult>(unavailable);
  const [activeId, open] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    void demoRequest(undefined, controller.signal).then(setData).catch(() => {});
    return () => controller.abort();
  }, []);

  async function run(body: Record<string, unknown>) {
    const result = await demoRequest(body);
    setData(previous => ({...result, available: previous.available || !!result.workspace}));
    return result;
  }

  return <Context.Provider value={{available: data.available ?? false, workspace: data.workspace, activeId, open, run}}>{children}</Context.Provider>;
}

export const useConnectedDemo = () => useContext(Context);
