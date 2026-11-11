'use client';

import {createContext, useContext, useReducer, type Dispatch, type ReactNode} from 'react';
import {demoReducer, initialDemoState, type DemoAction, type DemoState} from '../../lib/demo/state';

interface DemoContextValue {
  state: DemoState;
  dispatch: Dispatch<DemoAction>;
}

const DemoContext = createContext<DemoContextValue | null>(null);

/**
 * Estado del demo en memoria: lo comparten el chat y «Mis facturas» mientras no se recargue la página.
 * `initial` solo existe para que las pruebas dibujen un paso concreto.
 */
export function DemoProvider({children, initial}: {children: ReactNode; initial?: DemoState}) {
  const [state, dispatch] = useReducer(demoReducer, initial, start => start ?? initialDemoState());
  return <DemoContext value={{state, dispatch}}>{children}</DemoContext>;
}

export function useDemo(): DemoContextValue {
  const value = useContext(DemoContext);
  if (!value) throw new Error('useDemo solo puede usarse dentro de DemoProvider');
  return value;
}
